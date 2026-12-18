"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapboxMap, Marker } from "mapbox-gl";
import type { FeatureCollection, LineString } from "geojson";
import { useMapStore } from "@/features/map/map-store";
import { useLocation } from "@/features/map/location-store";
import { useNavigation } from "@/features/navigation/store";
import { useSettings } from "@/features/settings/store";
import { applyNeonTheme, BUILDINGS_LAYER, DEFAULT_STYLE } from "@/features/map/theme";
import { cumulativeDistances, sliceFrom } from "@/lib/geo";
import type { LngLat } from "@/types";
import { TokenMissing } from "./TokenMissing";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
const CUSTOM_STYLE = process.env.NEXT_PUBLIC_MAPBOX_STYLE_URL ?? "";
const ROUTES_SRC = "banana-routes";
const GERMANY: LngLat = [10.45, 51.16];

const EMPTY: FeatureCollection<LineString> = { type: "FeatureCollection", features: [] };

function isDesktop() {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
}

export function overviewPadding() {
  if (isDesktop()) return { top: 90, bottom: 90, left: 480, right: 110 };
  const h = typeof window !== "undefined" ? window.innerHeight : 800;
  return { top: 110, bottom: Math.round(h * 0.48), left: 40, right: 40 };
}

function followPadding() {
  const h = typeof window !== "undefined" ? window.innerHeight : 800;
  // Position im unteren Drittel → mehr Vorausschau
  return isDesktop() ? { top: h * 0.4, bottom: 60, left: 440, right: 60 } : { top: h * 0.42, bottom: 140, left: 0, right: 0 };
}

function addRouteLayers(map: MapboxMap) {
  if (map.getSource(ROUTES_SRC)) return;
  map.addSource(ROUTES_SRC, { type: "geojson", data: EMPTY, lineMetrics: true });
  const before = map.getStyle()?.layers?.find((l) => l.type === "symbol")?.id;
  const sel = ["==", ["get", "selected"], true];
  const alt = ["==", ["get", "selected"], false];
  map.addLayer(
    {
      id: "route-alt",
      type: "line",
      source: ROUTES_SRC,
      filter: alt as never,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#6C5AA8", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3, 16, 7], "line-opacity": 0.75 },
    },
    before,
  );
  map.addLayer(
    {
      id: "route-glow",
      type: "line",
      source: ROUTES_SRC,
      filter: sel as never,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#FF3EA5",
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 10, 16, 26],
        "line-blur": 14,
        "line-opacity": 0.45,
      },
    },
    before,
  );
  map.addLayer(
    {
      id: "route-casing",
      type: "line",
      source: ROUTES_SRC,
      filter: sel as never,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#3a0b26", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 6, 16, 13] },
    },
    before,
  );
  map.addLayer(
    {
      id: "route-line",
      type: "line",
      source: ROUTES_SRC,
      filter: sel as never,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3.5, 16, 8],
        "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "#FF3EA5", 0.6, "#FF5FB4", 1, "#C77DFF"],
      },
    },
    before,
  );
}

function puckElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "banana-puck";
  el.setAttribute("aria-label", "Dein Standort");
  el.innerHTML = '<span class="banana-puck__pulse"></span><span class="banana-puck__arrow"></span><span class="banana-puck__core"></span>';
  return el;
}

function pinElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "banana-pin";
  el.innerHTML = `<svg viewBox="0 0 34 44" width="34" height="44" aria-hidden="true">
    <defs><linearGradient id="bp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF3EA5"/><stop offset="1" stop-color="#9B5CFF"/></linearGradient></defs>
    <path d="M17 43s15-14.6 15-26A15 15 0 0 0 2 17c0 11.4 15 26 15 26z" fill="url(#bp)" stroke="#fff" stroke-opacity=".85" stroke-width="1.5"/>
    <circle cx="17" cy="17" r="5.5" fill="#080B14"/></svg>`;
  return el;
}

export function NavigationMap() {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const markers = useRef<{ puck?: Marker; dest?: Marker; start?: Marker }>({});
  const anim = useRef<{ raf: number; from: LngLat; to: LngLat; start: number } | null>(null);
  const centeredOnce = useRef(false);
  const puckOnMap = useRef(false);

  const map = useMapStore((s) => s.map);
  const ready = useMapStore((s) => s.ready);
  const cameraMode = useMapStore((s) => s.cameraMode);
  const pitched = useMapStore((s) => s.pitched);
  const buildings3d = useSettings((s) => s.buildings3d);

  const fix = useLocation((s) => s.fix);
  const phase = useNavigation((s) => s.phase);
  const routes = useNavigation((s) => s.routes);
  const selected = useNavigation((s) => s.selectedRoute);
  const destination = useNavigation((s) => s.destination);
  const progress = useNavigation((s) => s.progress);
  const speed = useNavigation((s) => s.speed);

  const activeRoute = routes[selected] ?? null;
  const activeCum = useMemo(() => (activeRoute ? cumulativeDistances(activeRoute.geometry) : null), [activeRoute]);

  // ── Karte initialisieren ────────────────────────────────────────
  useEffect(() => {
    if (!TOKEN || !container.current) return;
    let cancelled = false;
    let instance: MapboxMap | null = null;

    (async () => {
      const mapboxgl = (await import("mapbox-gl")).default;
      if (cancelled || !container.current) return;
      mapboxgl.accessToken = TOKEN;
      const start = useLocation.getState().fix?.coordinates;
      instance = new mapboxgl.Map({
        container: container.current,
        style: CUSTOM_STYLE || DEFAULT_STYLE,
        center: start ?? GERMANY,
        zoom: start ? 15.5 : 5.2,
        pitch: start ? 58 : 30,
        bearing: -12,
        maxPitch: 78,
        antialias: true,
        attributionControl: false,
        language: "de",
        cooperativeGestures: false,
      });
      const m = instance;
      m.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");

      m.on("style.load", () => {
        applyNeonTheme(m, { buildings3d: useSettings.getState().buildings3d, customStyle: !!CUSTOM_STYLE });
        addRouteLayers(m);
        useMapStore.getState().setReady(true);
      });

      // Benutzerinteraktion → freie Kamera
      const toFree = (e: { originalEvent?: unknown }) => {
        if (e.originalEvent) useMapStore.getState().setCameraMode("free");
      };
      m.on("dragstart", toFree);
      m.on("rotatestart", toFree);
      m.on("pitchstart", toFree);
      m.on("wheel", () => useMapStore.getState().setCameraMode("free"));
      m.on("rotate", () => useMapStore.getState().setBearing(m.getBearing()));
      m.on("pitchend", () => useMapStore.getState().setPitched(m.getPitch() > 20));

      m.on("click", "route-alt", (e) => {
        const idx = e.features?.[0]?.properties?.index;
        if (typeof idx === "number") useNavigation.getState().selectRoute(idx);
      });
      m.on("mouseenter", "route-alt", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "route-alt", () => (m.getCanvas().style.cursor = ""));

      m.on("error", (e) => {
        const status = (e.error as { status?: number } | undefined)?.status;
        if (status === 401 || status === 403) {
          setError("Der Mapbox-Token ist ungültig oder für diese Domain nicht freigegeben.");
        }
      });

      // Puck & Marker
      markers.current.puck = new mapboxgl.Marker({
        element: puckElement(),
        rotationAlignment: "map",
        pitchAlignment: "map",
      });
      markers.current.dest = new mapboxgl.Marker({ element: pinElement(), anchor: "bottom" });
      markers.current.start = new mapboxgl.Marker({ element: Object.assign(document.createElement("div"), { className: "banana-start" }) });

      useMapStore.getState().setMap(m);
    })().catch((e) => setError(e instanceof Error ? e.message : "Karte konnte nicht geladen werden."));

    return () => {
      cancelled = true;
      if (anim.current) cancelAnimationFrame(anim.current.raf);
      markers.current.puck?.remove();
      markers.current.dest?.remove();
      markers.current.start?.remove();
      markers.current = {};
      puckOnMap.current = false;
      instance?.remove();
      useMapStore.getState().setMap(null);
      useMapStore.getState().setReady(false);
    };
  }, []);

  // ── 3D-Gebäude an/aus ───────────────────────────────────────────
  useEffect(() => {
    if (!map || !ready || !map.getLayer(BUILDINGS_LAYER)) return;
    map.setLayoutProperty(BUILDINGS_LAYER, "visibility", buildings3d ? "visible" : "none");
  }, [map, ready, buildings3d]);

  // ── Routenlinien ────────────────────────────────────────────────
  useEffect(() => {
    if (!map || !ready) return;
    const src = map.getSource(ROUTES_SRC) as GeoJSONSource | undefined;
    if (!src) return;
    if (phase === "idle" || routes.length === 0) {
      src.setData(EMPTY);
      return;
    }
    if (phase === "navigating" && activeRoute && activeCum && progress) {
      const remaining = sliceFrom(activeRoute.geometry, activeCum, progress.distanceAlong);
      src.setData({
        type: "FeatureCollection",
        features: [{ type: "Feature", properties: { selected: true, index: 0 }, geometry: { type: "LineString", coordinates: remaining } }],
      });
      return;
    }
    // Alternativen zuerst, damit die gewählte Route oben liegt
    const order = routes.map((r, i) => ({ r, i })).sort((a, b) => Number(a.i === selected) - Number(b.i === selected));
    src.setData({
      type: "FeatureCollection",
      features: order.map(({ r, i }) => ({
        type: "Feature",
        properties: { selected: i === selected, index: i },
        geometry: { type: "LineString", coordinates: r.geometry },
      })),
    });
  }, [map, ready, phase, routes, selected, activeRoute, activeCum, progress]);

  // ── Übersicht: Route einpassen ──────────────────────────────────
  useEffect(() => {
    if (!map || !ready || phase !== "planning" || !activeRoute) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of activeRoute.geometry) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    useMapStore.getState().setCameraMode("overview");
    map.fitBounds([[minX, minY], [maxX, maxY]], { padding: overviewPadding(), pitch: 45, bearing: 0, duration: 1400, maxZoom: 16 });
    // Nur bei neuer Routenauswahl neu einpassen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, ready, phase, activeRoute?.id]);

  // ── Ziel- und Startmarker ───────────────────────────────────────
  useEffect(() => {
    if (!map) return;
    const { dest, start } = markers.current;
    if (destination && phase !== "idle") dest?.setLngLat(destination.coordinates).addTo(map);
    else dest?.remove();
    const origin = activeRoute?.geometry[0];
    if (phase === "planning" && origin) start?.setLngLat(origin).addTo(map);
    else start?.remove();
  }, [map, destination, phase, activeRoute]);

  // ── Standort-Puck & Kamera ─────────────────────────────────────
  useEffect(() => {
    const puck = markers.current.puck;
    if (!map || !puck || !fix) return;

    const navigating = phase === "navigating";
    const onRoute = navigating && progress && progress.distanceFromRoute < 35;
    const target: LngLat = onRoute ? progress!.snapped : fix.coordinates;
    const moving = (speed ?? fix.speed ?? 0) > 1.5;
    const heading = moving && fix.heading != null ? fix.heading : navigating && progress ? progress.routeBearing : fix.heading;

    const el = puck.getElement();
    el.dataset.heading = String(heading != null);
    el.dataset.nav = String(navigating);
    if (heading != null) puck.setRotation(heading);

    // Puck sanft animieren
    if (!puckOnMap.current) {
      puck.setLngLat(target).addTo(map);
      puckOnMap.current = true;
    } else {
      const from = puck.getLngLat().toArray() as LngLat;
      if (anim.current) cancelAnimationFrame(anim.current.raf);
      const startT = performance.now();
      const dur = 950;
      const step = (now: number) => {
        const t = Math.min(1, (now - startT) / dur);
        puck.setLngLat([from[0] + (target[0] - from[0]) * t, from[1] + (target[1] - from[1]) * t]);
        if (t < 1 && anim.current) anim.current.raf = requestAnimationFrame(step);
      };
      anim.current = { raf: requestAnimationFrame(step), from, to: target, start: startT };
    }

    // Kamera
    if (navigating && cameraMode === "follow") {
      const v = speed ?? 0;
      const zoom = v > 25 ? 15.2 : v > 14 ? 16 : 17;
      map.easeTo({
        center: target,
        bearing: heading ?? map.getBearing(),
        pitch: pitched ? 62 : 0,
        zoom,
        padding: followPadding(),
        duration: 1000,
        easing: (t) => t,
        essential: true,
      });
    } else if (!centeredOnce.current && phase === "idle") {
      centeredOnce.current = true;
      map.flyTo({ center: fix.coordinates, zoom: 15.5, pitch: pitched ? 58 : 0, duration: 2200, essential: true });
    }
  }, [map, fix, phase, progress, speed, cameraMode, pitched]);

  if (!TOKEN) return <TokenMissing />;

  return (
    <>
      <div className="absolute inset-0">
        <div ref={container} className="h-full w-full" aria-label="3D-Karte" role="region" />
      </div>
      {error && (
        <div className="absolute inset-x-4 top-24 z-30 mx-auto max-w-md rounded-2xl border border-danger/40 bg-surface/95 p-4 text-sm text-ink shadow-xl">
          <p className="font-semibold text-danger">Kartenfehler</p>
          <p className="mt-1 text-muted">{error}</p>
        </div>
      )}
    </>
  );
}
