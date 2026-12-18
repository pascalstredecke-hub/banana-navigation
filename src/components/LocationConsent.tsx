"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MapPin, ShieldCheck } from "lucide-react";
import { useSettings } from "@/features/settings/store";
import { useUi } from "@/lib/ui-store";

/**
 * In-App-Einwilligung vor der ersten Standortnutzung (DSGVO).
 * Erst nach "Standort freigeben" fragt der Browser nach seiner Berechtigung.
 */
export function LocationConsent() {
  const open = useUi((s) => s.consentOpen);
  const setOpen = useUi((s) => s.setConsentOpen);
  const set = useSettings((s) => s.set);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="consent-title"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="glass-strong w-full max-w-md rounded-[var(--radius-card)] p-6"
            style={{ marginBottom: "var(--safe-bottom)" }}
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-neon-cyan/15 text-neon-cyan shadow-[var(--shadow-neon-cyan)]">
              <MapPin className="h-7 w-7" />
            </div>
            <h2 id="consent-title" className="font-display text-2xl font-semibold">
              Standort freigeben?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Banana Navigation nutzt deinen Standort, um dich auf der Karte zu zeigen, Routen zu berechnen und dich
              zu navigieren. Die Position bleibt auf deinem Gerät und wird nur für Such- und Routenanfragen an Mapbox
              übertragen. Du kannst das jederzeit in den Einstellungen widerrufen.
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs text-dim">
              <ShieldCheck className="h-4 w-4" /> Kein Tracking, keine Weitergabe an Dritte.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => {
                  set("locationConsent", true);
                  setOpen(false);
                }}
                className="btn-neon h-12 w-full rounded-2xl sm:flex-1 font-semibold text-white"
              >
                Standort freigeben
              </button>
              <button
                type="button"
                onClick={() => {
                  set("locationConsent", false);
                  setOpen(false);
                }}
                className="h-12 w-full rounded-2xl sm:flex-1 bg-white/5 font-medium text-muted hover:bg-white/10"
              >
                Nicht jetzt
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
