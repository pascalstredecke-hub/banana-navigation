import "server-only";
import type { LngLat, Place, PlaceKind, Route, RouteRequest, RouteStep } from "@/types";

/**
 * Serverseitige Mapbox-Anbindung. Wird ausschließlich von API-Routen genutzt;
 * der Server-Token verlässt nie den Server.
 */

const API = "https://api.mapbox.com";
/** Grobe Europa-Bounding-Box (minLng, minLat, maxLng, maxLat). */
const EUROPE_BBOX = "-25,34,45,72";

export class MapboxConfigError extends Error {}
export class MapboxUpstreamError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function serverToken(): string {
  const t = process.env.MAPBOX_ACCESS_TOKEN || process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!t) throw new MapboxConfigError("Kein Mapbox-Token konfiguriert (siehe .env.example).");
  if (t.startsWith("sk.")) {
    // Secret-Tokens funktionieren zwar, haben aber oft Schreibrechte – bewusst ablehnen.
    throw new MapboxConfigError("Bitte keinen Secret-Token (sk.…) verwenden, sondern einen Public-Token (pk.…).");
  }
  return t;
}

async function fetchJson(url: URL, referer?: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: referer ? { Referer: referer } : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as { message?: string };
      detail = body.message ?? "";
    } catch {
      /* ignore */
    }
    throw new MapboxUpstreamError(detail || `Mapbox antwortete mit ${res.status}`, res.status);
  }
  return res.json();
}

// ─── Geocoding ──────────────────────────────────────────────────────────────

interface GeoFeature {
  properties?: {
    mapbox_id?: string;
    name?: string;
    name_preferred?: string;
    full_address?: string;
    place_formatted?: string;
    feature_type?: string;
    poi_category?: string[];
    coordinates?: { longitude?: number; latitude?: number };
  };
  geometry?: { coordinates?: number[] };
}

function mapKind(t?: string): PlaceKind {
  switch (t) {
    case "address":
    case "secondary_address":
      return "address";
    case "street":
      return "street";
    case "poi":
      return "poi";
    case "place":
    case "neighborhood":
    case "district":
      return "place";
    case "locality":
      return "locality";
    case "postcode":
      return "postcode";
    case "region":
      return "region";
    case "country":
      return "country";
    default:
      return "other";
  }
}

function toPlace(f: GeoFeature): Place | null {
  const p = f.properties ?? {};
  const lng = p.coordinates?.longitude ?? f.geometry?.coordinates?.[0];
  const lat = p.coordinates?.latitude ?? f.geometry?.coordinates?.[1];
  if (typeof lng !== "number" || typeof lat !== "number") return null;
  const name = p.name_preferred || p.name || p.full_address || "Unbenannter Ort";
  const kind = mapKind(p.feature_type);
  const address = (kind === "poi" ? p.full_address : p.place_formatted || p.full_address) ?? "";
  const category = p.poi_category?.[0];
  return {
    id: p.mapbox_id ?? `${lng.toFixed(6)},${lat.toFixed(6)}`,
    name,
    address: address === name ? (p.place_formatted ?? "") : address,
    coordinates: [lng, lat],
    kind,
    category: category ? category.charAt(0).toUpperCase() + category.slice(1) : undefined,
  };
}

/**
 * Kombinierte Suche:
 *  – Mapbox Geocoding API v6 für Adressen, Straßen, Hausnummern, Orte
 *  – Mapbox Search Box API (forward) für POIs (Sehenswürdigkeiten, Geschäfte, Restaurants)
 * Beide laufen parallel; Ergebnisse werden zusammengeführt und dedupliziert.
 */
export async function geocode(
  query: string,
  opts: { proximity?: LngLat; limit: number; referer?: string },
): Promise<Place[]> {
  const token = serverToken();

  const geo = new URL(`${API}/search/geocode/v6/forward`);
  geo.searchParams.set("q", query);
  geo.searchParams.set("access_token", token);
  geo.searchParams.set("language", "de");
  geo.searchParams.set("autocomplete", "true");
  geo.searchParams.set("limit", String(Math.min(10, opts.limit)));
  geo.searchParams.set("bbox", EUROPE_BBOX);
  if (opts.proximity) geo.searchParams.set("proximity", opts.proximity.join(","));

  const poi = new URL(`${API}/search/searchbox/v1/forward`);
  poi.searchParams.set("q", query);
  poi.searchParams.set("access_token", token);
  poi.searchParams.set("language", "de");
  poi.searchParams.set("limit", String(Math.min(10, opts.limit)));
  poi.searchParams.set("types", "poi");
  poi.searchParams.set("bbox", EUROPE_BBOX);
  if (opts.proximity) poi.searchParams.set("proximity", opts.proximity.join(","));

  const [geoRes, poiRes] = await Promise.allSettled([
    fetchJson(geo, opts.referer),
    fetchJson(poi, opts.referer),
  ]);

  if (geoRes.status === "rejected" && poiRes.status === "rejected") {
    throw geoRes.reason;
  }

  const features = (r: PromiseSettledResult<unknown>): GeoFeature[] =>
    r.status === "fulfilled" ? (((r.value as { features?: GeoFeature[] }).features ?? []) as GeoFeature[]) : [];

  const geoPlaces = features(geoRes).map(toPlace).filter((p): p is Place => p !== null);
  const poiPlaces = features(poiRes)
    .map(toPlace)
    .filter((p): p is Place => p !== null)
    .map((p) => ({ ...p, kind: "poi" as const }));

  // Reihenfolge: Hausnummern-Treffer zuerst, dann POIs und Orte abwechselnd
  const merged: Place[] = [];
  const seen = new Set<string>();
  const push = (p: Place) => {
    const key = `${p.name.toLowerCase()}|${p.coordinates[0].toFixed(4)}|${p.coordinates[1].toFixed(4)}`;
    if (seen.has(key) || seen.has(p.id)) return;
    seen.add(key);
    seen.add(p.id);
    merged.push(p);
  };
  const exact = geoPlaces.filter((p) => p.kind === "address");
  const rest = geoPlaces.filter((p) => p.kind !== "address");
  exact.forEach(push);
  const max = Math.max(rest.length, poiPlaces.length);
  for (let i = 0; i < max; i++) {
    if (poiPlaces[i]) push(poiPlaces[i]!);
    if (rest[i]) push(rest[i]!);
  }
  return merged.slice(0, opts.limit);
}

// ─── Directions ─────────────────────────────────────────────────────────────

interface DirStep {
  distance: number;
  duration: number;
  name?: string;
  ref?: string;
  destinations?: string;
  geometry: { coordinates: LngLat[] };
  maneuver: {
    type: string;
    modifier?: string;
    exit?: number;
    location: LngLat;
    bearing_before?: number;
    bearing_after?: number;
  };
}
interface DirRoute {
  distance: number;
  duration: number;
  geometry: { coordinates: LngLat[] };
  legs: {
    summary?: string;
    steps: DirStep[];
    annotation?: { maxspeed?: ({ speed?: number; unit?: string; unknown?: boolean; none?: boolean })[] };
  }[];
}

const MODIFIERS = new Set([
  "uturn",
  "sharp right",
  "right",
  "slight right",
  "straight",
  "slight left",
  "left",
  "sharp left",
]);

function toRoute(r: DirRoute, i: number): Route {
  const steps: RouteStep[] = [];
  const maxSpeeds: (number | null)[] = [];
  const summaries: string[] = [];
  for (const leg of r.legs) {
    if (leg.summary) summaries.push(leg.summary);
    for (const s of leg.steps) {
      steps.push({
        distance: s.distance,
        duration: s.duration,
        name: s.name ?? "",
        ref: s.ref || undefined,
        destinations: s.destinations || undefined,
        geometry: s.geometry.coordinates,
        maneuver: {
          type: s.maneuver.type,
          modifier: MODIFIERS.has(s.maneuver.modifier ?? "")
            ? (s.maneuver.modifier as RouteStep["maneuver"]["modifier"])
            : undefined,
          exit: s.maneuver.exit,
          location: s.maneuver.location,
          bearingBefore: s.maneuver.bearing_before ?? 0,
          bearingAfter: s.maneuver.bearing_after ?? 0,
        },
      });
    }
    for (const m of leg.annotation?.maxspeed ?? []) {
      if (m.none) maxSpeeds.push(Number.POSITIVE_INFINITY);
      else if (m.unknown || typeof m.speed !== "number") maxSpeeds.push(null);
      else maxSpeeds.push(m.unit === "mph" ? Math.round(m.speed * 1.609344) : m.speed);
    }
  }
  return {
    id: `route-${i}-${Math.round(r.distance)}-${Math.round(r.duration)}`,
    distance: r.distance,
    duration: r.duration,
    geometry: r.geometry.coordinates,
    steps,
    summary: summaries.join(", "),
    maxSpeeds,
  };
}

export async function directions(req: RouteRequest, referer?: string): Promise<Route[]> {
  const token = serverToken();
  const coords = `${req.origin.join(",")};${req.destination.join(",")}`;
  const url = new URL(`${API}/directions/v5/mapbox/${req.profile}/${coords}`);
  url.searchParams.set("access_token", token);
  url.searchParams.set("alternatives", "true");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("overview", "full");
  url.searchParams.set("steps", "true");
  url.searchParams.set("language", "de");
  url.searchParams.set("annotations", "maxspeed");
  const exclude = [
    req.avoidTolls && "toll",
    req.avoidMotorways && "motorway",
    req.avoidFerries && "ferry",
  ].filter(Boolean);
  if (exclude.length) url.searchParams.set("exclude", exclude.join(","));
  if (req.bearing != null && Number.isFinite(req.bearing)) {
    url.searchParams.set("bearings", `${Math.round(req.bearing)},60;`);
  }

  const data = (await fetchJson(url, referer)) as { code?: string; message?: string; routes?: DirRoute[] };
  if (data.code && data.code !== "Ok") {
    throw new MapboxUpstreamError(
      data.code === "NoRoute" ? "Keine Route gefunden." : (data.message ?? data.code),
      data.code === "NoRoute" ? 404 : 502,
    );
  }
  return (data.routes ?? []).map(toRoute);
}
