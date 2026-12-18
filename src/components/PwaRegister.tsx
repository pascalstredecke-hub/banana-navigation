"use client";
import { useEffect } from "react";

/** Registriert den Service Worker (nur im Produktionsbuild, damit Dev-HMR nicht stört). */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((e) => console.warn("SW-Registrierung fehlgeschlagen", e));
  }, []);
  return null;
}
