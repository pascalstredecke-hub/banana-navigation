"use client";
import { useEffect } from "react";
import { useSettings } from "@/features/settings/store";
import { useUi } from "@/lib/ui-store";

/** Fragt beim ersten Besuch (nach dem Splash) nach der Standort-Einwilligung. */
export function FirstVisitConsent() {
  useEffect(() => {
    const ask = () => {
      if (useSettings.getState().locationConsent === null) useUi.getState().setConsentOpen(true);
    };
    // warten, bis persistierte Einstellungen geladen sind
    if (useSettings.persist.hasHydrated()) {
      const t = setTimeout(ask, 1900);
      return () => clearTimeout(t);
    }
    return useSettings.persist.onFinishHydration(() => setTimeout(ask, 1900));
  }, []);
  return null;
}
