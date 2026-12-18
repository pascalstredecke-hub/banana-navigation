import type { LngLat } from "@/types";

const R = 6_371_008.8; // mittlerer Erdradius in Metern
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

/** Großkreis-Entfernung in Metern. */
export function distance(a: LngLat, b: LngLat): number {
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Anfangskurs von a nach b in Grad (0–360, 0 = Norden). */
export function bearing(a: LngLat, b: LngLat): number {
  const φ1 = toRad(a[1]);
  const φ2 = toRad(b[1]);
  const Δλ = toRad(b[0] - a[0]);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Kleinste Winkeldifferenz (0–180). */
export function angleDiff(a: number, b: number): number {
  const d = Math.abs(((a - b + 540) % 360) - 180);
  return d;
}

/** Interpoliert zwischen zwei Punkten (lineare Näherung, für kurze Segmente ausreichend). */
export function lerp(a: LngLat, b: LngLat, t: number): LngLat {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Kumulierte Distanzen entlang einer Linie; result[i] = Meter bis Punkt i. */
export function cumulativeDistances(line: LngLat[]): number[] {
  const out = new Array<number>(line.length);
  let acc = 0;
  out[0] = 0;
  for (let i = 1; i < line.length; i++) {
    acc += distance(line[i - 1]!, line[i]!);
    out[i] = acc;
  }
  return out;
}

export interface Projection {
  point: LngLat;
  /** Index des Segments (Punkt i → i+1). */
  segmentIndex: number;
  /** Abstand des Punkts zur Linie in Metern. */
  distanceToLine: number;
  /** Meter vom Linienanfang bis zum projizierten Punkt. */
  distanceAlong: number;
}

/**
 * Projiziert einen Punkt auf eine Polylinie (lokale äquirektanguläre Projektion –
 * auf Segmentebene sehr genau). Optional nur innerhalb eines Distanzfensters,
 * damit bei Schleifen/Überlagerungen nicht auf den falschen Abschnitt gesprungen wird.
 */
export function projectOnLine(
  line: LngLat[],
  cum: number[],
  p: LngLat,
  window?: { from: number; to: number },
): Projection | null {
  let best: Projection | null = null;
  const cosLat = Math.cos(toRad(p[1]));
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * cosLat;

  for (let i = 0; i < line.length - 1; i++) {
    const segStart = cum[i]!;
    const segEnd = cum[i + 1]!;
    if (window && (segEnd < window.from || segStart > window.to)) continue;

    const a = line[i]!;
    const b = line[i + 1]!;
    const ax = (a[0] - p[0]) * mPerDegLng;
    const ay = (a[1] - p[1]) * mPerDegLat;
    const bx = (b[0] - p[0]) * mPerDegLng;
    const by = (b[1] - p[1]) * mPerDegLat;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : -(ax * dx + ay * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = ax + t * dx;
    const py = ay + t * dy;
    const d = Math.hypot(px, py);
    if (!best || d < best.distanceToLine) {
      best = {
        point: lerp(a, b, t),
        segmentIndex: i,
        distanceToLine: d,
        distanceAlong: segStart + t * (segEnd - segStart),
      };
    }
  }
  return best;
}

/** Punkt in einer bestimmten Distanz entlang der Linie. */
export function pointAlong(line: LngLat[], cum: number[], meters: number): LngLat {
  if (meters <= 0) return line[0]!;
  const total = cum[cum.length - 1]!;
  if (meters >= total) return line[line.length - 1]!;
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid]! <= meters) lo = mid;
    else hi = mid;
  }
  const seg = cum[hi]! - cum[lo]!;
  return lerp(line[lo]!, line[hi]!, seg === 0 ? 0 : (meters - cum[lo]!) / seg);
}

/** Teilstück einer Linie ab einer Distanz (für "verbleibende Route"). */
export function sliceFrom(line: LngLat[], cum: number[], meters: number): LngLat[] {
  const start = pointAlong(line, cum, meters);
  const idx = cum.findIndex((c) => c > meters);
  if (idx === -1) return [start, line[line.length - 1]!];
  return [start, ...line.slice(idx)];
}

export function isValidLngLat(v: unknown): v is LngLat {
  return (
    Array.isArray(v) &&
    v.length === 2 &&
    typeof v[0] === "number" &&
    typeof v[1] === "number" &&
    Number.isFinite(v[0]) &&
    Number.isFinite(v[1]) &&
    Math.abs(v[0]) <= 180 &&
    Math.abs(v[1]) <= 90
  );
}
