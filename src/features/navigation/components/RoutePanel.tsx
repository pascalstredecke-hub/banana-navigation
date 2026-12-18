"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertTriangle, Clock, Loader2, Navigation, Route as RouteIcon, Star, X, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useNavigation } from "@/features/navigation/store";
import { usePlaces } from "@/features/favorites/store";
import { useSettings } from "@/features/settings/store";
import { useLocation } from "@/features/map/location-store";
import { formatDistance, formatDuration, formatEta } from "@/lib/format";
import { unlockSpeech } from "@/services/speech";
import { cn } from "@/lib/cn";
import { useMapStore } from "@/features/map/map-store";

/** Routenübersicht: Ziel, Varianten (schnellste + Alternativen), Optionen, Start. */
export function RoutePanel() {
  const router = useRouter();
  const { destination, routes, selectedRoute, loading, error, awaitingLocation, computedAt } = useNavigation();
  const selectRoute = useNavigation((s) => s.selectRoute);
  const cancel = useNavigation((s) => s.cancel);
  const start = useNavigation((s) => s.start);
  const favorites = usePlaces((s) => s.favorites);
  const toggleFavorite = usePlaces((s) => s.toggleFavorite);
  const [showOptions, setShowOptions] = useState(false);
  const settings = useSettings();
  const fix = useLocation((s) => s.fix);

  if (!destination) return null;
  const isFav = favorites.some((f) => f.id === destination.id);
  const fastest = routes.reduce((m, r) => Math.min(m, r.duration), Infinity);

  const replan = () => {
    const origin = useLocation.getState().fix?.coordinates ?? null;
    void useNavigation.getState().planTo(destination, origin);
  };

  const setOpt = (key: "avoidTolls" | "avoidMotorways" | "avoidFerries", v: boolean) => {
    settings.set(key, v);
    replan();
  };

  const onStart = () => {
    unlockSpeech(); // iOS: Sprachausgabe im Klick freischalten
    start();
    useMapStore.getState().setCameraMode("follow");
    router.push("/navigation");
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-4"
      aria-label="Routenübersicht"
    >
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-neon-pink">Ziel</p>
          <h2 className="mt-1 truncate font-display text-2xl font-semibold">{destination.name}</h2>
          <p className="truncate text-sm text-muted">{destination.address}</p>
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(destination)}
          aria-label={isFav ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"}
          aria-pressed={isFav}
          className="glass flex h-11 w-11 items-center justify-center rounded-full"
        >
          <Star className={cn("h-5 w-5", isFav ? "fill-neon-pink text-neon-pink" : "text-muted")} />
        </button>
        <button type="button" onClick={cancel} aria-label="Route verwerfen" className="glass flex h-11 w-11 items-center justify-center rounded-full">
          <X className="h-5 w-5 text-muted" />
        </button>
      </header>

      {(loading || awaitingLocation) && (
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 text-sm text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-neon-cyan" />
          {awaitingLocation ? "Warte auf deinen Standort …" : "Berechne die beste Route …"}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div>
            <p className="text-ink">{error}</p>
            {fix && (
              <button type="button" onClick={replan} className="mt-2 font-semibold text-neon-cyan">
                Erneut versuchen
              </button>
            )}
          </div>
        </div>
      )}

      {routes.length > 0 && (
        <ul className="flex flex-col gap-2" role="radiogroup" aria-label="Routenvarianten">
          {routes.map((r, i) => {
            const sel = i === selectedRoute;
            const delta = r.duration - fastest;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  onClick={() => selectRoute(i)}
                  className={cn(
                    "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition",
                    sel ? "neon-border border-transparent bg-neon-pink/10" : "border-line bg-white/[0.03] hover:bg-white/[0.06]",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className={cn("font-display text-2xl font-bold", sel ? "text-ink" : "text-ink/80")}>
                        {formatDuration(r.duration)}
                      </span>
                      {i === 0 || delta < 60 ? (
                        <span className="rounded-full bg-neon-cyan/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-neon-cyan">
                          Schnellste
                        </span>
                      ) : (
                        <span className="text-xs text-muted">+{formatDuration(delta)}</span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted">
                      {formatDistance(r.distance)} · über {r.summary || "Hauptstrecke"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-dim">Ankunft</p>
                    <p className="font-display text-lg font-semibold text-neon-cyan">
                      {formatEta(r.duration, computedAt || undefined)}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          className="flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"
          aria-expanded={showOptions}
        >
          <SlidersHorizontal className="h-4 w-4" /> Routenoptionen
        </button>
        {showOptions && (
          <div className="mt-3 grid gap-2">
            {(
              [
                ["avoidTolls", "Mautstraßen vermeiden"],
                ["avoidMotorways", "Autobahnen vermeiden"],
                ["avoidFerries", "Fähren vermeiden"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3 text-sm">
                {label}
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) => setOpt(key, e.target.checked)}
                  className="h-5 w-5 accent-[#FF3EA5]"
                />
              </label>
            ))}
            <label className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3 text-sm">
              Aktuelle Verkehrslage berücksichtigen
              <input
                type="checkbox"
                checked={settings.profile === "driving-traffic"}
                onChange={(e) => {
                  settings.set("profile", e.target.checked ? "driving-traffic" : "driving");
                  replan();
                }}
                className="h-5 w-5 accent-[#FF3EA5]"
              />
            </label>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onStart}
        disabled={routes.length === 0}
        className="btn-neon flex h-16 items-center justify-center gap-3 rounded-2xl font-display text-lg font-bold tracking-wide text-white transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
      >
        <Navigation className="h-6 w-6 fill-white" />
        Navigation starten
      </button>
      {routes[selectedRoute] && (
        <p className="flex items-center justify-center gap-2 text-xs text-dim">
          <RouteIcon className="h-3.5 w-3.5" /> {routes[selectedRoute]!.steps.length} Manöver
          <Clock className="ml-2 h-3.5 w-3.5" /> Verkehrsdaten von Mapbox
        </p>
      )}
    </motion.section>
  );
}
