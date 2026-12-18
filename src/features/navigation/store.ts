"use client";
import { create } from "zustand";
import type { GeoFix, LngLat, Place, Route } from "@/types";
import { fetchRoutes } from "@/services/api";
import { speak } from "@/services/speech";
import { useSettings } from "@/features/settings/store";
import { NavigationSession, type SessionStatus } from "./core/session";
import type { RouteProgress } from "./core/progress";

/**
 * Navigationszustand (React-Anbindung).
 * Die eigentliche Logik steckt in core/ (NavigationSession) – dieser Store
 * verbindet sie nur mit GPS, API und UI.
 */

export type TripPhase = "idle" | "planning" | "navigating";

interface NavigationStore {
  phase: TripPhase;
  destination: Place | null;
  routes: Route[];
  selectedRoute: number;
  loading: boolean;
  /** Ziel gewählt, aber noch kein GPS-Fix → Route wird berechnet, sobald einer da ist. */
  awaitingLocation: boolean;
  error: string | null;
  /** Zeitpunkt der Routenberechnung (für ETA-Anzeige in der Übersicht). */
  computedAt: number;

  // aktive Navigation
  status: SessionStatus | null;
  progress: RouteProgress | null;
  speed: number | null;
  lastAnnouncement: string | null;
  muted: boolean;

  planTo: (destination: Place, origin: LngLat | null) => Promise<void>;
  selectRoute: (i: number) => void;
  cancel: () => void;
  start: () => void;
  stop: () => void;
  toggleMute: () => void;
  onFix: (fix: GeoFix) => void;
}

let session: NavigationSession | null = null;
let rerouteAbort: AbortController | null = null;
let planAbort: AbortController | null = null;

function routeRequestBase() {
  const s = useSettings.getState();
  return {
    profile: s.profile,
    avoidTolls: s.avoidTolls,
    avoidMotorways: s.avoidMotorways,
    avoidFerries: s.avoidFerries,
  };
}

function say(text: string) {
  const s = useSettings.getState();
  if (!s.voiceEnabled || useNavigation.getState().muted) return;
  speak(text, { volume: s.voiceVolume, rate: s.voiceRate, pitch: s.voicePitch, voiceURI: s.voiceURI });
}

export const useNavigation = create<NavigationStore>()((set, get) => ({
  phase: "idle",
  destination: null,
  routes: [],
  selectedRoute: 0,
  loading: false,
  awaitingLocation: false,
  error: null,
  computedAt: 0,
  status: null,
  progress: null,
  speed: null,
  lastAnnouncement: null,
  muted: false,

  planTo: async (destination, origin) => {
    planAbort?.abort();
    set({ phase: "planning", destination, routes: [], selectedRoute: 0, error: null, loading: true, awaitingLocation: !origin });
    if (!origin) return;
    const ctrl = new AbortController();
    planAbort = ctrl;
    try {
      const routes = await fetchRoutes(
        { origin, destination: destination.coordinates, ...routeRequestBase() },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      set({ routes, loading: false, computedAt: Date.now() });
    } catch (e) {
      if (ctrl.signal.aborted) return;
      set({ error: e instanceof Error ? e.message : "Route konnte nicht berechnet werden.", loading: false });
    }
  },

  selectRoute: (i) => set({ selectedRoute: i }),

  cancel: () => {
    planAbort?.abort();
    get().stop();
    set({ phase: "idle", destination: null, routes: [], error: null, loading: false, awaitingLocation: false });
  },

  start: () => {
    const { routes, selectedRoute } = get();
    const route = routes[selectedRoute];
    if (!route) return;
    session = new NavigationSession(route);
    // gewählte Route an erste Stelle, Alternativen verwerfen
    set({
      phase: "navigating",
      routes: [route],
      selectedRoute: 0,
      status: "navigating",
      progress: null,
      lastAnnouncement: null,
      error: null,
    });
    say("Los geht’s! Ich bringe dich zu deinem Ziel. Gute Fahrt!");
  },

  stop: () => {
    session = null;
    rerouteAbort?.abort();
    set((s) => ({
      phase: s.phase === "navigating" ? "planning" : s.phase,
      status: null,
      progress: null,
      lastAnnouncement: null,
    }));
  },

  toggleMute: () => set((s) => ({ muted: !s.muted })),

  onFix: (fix) => {
    if (!session || get().phase !== "navigating") return;
    const u = session.update(fix);
    set({
      status: u.status,
      progress: u.progress,
      speed: u.speed,
      ...(u.announcement ? { lastAnnouncement: u.announcement } : {}),
    });
    if (u.announcement) say(u.announcement);

    if (u.shouldReroute) {
      const dest = get().destination;
      if (!dest) return;
      rerouteAbort?.abort();
      const ctrl = new AbortController();
      rerouteAbort = ctrl;
      const current = session;
      fetchRoutes(
        {
          origin: fix.coordinates,
          destination: dest.coordinates,
          bearing: fix.heading,
          ...routeRequestBase(),
        },
        ctrl.signal,
      )
        .then((routes) => {
          const r = routes[0];
          if (!r || ctrl.signal.aborted || session !== current || !session) return;
          session.setRoute(r);
          set({ routes: [r], status: "navigating" });
        })
        .catch(() => {
          if (ctrl.signal.aborted || session !== current) return;
          session?.markRerouteFailed();
          set({ status: "off-route" });
        });
    }
  },
}));

/** Aktuell aktive Route (gewählte Route in Übersicht oder Navigation). */
export function useActiveRoute(): Route | null {
  return useNavigation((s) => s.routes[s.selectedRoute] ?? null);
}
