"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { RouteStep } from "@/types";
import { bannerText, maneuverIcon } from "@/features/navigation/core/instructions";
import { splitDistance } from "@/lib/format";
import { ManeuverArrow } from "./ManeuverArrow";

/** Banner oben: nächstes Manöver, Distanz und – falls vorhanden – das übernächste. */
export function TurnInstruction({
  step,
  distance,
  then,
  rerouting,
}: {
  step: RouteStep | null;
  distance: number;
  then?: RouteStep | null;
  rerouting?: boolean;
}) {
  if (rerouting) {
    return (
      <div className="glass-strong flex items-center gap-4 rounded-3xl p-5" role="status" aria-live="polite">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-neon-pink/30 border-t-neon-pink" />
        <div>
          <p className="font-display text-xl font-semibold">Route wird neu berechnet</p>
          <p className="text-sm text-muted">Du hast die Route verlassen.</p>
        </div>
      </div>
    );
  }
  if (!step) return null;
  const d = splitDistance(distance);
  const showThen = then && then.maneuver.type !== "arrive" && distance < 600;

  return (
    <div className="overflow-hidden rounded-3xl shadow-[0_20px_60px_rgb(0_0_0/0.5)]" role="status" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${step.maneuver.location.join(",")}`}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
          className="relative flex items-center gap-4 bg-gradient-to-br from-[#2a0b2c] via-[#1a1033] to-[#0d1325] p-4 pr-5 sm:p-5"
        >
          <span className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-neon-pink/40" />
          <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl bg-neon-pink text-white shadow-[0_0_30px_rgb(255_62_165/0.6)]">
            <ManeuverArrow icon={maneuverIcon(step)} className="h-12 w-12" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display leading-none">
              <span className="text-4xl font-bold tabular-nums sm:text-5xl">{d.value}</span>
              <span className="ml-1.5 text-xl font-semibold text-neon-cyan">{d.unit}</span>
            </p>
            <p className="mt-1.5 line-clamp-2 text-lg font-medium leading-snug text-ink/95">{bannerText(step)}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      {showThen && (
        <div className="flex items-center gap-2 bg-[#0d1325]/95 px-5 py-2 text-sm text-muted">
          Danach <ManeuverArrow icon={maneuverIcon(then)} className="h-5 w-5 text-neon-cyan" />
          <span className="truncate">{bannerText(then)}</span>
        </div>
      )}
    </div>
  );
}
