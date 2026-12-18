/**
 * Gemeinsame Domänentypen.
 *
 * Diese Typen sind bewusst UI-frei gehalten: Sie beschreiben Orte, Routen und
 * den Navigationszustand so, dass sie 1:1 in ein späteres natives Swift-Modell
 * (SwiftUI / CarPlay) übertragen werden können.
 */

/** [Längengrad, Breitengrad] – GeoJSON-Reihenfolge. */
export type LngLat = [lng: number, lat: number];

export type PlaceKind =
  | "address"
  | "street"
  | "poi"
  | "place"
  | "locality"
  | "postcode"
  | "region"
  | "country"
  | "other";

export interface Place {
  id: string;
  name: string;
  /** Vollständige, menschenlesbare Adresse. */
  address: string;
  coordinates: LngLat;
  kind: PlaceKind;
  /** z. B. "Restaurant", "Museum" (nur bei POIs). */
  category?: string;
}

export type ManeuverType =
  | "depart"
  | "arrive"
  | "turn"
  | "continue"
  | "new name"
  | "merge"
  | "on ramp"
  | "off ramp"
  | "fork"
  | "end of road"
  | "roundabout"
  | "rotary"
  | "roundabout turn"
  | "exit roundabout"
  | "exit rotary"
  | "notification"
  | (string & {});

export type ManeuverModifier =
  | "uturn"
  | "sharp right"
  | "right"
  | "slight right"
  | "straight"
  | "slight left"
  | "left"
  | "sharp left";

export interface Maneuver {
  type: ManeuverType;
  modifier?: ManeuverModifier;
  /** Ausfahrtnummer im Kreisverkehr. */
  exit?: number;
  location: LngLat;
  bearingBefore: number;
  bearingAfter: number;
}

export interface RouteStep {
  maneuver: Maneuver;
  /** Straßenname nach dem Manöver (kann leer sein). */
  name: string;
  /** Straßennummer, z. B. "A 9". */
  ref?: string;
  /** Wegweiser-Ziele, z. B. "München, Nürnberg". */
  destinations?: string;
  /** Meter dieses Abschnitts. */
  distance: number;
  /** Sekunden dieses Abschnitts. */
  duration: number;
  geometry: LngLat[];
}

export interface Route {
  id: string;
  /** Gesamtdistanz in Metern. */
  distance: number;
  /** Gesamtdauer in Sekunden (inkl. Verkehr, wenn verfügbar). */
  duration: number;
  geometry: LngLat[];
  steps: RouteStep[];
  /** Kurzbeschreibung, z. B. "A 9, B 13". */
  summary: string;
  /**
   * Tempolimit je Geometrie-Segment in km/h (Länge = geometry.length - 1).
   * null = unbekannt / keine verlässliche Angabe. Infinity = keine Begrenzung.
   */
  maxSpeeds: (number | null)[];
}

export interface GeoFix {
  coordinates: LngLat;
  /** Genauigkeit in Metern. */
  accuracy: number;
  /** Fahrtrichtung in Grad (0 = Norden) oder null. */
  heading: number | null;
  /** Geschwindigkeit in m/s oder null. */
  speed: number | null;
  timestamp: number;
}

export type RoutingProfile = "driving-traffic" | "driving";

export interface RouteRequest {
  origin: LngLat;
  destination: LngLat;
  profile: RoutingProfile;
  avoidTolls: boolean;
  avoidMotorways: boolean;
  avoidFerries: boolean;
  /** Aktuelle Fahrtrichtung – verhindert beim Rerouting Wenden-Anweisungen. */
  bearing?: number | null;
}
