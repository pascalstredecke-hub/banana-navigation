"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { MapControls } from "./MapControls";
import { TabBar } from "@/components/layout/TabBar";
import { useLocation } from "@/features/map/location-store";
import { useMapStore } from "@/features/map/map-store";

/** Reine Kartenansicht zum Erkunden: Vollbild, Steuerung, Schnellsuche. */
export function MapExplorer() {
  const fix = useLocation((s) => s.fix);
  const pitched = useMapStore((s) => s.pitched);
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="pointer-events-auto absolute left-3 right-3 lg:left-[104px] lg:right-auto lg:w-[360px]" style={{ top: "calc(var(--safe-top) + 10px)" }}>
        <Link href="/search" className="glass flex h-12 items-center gap-3 rounded-2xl px-4 text-sm text-muted">
          <Search className="h-4 w-4 text-neon-pink" /> Ort suchen
        </Link>
      </div>
      <MapControls className="pointer-events-auto absolute right-3 top-1/2 -translate-y-1/2 lg:right-5" />
      <div className="pointer-events-auto absolute bottom-0 left-0 right-0 px-3 lg:hidden" style={{ paddingBottom: "calc(var(--safe-bottom) + 10px)" }}>
        {fix && (
          <p className="glass mb-2 inline-block rounded-full px-3 py-1.5 font-mono text-[11px] text-muted">
            {fix.coordinates[1].toFixed(5)}, {fix.coordinates[0].toFixed(5)} · ±{Math.round(fix.accuracy)} m · {pitched ? "3D" : "2D"}
          </p>
        )}
        <TabBar />
      </div>
    </div>
  );
}
