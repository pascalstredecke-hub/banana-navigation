"use client";
import { useCallback, useEffect } from "react";
import type { Place } from "@/types";
import { useNavigation } from "./store";
import { usePlaces } from "@/features/favorites/store";
import { useLocation } from "@/features/map/location-store";
import { useUi } from "@/lib/ui-store";
import { useSettings } from "@/features/settings/store";

/** Ziel wählen → Route planen (holt bei Bedarf die Standort-Einwilligung ein). */
export function usePlanTrip() {
  return useCallback((place: Place) => {
    usePlaces.getState().addRecent(place);
    const origin = useLocation.getState().fix?.coordinates ?? null;
    if (useSettings.getState().locationConsent !== true) useUi.getState().setConsentOpen(true);
    void useNavigation.getState().planTo(place, origin);
  }, []);
}

/** Berechnet ausstehende Routen, sobald der erste GPS-Fix vorliegt. Einmal im Layout einbinden. */
export function usePendingTripWatcher() {
  const fix = useLocation((s) => s.fix);
  const awaiting = useNavigation((s) => s.awaitingLocation);
  const status = useLocation((s) => s.status);
  const locError = useLocation((s) => s.error);

  useEffect(() => {
    const { destination, planTo } = useNavigation.getState();
    if (awaiting && fix && destination) void planTo(destination, fix.coordinates);
  }, [awaiting, fix]);

  useEffect(() => {
    if (awaiting && (status === "denied" || status === "unavailable")) {
      useNavigation.setState({
        awaitingLocation: false,
        loading: false,
        error: locError ?? "Ohne Standort kann keine Route berechnet werden.",
      });
    }
  }, [awaiting, status, locError]);
}
