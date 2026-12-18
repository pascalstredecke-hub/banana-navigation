"use client";
import { cn } from "@/lib/cn";

/**
 * Aktuelle Geschwindigkeit + Tempolimit.
 * Das Tempolimit stammt aus den Mapbox-maxspeed-Annotationen und wird nur angezeigt,
 * wenn für den aktuellen Abschnitt ein konkreter Wert vorliegt.
 */
export function SpeedIndicator({ kmh, limit }: { kmh: number | null; limit: number | null }) {
  const hasLimit = limit != null && Number.isFinite(limit);
  const over = hasLimit && kmh != null && kmh > limit! + 3;
  return (
    <div className="flex items-end gap-2">
      <div
        className={cn(
          "glass-strong flex h-[84px] w-[84px] flex-col items-center justify-center rounded-full transition",
          over && "shadow-[0_0_0_2px_#FF4D6D,0_0_30px_rgb(255_77_109/0.6)]",
        )}
        aria-label={kmh != null ? `Geschwindigkeit ${Math.round(kmh)} km/h` : "Geschwindigkeit unbekannt"}
      >
        <span className={cn("font-display text-3xl font-bold tabular-nums leading-none", over ? "text-danger" : "text-ink")}>
          {kmh != null ? Math.round(kmh) : "–"}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-muted">km/h</span>
      </div>
      {hasLimit && (
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full border-[5px] border-[#E3263C] bg-white"
          aria-label={`Tempolimit ${limit} km/h`}
        >
          <span className="font-display text-xl font-bold tabular-nums text-[#111]">{limit}</span>
        </div>
      )}
    </div>
  );
}
