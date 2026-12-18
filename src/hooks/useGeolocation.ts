"use client";
import { useEffect } from "react";
import { useLocation } from "@/features/map/location-store";
import { useSettings } from "@/features/settings/store";
import { useNavigation } from "@/features/navigation/store";
import type { GeoFix } from "@/types";

/**
 * Startet die Standortverfolgung – aber erst, nachdem der Benutzer in der App
 * eingewilligt hat (locationConsent === true). Erst dann fragt der Browser
 * nach seiner eigenen Berechtigung.
 *
 * Hinweis: Browser drosseln oder stoppen Geolocation, wenn der Tab im Hintergrund
 * ist oder das Gerät gesperrt wird. Eine zuverlässige Hintergrundnavigation ist
 * nur mit einer nativen App möglich.
 */
export function useGeolocation() {
  const consent = useSettings((s) => s.locationConsent);

  useEffect(() => {
    if (consent !== true) return;
    const { setFix, setStatus } = useLocation.getState();
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable", "Dieses Gerät unterstützt keine Standortbestimmung.");
      return;
    }
    if (!window.isSecureContext) {
      setStatus("unavailable", "Standort erfordert HTTPS (oder localhost).");
      return;
    }
    setStatus("prompt");

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const c = pos.coords;
        const fix: GeoFix = {
          coordinates: [c.longitude, c.latitude],
          accuracy: c.accuracy,
          heading: c.heading != null && Number.isFinite(c.heading) ? c.heading : null,
          speed: c.speed != null && Number.isFinite(c.speed) ? c.speed : null,
          timestamp: pos.timestamp,
        };
        setFix(fix);
        useNavigation.getState().onFix(fix);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus("denied", "Standortzugriff wurde im Browser verweigert.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setStatus("error", "Position derzeit nicht verfügbar.");
        } else {
          // Timeout: weiterlaufen lassen, nächster Fix kommt meist
          if (!useLocation.getState().fix) setStatus("error", "Standortbestimmung dauert ungewöhnlich lange.");
        }
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [consent]);
}
