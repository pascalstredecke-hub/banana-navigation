import { describe, expect, it } from "vitest";
import type { GeoFix, LngLat, Route, RouteStep } from "@/types";
import { distance, cumulativeDistances, pointAlong, projectOnLine, bearing } from "@/lib/geo";
import { formatDistance, formatDuration, spokenDistance } from "@/lib/format";
import { computeProgress, prepareRoute } from "./progress";
import { spokenNow, spokenWithDistance, maneuverPhrase } from "./instructions";
import { NavigationSession } from "./session";

/**
 * Test-Route in München (synthetisch): 1 km nach Osten, dann rechts 500 m nach Süden.
 */
const A: LngLat = [11.5, 48.14];
const B: LngLat = [11.5 + 1000 / (111_320 * Math.cos((48.14 * Math.PI) / 180)), 48.14];
const C: LngLat = [B[0], 48.14 - 500 / 111_320];

function line(a: LngLat, b: LngLat, n = 20): LngLat[] {
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as LngLat);
}

const seg1 = line(A, B);
const seg2 = line(B, C, 10);
const geometry = [...seg1, ...seg2.slice(1)];

const steps: RouteStep[] = [
  { maneuver: { type: "depart", location: A, bearingBefore: 0, bearingAfter: 90 }, name: "Leopoldstraße", distance: 1000, duration: 100, geometry: seg1 },
  { maneuver: { type: "turn", modifier: "right", location: B, bearingBefore: 90, bearingAfter: 180 }, name: "Hauptstraße", distance: 500, duration: 60, geometry: seg2 },
  { maneuver: { type: "arrive", location: C, bearingBefore: 180, bearingAfter: 0 }, name: "", distance: 0, duration: 0, geometry: [C, C] },
];

const route: Route = {
  id: "test",
  distance: 1500,
  duration: 160,
  geometry,
  steps,
  summary: "Leopoldstraße",
  maxSpeeds: geometry.slice(1).map((_, i) => (i < 20 ? 50 : null)),
};

const fixAt = (c: LngLat, t: number, speed = 13): GeoFix => ({ coordinates: c, accuracy: 8, heading: null, speed, timestamp: t });

describe("geo", () => {
  it("berechnet Distanzen und Kurse", () => {
    expect(distance(A, B)).toBeCloseTo(1000, -1);
    expect(bearing(A, B)).toBeCloseTo(90, 0);
    expect(bearing(B, C)).toBeCloseTo(180, 0);
  });

  it("projiziert Punkte auf eine Linie", () => {
    const cum = cumulativeDistances(geometry);
    const p = pointAlong(geometry, cum, 400);
    const offset: LngLat = [p[0], p[1] + 20 / 111_320]; // 20 m nördlich
    const proj = projectOnLine(geometry, cum, offset)!;
    expect(proj.distanceToLine).toBeCloseTo(20, 0);
    expect(proj.distanceAlong).toBeCloseTo(400, -1);
  });
});

describe("Formatierung", () => {
  it("formatiert deutsch", () => {
    expect(formatDistance(347)).toBe("350 m");
    expect(formatDistance(1234)).toBe("1,2 km");
    expect(formatDuration(3 * 3600 + 20 * 60)).toBe("3 h 20 min");
    expect(spokenDistance(300)).toBe("300 Metern");
    expect(spokenDistance(1000)).toBe("einem Kilometer");
    expect(spokenDistance(1500)).toBe("1,5 Kilometern");
  });
});

describe("Anweisungen", () => {
  it("erzeugt deutsche Ansagen", () => {
    expect(spokenWithDistance(steps[1]!, 300)).toBe("In 300 Metern rechts abbiegen auf Hauptstraße.");
    expect(spokenNow(steps[1]!)).toBe("Und jetzt rechts abbiegen auf Hauptstraße.");
    expect(spokenNow(steps[2]!)).toBe("Du hast dein Ziel erreicht.");
    expect(maneuverPhrase({ ...steps[1]!, maneuver: { ...steps[1]!.maneuver, type: "roundabout", exit: 2 } })).toBe(
      "Im Kreisverkehr die zweite Ausfahrt nehmen auf Hauptstraße",
    );
    expect(maneuverPhrase({ ...steps[1]!, name: "", maneuver: { ...steps[1]!.maneuver, type: "continue", modifier: "straight" } })).toBe(
      "Dem Straßenverlauf folgen",
    );
  });
});

describe("Routenfortschritt", () => {
  const pr = prepareRoute(route);

  it("bestimmt nächstes Manöver und Restwerte", () => {
    const pos = pointAlong(geometry, pr.cum, 700);
    const p = computeProgress(pr, { coordinates: pos });
    expect(p.stepIndex).toBe(0);
    expect(p.nextStepIndex).toBe(1);
    expect(p.distanceToNextManeuver).toBeCloseTo(300, -1);
    expect(p.remainingDistance).toBeCloseTo(800, -1);
    expect(p.speedLimit).toBe(50);
    expect(p.arrived).toBe(false);
  });

  it("wechselt nach dem Abbiegen zum Ankunftsschritt", () => {
    const pos = pointAlong(geometry, pr.cum, 1200);
    const p = computeProgress(pr, { coordinates: pos });
    expect(p.stepIndex).toBe(1);
    expect(p.nextStepIndex).toBe(2);
    expect(p.distanceToNextManeuver).toBeCloseTo(300, -1);
    expect(p.speedLimit).toBeNull();
  });

  it("erkennt die Ankunft", () => {
    const p = computeProgress(pr, { coordinates: C });
    expect(p.arrived).toBe(true);
  });
});

describe("NavigationSession", () => {
  it("sagt Manöver an und erkennt Ankunft", () => {
    const s = new NavigationSession(route);
    const pr = s.prepared;
    const spoken: string[] = [];
    let t = 0;
    for (let d = 0; d <= 1500; d += 10) {
      const u = s.update(fixAt(pointAlong(geometry, pr.cum, d), (t += 1000)), t);
      if (u.announcement) spoken.push(u.announcement);
    }
    expect(spoken.some((x) => x.startsWith("In ") && x.includes("rechts abbiegen"))).toBe(true);
    expect(spoken).toContain("Und jetzt rechts abbiegen auf Hauptstraße.");
    expect(spoken[spoken.length - 1]).toMatch(/^Du hast dein Ziel erreicht\./);
  });

  it("fordert bei Abweichung eine Neuberechnung an", () => {
    const s = new NavigationSession(route);
    const pr = s.prepared;
    const base = pointAlong(geometry, pr.cum, 300);
    s.update(fixAt(base, 1000), 1000);
    const off: LngLat = [base[0], base[1] + 200 / 111_320]; // 200 m neben der Route
    const results = [2000, 3000, 4000].map((t) => s.update(fixAt(off, t), t));
    expect(results[0]!.shouldReroute).toBe(false);
    expect(results[2]!.shouldReroute).toBe(true);
    expect(results[2]!.status).toBe("rerouting");
    // Cooldown: kein erneuter Request direkt danach
    expect(s.update(fixAt(off, 5000), 5000).shouldReroute).toBe(false);
  });
});
