import type { RouteStep } from "@/types";
import type { RouteProgress } from "./progress";
import { spokenFollow, spokenNow, spokenWithDistance } from "./instructions";

/**
 * Entscheidet, WANN welche Sprachansage fällig ist. Gibt Text zurück,
 * spricht aber nicht selbst (Ausgabe übernimmt der Speech-Service der Plattform).
 */

type Stage = "far" | "near" | "now" | "follow";

export interface AnnouncerState {
  /** Bereits gesprochene Stufen je Schrittindex. */
  spoken: Record<number, Stage[]>;
  arrivedSpoken: boolean;
}

export const initialAnnouncerState = (): AnnouncerState => ({ spoken: {}, arrivedSpoken: false });

export function thresholds(speedMs: number | null) {
  const v = speedMs ?? 10;
  if (v > 22) return { far: 1500, near: 500, now: Math.max(60, v * 3) }; // Autobahn
  if (v > 14) return { far: 800, near: 300, now: Math.max(40, v * 3) }; // Landstraße
  return { far: 500, near: 200, now: Math.max(30, v * 3) }; // Stadt
}

export function nextAnnouncement(
  steps: RouteStep[],
  progress: RouteProgress,
  speedMs: number | null,
  state: AnnouncerState,
): { text: string | null; state: AnnouncerState } {
  if (progress.arrived) {
    if (state.arrivedSpoken) return { text: null, state };
    return { text: "Du hast dein Ziel erreicht. Schön, dass du gut angekommen bist!", state: { ...state, arrivedSpoken: true } };
  }

  const idx = progress.nextStepIndex;
  const step = steps[idx];
  if (!step) return { text: null, state };

  const d = progress.distanceToNextManeuver;
  const t = thresholds(speedMs);
  const done = state.spoken[idx] ?? [];
  const mark = (stage: Stage, text: string) => ({
    text,
    state: { ...state, spoken: { ...state.spoken, [idx]: [...done, stage] } },
  });

  // Ankunft wird über progress.arrived angesagt – vorher nur Vorankündigung
  if (d <= t.now && !done.includes("now")) {
    if (step.maneuver.type === "arrive") return { text: null, state };
    return mark("now", spokenNow(step));
  }
  if (d <= t.near && d > t.now && !done.includes("near") && !done.includes("now")) {
    return mark("near", spokenWithDistance(step, d));
  }
  if (d <= t.far && d > t.near * 1.4 && !done.some((s) => s !== "follow")) {
    return mark("far", spokenWithDistance(step, d));
  }
  // Lange Strecke ohne Manöver: einmalig "Dem Straßenverlauf folgen"
  if (d > Math.max(2000, t.far * 1.5) && done.length === 0) {
    return mark("follow", spokenFollow(d));
  }
  return { text: null, state };
}
