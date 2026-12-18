"use client";

import { useEffect, type ReactNode } from "react";
import { useSettings } from "@/features/settings/store";
import { usePlaces } from "@/features/favorites/store";
import { useGeolocation } from "@/hooks/useGeolocation";
import { usePendingTripWatcher } from "@/features/navigation/usePlanTrip";
import { LocationConsent } from "./LocationConsent";
import { SplashScreen } from "./SplashScreen";
import { PwaRegister } from "./PwaRegister";

/** Globale Client-Dienste: GPS, ausstehende Routen, Einwilligung, Splash, Service Worker. */
export function AppProviders({ children }: { children: ReactNode }) {
  // Persistierte Daten erst nach dem Mount laden → keine Hydration-Abweichungen
  useEffect(() => {
    void useSettings.persist.rehydrate();
    void usePlaces.persist.rehydrate();
  }, []);
  useGeolocation();
  usePendingTripWatcher();
  return (
    <>
      {children}
      <LocationConsent />
      <SplashScreen />
      <PwaRegister />
    </>
  );
}
