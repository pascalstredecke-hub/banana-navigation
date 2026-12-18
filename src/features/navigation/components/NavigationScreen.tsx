"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Flag, Info, LocateFixed, Map as MapIcon, Satellite, Volume2, VolumeX, X } from "lucide-react";
import { useNavigation } from "@/features/navigation/store";
import { useLocation } from "@/features/map/location-store";
import { useMapStore } from "@/features/map/map-store";
import { useSettings } from "@/features/settings/store";
import { useWakeLock } from "@/hooks/useWakeLock";
import { msToKmh } from "@/lib/format";
import { stopSpeech } from "@/services/speech";
import { IconButton } from "@/components/ui/IconButton";
import { overviewPadding } from "@/features/map/components/NavigationMap";
import { TurnInstruction } from "./TurnInstruction";
import { SpeedIndicator } from "./SpeedIndicator";
import { ETAIndicator } from "./ETAIndicator";

const NOTICE_KEY = "banana.bg-notice-dismissed";

/** Vollbild-Navigationsansicht. */
export function NavigationScreen() {
  const router = useRouter();
  const phase = useNavigation((s) => s.phase);
  const status = useNavigation((s) => s.status);
  const progress = useNavigation((s) => s.progress);
  const routes = useNavigation((s) => s.routes);
  const speed = useNavigation((s) => s.speed);
  const muted = useNavigation((s) => s.muted);
  const destination = useNavigation((s) => s.destination);
  const fix = useLocation((s) => s.fix);
  const locStatus = useLocation((s) => s.status);
  const cameraMode = useMapStore((s) => s.cameraMode);
  const keepScreenOn = useSettings((s) => s.keepScreenOn);
  const [notice, setNotice] = useState(false);

  useWakeLock(phase === "navigating" && keepScreenOn);

  useEffect(() => {
    if (phase !== "navigating") router.replace("/");
  }, [phase, router]);

  useEffect(() => {
    try {
      setNotice(sessionStorage.getItem(NOTICE_KEY) !== "1");
    } catch {
      setNotice(true);
    }
  }, []);

  const route = routes[0];
  if (phase !== "navigating" || !route) return null;

  const steps = route.steps;
  const next = progress ? steps[progress.nextStepIndex] ?? null : steps[1] ?? steps[0] ?? null;
  const then = progress ? steps[progress.nextStepIndex + 1] ?? null : null;
  const kmh = msToKmh(speed ?? fix?.speed);

  const end = () => {
    stopSpeech();
    useNavigation.getState().cancel();
    useMapStore.getState().setCameraMode("free");
    router.replace("/");
  };

  const overview = () => {
    const map = useMapStore.getState().map;
    if (!map) return;
    useMapStore.getState().setCameraMode("overview");
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of route.geometry) {
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    map.fitBounds([[minX, minY], [maxX, maxY]], { padding: overviewPadding(), pitch: 0, bearing: 0, duration: 1200 });
  };

  const dismissNotice = () => {
    setNotice(false);
    try {
      sessionStorage.setItem(NOTICE_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const arrived = status === "arrived";

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col" style={{ paddingTop: "calc(var(--safe-top) + 12px)" }}>
      {/* Oben: Manöver */}
      <div className="pointer-events-auto mx-auto w-full max-w-xl px-3 lg:ml-6 lg:mr-auto">
        {!arrived && (
          <TurnInstruction
            step={next}
            distance={progress?.distanceToNextManeuver ?? next?.distance ?? 0}
            then={then}
            rerouting={status === "rerouting"}
          />
        )}
        {status === "off-route" && (
          <p className="mt-2 rounded-xl bg-warn/15 px-4 py-2 text-sm text-warn">Abseits der Route – Neuberechnung folgt …</p>
        )}
        {(locStatus === "denied" || locStatus === "error") && (
          <p className="mt-2 rounded-xl bg-danger/15 px-4 py-2 text-sm text-danger">
            <Satellite className="mr-1 inline h-4 w-4" /> GPS-Signal fehlt – Navigation pausiert.
          </p>
        )}
      </div>

      {/* Rechts: Steuerung */}
      <div className="pointer-events-auto absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-2.5">
        <IconButton label={muted ? "Ton an" : "Stummschalten"} onClick={() => useNavigation.getState().toggleMute()} active={!muted}>
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </IconButton>
        <IconButton label="Routenübersicht" onClick={overview} active={cameraMode === "overview"}>
          <MapIcon className="h-5 w-5" />
        </IconButton>
      </div>

      <div className="flex-1" />

      {/* Neu zentrieren */}
      <AnimatePresence>
        {cameraMode !== "follow" && !arrived && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={() => useMapStore.getState().setCameraMode("follow")}
            className="glass pointer-events-auto mx-auto mb-3 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-neon-cyan"
          >
            <LocateFixed className="h-4 w-4" /> Neu zentrieren
          </motion.button>
        )}
      </AnimatePresence>

      {/* Unten: Geschwindigkeit + Panel */}
      <div className="pointer-events-auto mx-auto w-full max-w-xl px-3 lg:ml-6 lg:mr-auto" style={{ paddingBottom: "calc(var(--safe-bottom) + 12px)" }}>
        {!arrived && <SpeedIndicator kmh={kmh} limit={progress?.speedLimit ?? null} />}

        {notice && !arrived && (
          <div className="glass mt-3 flex items-start gap-3 rounded-2xl p-3 text-xs leading-relaxed text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-neon-cyan" />
            <p className="flex-1">
              Lass die App während der Fahrt geöffnet und den Bildschirm an. Browser pausieren GPS und Ansagen, wenn
              das Gerät gesperrt ist oder die App im Hintergrund läuft – eine Hintergrundnavigation bei gesperrtem
              iPhone ist mit einer Web-App nicht möglich.
            </p>
            <button type="button" onClick={dismissNotice} aria-label="Hinweis schließen" className="p-1 text-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="glass-strong mt-3 rounded-3xl p-4 sm:p-5">
          {arrived ? (
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neon-cyan/15 text-neon-cyan">
                <Flag className="h-7 w-7" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-semibold">Ziel erreicht</p>
                <p className="truncate text-sm text-muted">{destination?.name}</p>
              </div>
              <button type="button" onClick={end} className="btn-neon rounded-2xl px-6 py-3 font-semibold">
                Fertig
              </button>
            </div>
          ) : (
            <>
              <ETAIndicator
                remainingDistance={progress?.remainingDistance ?? route.distance}
                remainingDuration={progress?.remainingDuration ?? route.duration}
              />
              <div className="mt-4 flex items-center gap-3">
                <p className="min-w-0 flex-1 truncate font-mono text-[11px] text-dim">
                  {fix
                    ? `GPS ${fix.coordinates[1].toFixed(5)}, ${fix.coordinates[0].toFixed(5)} · ±${Math.round(fix.accuracy)} m`
                    : "Warte auf GPS …"}
                </p>
                <button
                  type="button"
                  onClick={end}
                  className="flex h-12 items-center gap-2 rounded-2xl bg-danger/15 px-5 font-semibold text-danger transition hover:bg-danger/25 active:scale-95"
                >
                  <X className="h-5 w-5" /> Beenden
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
