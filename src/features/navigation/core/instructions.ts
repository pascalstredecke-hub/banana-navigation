import type { ManeuverModifier, RouteStep } from "@/types";
import { spokenDistance } from "@/lib/format";

/**
 * Erzeugt deutsche Fahranweisungen ("du"-Ansprache) aus Mapbox-Manövern.
 * Rein funktional, ohne UI- oder Browser-Abhängigkeit.
 */

const DIRECTION: Record<ManeuverModifier, string> = {
  uturn: "wenden",
  "sharp right": "scharf rechts abbiegen",
  right: "rechts abbiegen",
  "slight right": "leicht rechts abbiegen",
  straight: "geradeaus fahren",
  "slight left": "leicht links abbiegen",
  left: "links abbiegen",
  "sharp left": "scharf links abbiegen",
};

const KEEP: Partial<Record<ManeuverModifier, string>> = {
  "sharp right": "rechts halten",
  right: "rechts halten",
  "slight right": "rechts halten",
  straight: "geradeaus halten",
  "slight left": "links halten",
  left: "links halten",
  "sharp left": "links halten",
};

const ORDINAL = ["", "erste", "zweite", "dritte", "vierte", "fünfte", "sechste", "siebte", "achte", "neunte"];

function roadLabel(step: RouteStep): string {
  if (step.name && step.ref) return `${step.name} (${step.ref})`;
  return step.name || step.ref || "";
}

/** Kernaussage ohne Distanz, z. B. "rechts abbiegen auf Hauptstraße". */
export function maneuverPhrase(step: RouteStep): string {
  const { type, modifier, exit } = step.maneuver;
  const road = roadLabel(step);
  const onto = road ? ` auf ${road}` : "";
  const toward = step.destinations ? ` Richtung ${step.destinations.split(",")[0]!.trim()}` : "";

  switch (type) {
    case "depart":
      return road ? `Starte auf ${road}` : "Fahre los";
    case "arrive":
      return "Du hast dein Ziel erreicht";
    case "roundabout":
    case "rotary":
    case "roundabout turn": {
      if (exit && exit > 0) {
        const ord = ORDINAL[exit] ?? `${exit}.`;
        return `Im Kreisverkehr die ${ord} Ausfahrt nehmen${onto}`;
      }
      return `In den Kreisverkehr einfahren${onto}`;
    }
    case "exit roundabout":
    case "exit rotary":
      return `Kreisverkehr verlassen${onto}`;
    case "merge":
      return `Einfädeln${onto}`;
    case "on ramp":
      return `Auffahrt nehmen${onto || toward}`;
    case "off ramp":
      return `${modifier && KEEP[modifier] ? `${cap(KEEP[modifier]!)} und ` : ""}Ausfahrt nehmen${toward || onto}`;
    case "fork":
      return `An der Gabelung ${modifier && KEEP[modifier] ? KEEP[modifier] : "der Straße folgen"}${toward || onto}`;
    case "end of road":
      return `Am Ende der Straße ${modifier ? DIRECTION[modifier] : "abbiegen"}${onto}`;
    case "continue":
    case "new name":
      if (!modifier || modifier === "straight") return `Dem Straßenverlauf folgen${onto}`;
      if (modifier === "uturn") return `Wenden${onto}`;
      return `${cap(KEEP[modifier] ?? DIRECTION[modifier])}${onto}`;
    case "turn":
    default:
      if (!modifier) return `Dem Straßenverlauf folgen${onto}`;
      if (modifier === "straight") return `Geradeaus weiterfahren${onto}`;
      return `${cap(DIRECTION[modifier])}${onto}`;
  }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Anzeigetext für das Banner (ohne Distanz). */
export function bannerText(step: RouteStep): string {
  return maneuverPhrase(step);
}

/** Gesprochene Ansage mit Distanz: "In 300 Metern rechts abbiegen auf Hauptstraße." */
export function spokenWithDistance(step: RouteStep, metersAway: number): string {
  if (step.maneuver.type === "arrive") {
    return `In ${spokenDistance(metersAway)} hast du dein Ziel erreicht.`;
  }
  return `In ${spokenDistance(metersAway)} ${lowerFirst(maneuverPhrase(step))}.`;
}

/** Ansage unmittelbar am Manöver: "Jetzt rechts abbiegen." */
export function spokenNow(step: RouteStep): string {
  if (step.maneuver.type === "arrive") return "Du hast dein Ziel erreicht.";
  const phrase = maneuverPhrase(step);
  if (phrase.startsWith("Dem Straßenverlauf")) return `${phrase}.`;
  return `Und jetzt ${lowerFirst(phrase)}.`;
}

/** "Dem Straßenverlauf für 12 Kilometer folgen." */
export function spokenFollow(metersToNext: number): string {
  const d = spokenDistance(metersToNext).replace(/Metern$/, "Meter").replace(/Kilometern$/, "Kilometer");
  return `Dem Straßenverlauf für ${d.replace("einem Kilometer", "einen Kilometer")} folgen.`;
}

/** Symbol-Schlüssel für die Manöver-Grafik. */
export type ManeuverIcon =
  | "straight"
  | "right"
  | "slight-right"
  | "sharp-right"
  | "left"
  | "slight-left"
  | "sharp-left"
  | "uturn"
  | "roundabout"
  | "merge"
  | "fork-left"
  | "fork-right"
  | "arrive"
  | "depart";

export function maneuverIcon(step: RouteStep): ManeuverIcon {
  const { type, modifier } = step.maneuver;
  if (type === "arrive") return "arrive";
  if (type === "depart") return "depart";
  if (type.includes("roundabout") || type.includes("rotary")) return "roundabout";
  if (type === "merge") return "merge";
  if (type === "fork" || type === "off ramp") {
    return modifier?.includes("left") ? "fork-left" : "fork-right";
  }
  switch (modifier) {
    case "right":
      return "right";
    case "slight right":
      return "slight-right";
    case "sharp right":
      return "sharp-right";
    case "left":
      return "left";
    case "slight left":
      return "slight-left";
    case "sharp left":
      return "sharp-left";
    case "uturn":
      return "uturn";
    default:
      return "straight";
  }
}
