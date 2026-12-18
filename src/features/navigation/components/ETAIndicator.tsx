"use client";
import { formatDistance, formatDuration, formatEta } from "@/lib/format";

/** Ankunftszeit, Restfahrzeit und Restkilometer. */
export function ETAIndicator({ remainingDistance, remainingDuration }: { remainingDistance: number; remainingDuration: number }) {
  return (
    <div className="flex items-center justify-between gap-4" aria-live="off">
      <div>
        <p className="font-display text-3xl font-bold tabular-nums text-neon-cyan">{formatEta(remainingDuration)}</p>
        <p className="text-xs uppercase tracking-widest text-dim">Ankunft</p>
      </div>
      <div className="text-center">
        <p className="font-display text-2xl font-semibold tabular-nums">{formatDuration(remainingDuration)}</p>
        <p className="text-xs uppercase tracking-widest text-dim">Restzeit</p>
      </div>
      <div className="text-right">
        <p className="font-display text-2xl font-semibold tabular-nums">{formatDistance(remainingDistance)}</p>
        <p className="text-xs uppercase tracking-widest text-dim">Strecke</p>
      </div>
    </div>
  );
}
