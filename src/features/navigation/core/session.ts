import type { GeoFix, Route } from "@/types";
import { distance } from "@/lib/geo";
import {
  computeProgress,
  offRouteThreshold,
  prepareRoute,
  type PreparedRoute,
  type RouteProgress,
} from "./progress";
import { initialAnnouncerState, nextAnnouncement, type AnnouncerState } from "./announcer";

/**
 * NavigationSession – plattformunabhängige Zustandsmaschine der aktiven Navigation.
 *
 * Eingänge:  GPS-Fixes (update), neue Route (setRoute)
 * Ausgänge:  Fortschritt, Sprachansagen, Rerouting-Bedarf, Ankunft
 *
 * Keine Abhängigkeit zu React, DOM oder Mapbox GL. Dieselbe Logik kann später
 * nahezu 1:1 in Swift für eine native iOS-/CarPlay-App übertragen werden.
 */

export type SessionStatus = "navigating" | "off-route" | "rerouting" | "arrived";

export interface SessionUpdate {
  status: SessionStatus;
  progress: RouteProgress;
  /** Geglättete Geschwindigkeit in m/s (null, wenn unbekannt). */
  speed: number | null;
  /** Neue Sprachansage oder null. */
  announcement: string | null;
  /** true, wenn jetzt eine neue Route berechnet werden soll. */
  shouldReroute: boolean;
}

const OFF_ROUTE_FIXES = 3;
const REROUTE_COOLDOWN_MS = 12_000;

export class NavigationSession {
  private pr: PreparedRoute;
  private announcer: AnnouncerState = initialAnnouncerState();
  private lastAlong: number | undefined;
  private offRouteCount = 0;
  private lastRerouteAt = Number.NEGATIVE_INFINITY;
  private lastFix: GeoFix | null = null;
  private smoothedSpeed: number | null = null;
  private status: SessionStatus = "navigating";

  constructor(route: Route) {
    this.pr = prepareRoute(route);
  }

  get route(): Route {
    return this.pr.route;
  }

  get prepared(): PreparedRoute {
    return this.pr;
  }

  /** Neue Route nach Rerouting übernehmen. Bereits gesprochene Ansagen werden zurückgesetzt. */
  setRoute(route: Route) {
    this.pr = prepareRoute(route);
    this.announcer = initialAnnouncerState();
    this.lastAlong = undefined;
    this.offRouteCount = 0;
    this.status = "navigating";
  }

  markRerouteFailed() {
    if (this.status === "rerouting") this.status = "off-route";
  }

  update(fix: GeoFix, now = Date.now()): SessionUpdate {
    const speed = this.estimateSpeed(fix);
    const progress = computeProgress(this.pr, fix, this.lastAlong);

    if (this.status === "arrived") {
      return { status: "arrived", progress, speed, announcement: null, shouldReroute: false };
    }

    // ── Abweichung erkennen ───────────────────────────────────────
    const threshold = offRouteThreshold(fix.accuracy);
    const isOff = progress.distanceFromRoute > threshold && fix.accuracy < 150;
    this.offRouteCount = isOff ? this.offRouteCount + 1 : 0;

    let shouldReroute = false;
    if (this.offRouteCount >= OFF_ROUTE_FIXES) {
      if (this.status !== "rerouting" && now - this.lastRerouteAt > REROUTE_COOLDOWN_MS) {
        this.status = "rerouting";
        this.lastRerouteAt = now;
        shouldReroute = true;
      } else if (this.status === "navigating") {
        this.status = "off-route";
      }
    } else if (!isOff && this.status === "off-route") {
      this.status = "navigating";
    }

    // Fortschritt nur übernehmen, wenn wir auf der Route sind
    if (!isOff) this.lastAlong = progress.distanceAlong;

    let announcement: string | null = null;
    if (this.status === "navigating") {
      const res = nextAnnouncement(this.pr.route.steps, progress, speed, this.announcer);
      this.announcer = res.state;
      announcement = res.text;
      if (progress.arrived) this.status = "arrived";
    } else if (shouldReroute) {
      announcement = "Kein Problem, ich suche dir eine neue Route.";
    }

    return { status: this.status, progress, speed, announcement, shouldReroute };
  }

  /** Geschwindigkeit aus GPS oder – falls nicht geliefert – aus zwei Fixes. */
  private estimateSpeed(fix: GeoFix): number | null {
    let raw = fix.speed;
    const prev = this.lastFix;
    if ((raw == null || Number.isNaN(raw)) && prev) {
      const dt = (fix.timestamp - prev.timestamp) / 1000;
      if (dt > 0.5 && dt < 10) raw = distance(prev.coordinates, fix.coordinates) / dt;
    }
    this.lastFix = fix;
    if (raw == null || !Number.isFinite(raw)) return this.smoothedSpeed;
    this.smoothedSpeed = this.smoothedSpeed == null ? raw : this.smoothedSpeed * 0.6 + raw * 0.4;
    return this.smoothedSpeed;
  }
}
