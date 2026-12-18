"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Navigation, Search } from "lucide-react";
import type { Place } from "@/types";
import { Logo } from "@/components/ui/Logo";
import { TabBar } from "@/components/layout/TabBar";
import { BottomSheet } from "@/components/layout/BottomSheet";
import { SearchBar } from "@/features/search/components/SearchBar";
import { FavoritePlaces } from "@/features/favorites/components/FavoritePlaces";
import { RoutePanel } from "@/features/navigation/components/RoutePanel";
import { MapControls } from "@/features/map/components/MapControls";
import { useNavigation } from "@/features/navigation/store";
import { usePlanTrip } from "@/features/navigation/usePlanTrip";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import { useLocation } from "@/features/map/location-store";

/** Startbildschirm über der 3D-Karte (Desktop: Seitenpanel, Mobil: Suchleiste + unteres Panel). */
export function HomeOverlay() {
  const desktop = useIsDesktop();
  const phase = useNavigation((s) => s.phase);
  const plan = usePlanTrip();
  const router = useRouter();
  const [firstHit, setFirstHit] = useState<Place | null>(null);
  const [hasQuery, setHasQuery] = useState(false);

  const onQueryState = useCallback((s: { query: string; first: Place | null }) => {
    setFirstHit(s.first);
    setHasQuery(s.query.trim().length >= 2);
  }, []);

  const startButton = (
    <button
      type="button"
      onClick={() => {
        if (firstHit) plan(firstHit);
        else router.push("/search");
      }}
      className="btn-neon flex h-14 w-full items-center justify-center gap-3 rounded-2xl font-display text-base font-bold tracking-wide text-white transition active:scale-[0.98]"
    >
      <Navigation className="h-5 w-5 fill-white" />
      {hasQuery && firstHit ? `Navigation starten · ${firstHit.name}` : "Navigation starten"}
    </button>
  );

  const planning = phase === "planning";

  if (desktop) {
    return (
      <>
        <motion.aside
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-strong scrollbar-none absolute bottom-3 left-[100px] top-3 z-20 flex w-[420px] flex-col gap-5 overflow-y-auto rounded-[28px] p-5"
        >
          <Logo />
          {planning ? (
            <RoutePanel />
          ) : (
            <>
              <div>
                <h1 className="font-display text-3xl font-bold leading-tight">
                  Wohin geht’s <span className="neon-text">heute?</span>
                </h1>
                <LocationLine />
              </div>
              <SearchBar onSelect={plan} onQueryState={onQueryState} />
              {startButton}
              <FavoritePlaces />
            </>
          )}
        </motion.aside>
        <MapControls className="absolute bottom-8 right-5 z-20" />
      </>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col">
      {/* kompakte Suchleiste oben */}
      <div className="pointer-events-auto px-3" style={{ paddingTop: "calc(var(--safe-top) + 10px)" }}>
        {!planning && (
          <Link href="/search" className="glass flex h-14 items-center gap-3 rounded-2xl px-4 text-muted" aria-label="Ziel suchen">
            <Search className="h-5 w-5 text-neon-pink" />
            <span className="flex-1 text-[17px]">Wohin möchtest du fahren?</span>
          </Link>
        )}
      </div>

      <MapControls
        className="pointer-events-auto absolute right-3 transition-[bottom] duration-300 [&>button:nth-child(-n+2)]:hidden"
        style={{ bottom: "calc(var(--map-bottom-inset, 0px) + 14px)" }}
      />

      <div className="flex-1" />

      <BottomSheet footer={planning ? undefined : <TabBar className="-mx-1" />}>
        {planning ? (
          <div className="pb-2">
            <RoutePanel />
          </div>
        ) : (
          <div className="flex flex-col gap-4 pb-1">
            <div className="flex items-center justify-between">
              <Logo />
            </div>
            {startButton}
            <FavoritePlaces />
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

function LocationLine() {
  const fix = useLocation((s) => s.fix);
  const status = useLocation((s) => s.status);
  return (
    <p className="mt-1 text-sm text-muted">
      {fix
        ? `Dein Standort · ${fix.coordinates[1].toFixed(4)}, ${fix.coordinates[0].toFixed(4)}`
        : status === "denied"
          ? "Standort verweigert – in den Browser-Einstellungen freigeben."
          : status === "prompt"
            ? "Standort wird ermittelt …"
            : "Standort noch nicht freigegeben."}
    </p>
  );
}
