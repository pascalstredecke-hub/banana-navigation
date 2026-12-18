import type { GeoFix, LngLat, Route } from "@/types";
import { bearing, cumulativeDistances, pointAlong, projectOnLine } from "@/lib/geo";

/**
 * Routenfortschritt: Projektion der GPS-Position auf die Route und Ableitung
 * aller Anzeigewerte. Reine Funktionen → testbar und portierbar (Swift/CarPlay).
 */

export interface PreparedRoute {
  route: Route;
  /** Kumulierte Meter je Geometriepunkt. */
  cum: number[];
  /** Geometrielänge in Metern. */
  length: number;
  /** Distanz entlang der Geometrie, an der Schritt i (dessen Manöver) beginnt. */
  stepStart: number[];
}

export function prepareRoute(route: Route): PreparedRoute {
  const cum = cumulativeDistances(route.geometry);
  const length = cum[cum.length - 1] ?? 0;

  // Schritt-Startpunkte über die Schrittlängen bestimmen und auf die
  // tatsächliche Geometrielänge normieren (API-Rundungen ausgleichen).
  const stepSum = route.steps.reduce((s, st) => s + st.distance, 0) || 1;
  const scale = length / stepSum;
  const stepStart: number[] = [];
  let acc = 0;
  for (const st of route.steps) {
    stepStart.push(acc * scale);
    acc += st.distance;
  }
  // Ankunftsschritt liegt exakt am Ende
  if (route.steps.length > 0 && route.steps[route.steps.length - 1]!.maneuver.type === "arrive") {
    stepStart[stepStart.length - 1] = length;
  }
  return { route, cum, length, stepStart };
}

export interface RouteProgress {
  /** Auf die Route eingerastete Position. */
  snapped: LngLat;
  /** Abstand der echten Position zur Route (m). */
  distanceFromRoute: number;
  /** Zurückgelegte Meter entlang der Route. */
  distanceAlong: number;
  /** Index des Schritts, auf dem man sich befindet. */
  stepIndex: number;
  /** Index des nächsten Manövers (= stepIndex + 1, oder letzter). */
  nextStepIndex: number;
  /** Meter bis zum nächsten Manöver. */
  distanceToNextManeuver: number;
  remainingDistance: number;
  /** Restzeit in Sekunden (anteilig aus den Schrittdauern). */
  remainingDuration: number;
  /** Tempolimit in km/h am aktuellen Segment (null = unbekannt, Infinity = keins). */
  speedLimit: number | null;
  /** Kurs der Route an der aktuellen Position. */
  routeBearing: number;
  arrived: boolean;
}

/** Fenster, in dem die Projektion gesucht wird (verhindert Sprünge bei Schleifen). */
const BACK_WINDOW = 80;
const FORWARD_WINDOW = 1500;
export const ARRIVAL_RADIUS = 30;

export function computeProgress(
  pr: PreparedRoute,
  fix: Pick<GeoFix, "coordinates">,
  previousAlong?: number,
): RouteProgress {
  const { route, cum, length, stepStart } = pr;
  const window =
    previousAlong != null
      ? { from: previousAlong - BACK_WINDOW, to: previousAlong + FORWARD_WINDOW }
      : undefined;

  let proj = projectOnLine(route.geometry, cum, fix.coordinates, window);
  // Fallback: komplette Linie durchsuchen, falls Fenster nichts Brauchbares liefert
  if (!proj || (window && proj.distanceToLine > 100)) {
    const full = projectOnLine(route.geometry, cum, fix.coordinates);
    if (full && (!proj || full.distanceToLine < proj.distanceToLine)) proj = full;
  }
  if (!proj) {
    throw new Error("Route hat keine Geometrie");
  }

  const along = Math.min(length, Math.max(0, proj.distanceAlong));

  // aktueller Schritt: letzter Schritt, dessen Start <= along
  let stepIndex = 0;
  for (let i = 0; i < stepStart.length; i++) {
    if (stepStart[i]! <= along + 0.5) stepIndex = i;
    else break;
  }
  const lastIdx = route.steps.length - 1;
  // Auf dem Ankunftsschritt selbst gibt es kein "nächstes" Manöver mehr.
  if (stepIndex === lastIdx && lastIdx > 0 && along < length) stepIndex = lastIdx - 1;
  const nextStepIndex = Math.min(stepIndex + 1, lastIdx);
  const distanceToNextManeuver = Math.max(0, (stepStart[nextStepIndex] ?? length) - along);

  const remainingDistance = Math.max(0, length - along);

  // Restzeit: aktueller Schritt anteilig + alle folgenden Schritte
  let remainingDuration = 0;
  for (let i = stepIndex; i < route.steps.length; i++) {
    const st = route.steps[i]!;
    if (i === stepIndex) {
      const start = stepStart[i]!;
      const end = stepStart[i + 1] ?? length;
      const span = Math.max(1, end - start);
      const frac = Math.min(1, Math.max(0, (end - along) / span));
      remainingDuration += st.duration * frac;
    } else {
      remainingDuration += st.duration;
    }
  }

  const seg = proj.segmentIndex;
  const a = route.geometry[seg]!;
  const b = route.geometry[seg + 1] ?? pointAlong(route.geometry, cum, along + 20);
  const routeBearing = bearing(a, b);

  const speedLimit = route.maxSpeeds[seg] ?? null;

  return {
    snapped: proj.point,
    distanceFromRoute: proj.distanceToLine,
    distanceAlong: along,
    stepIndex,
    nextStepIndex,
    distanceToNextManeuver,
    remainingDistance,
    remainingDuration,
    speedLimit,
    routeBearing,
    arrived: remainingDistance <= ARRIVAL_RADIUS,
  };
}

/**
 * Abweichungsschwelle: großzügig bei schlechter GPS-Genauigkeit,
 * damit ungenaue Fixes in Häuserschluchten kein Rerouting auslösen.
 */
export function offRouteThreshold(accuracy: number): number {
  return Math.min(120, Math.max(45, accuracy * 1.5 + 15));
}
