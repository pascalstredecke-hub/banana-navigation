"use client";

import Link from "next/link";
import { Briefcase, Clock, Home, LocateFixed, Settings, Star } from "lucide-react";
import type { ReactNode } from "react";
import type { Place } from "@/types";
import { usePlaces } from "@/features/favorites/store";
import { useLocation } from "@/features/map/location-store";
import { useMapStore } from "@/features/map/map-store";
import { useSettings } from "@/features/settings/store";
import { useUi } from "@/lib/ui-store";
import { usePlanTrip } from "@/features/navigation/usePlanTrip";
import { PlaceIcon } from "@/features/search/components/PlaceIcon";
import { cn } from "@/lib/cn";

function Tile({
  icon,
  label,
  sub,
  onClick,
  href,
  accent = "cyan",
}: {
  icon: ReactNode;
  label: string;
  sub?: string;
  onClick?: () => void;
  href?: string;
  accent?: "cyan" | "pink" | "violet";
}) {
  const cls = cn(
    "group flex min-h-[76px] flex-col justify-between rounded-2xl border border-line bg-white/[0.035] p-3 text-left transition",
    "hover:bg-white/[0.07] active:scale-[0.97]",
  );
  const color = accent === "pink" ? "text-neon-pink" : accent === "violet" ? "text-neon-violet" : "text-neon-cyan";
  const inner = (
    <>
      <span className={cn("transition group-hover:drop-shadow-[0_0_8px_currentColor]", color)}>{icon}</span>
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/** Schnellzugriffe: Standort, Zuhause, Arbeit, Favoriten, Einstellungen + letzte Ziele. */
export function FavoritePlaces() {
  const { home, work, favorites, recents } = usePlaces();
  const plan = usePlanTrip();
  const fix = useLocation((s) => s.fix);
  const locStatus = useLocation((s) => s.status);

  const goTo = (p: Place | null, fallbackHref: string) => (p ? () => plan(p) : undefined) ?? fallbackHref;

  const locate = () => {
    if (useSettings.getState().locationConsent !== true) {
      useUi.getState().setConsentOpen(true);
      return;
    }
    const map = useMapStore.getState().map;
    if (fix && map) map.flyTo({ center: fix.coordinates, zoom: 16, pitch: 60, duration: 1400, essential: true });
  };

  const homeAction = goTo(home, "/favorites?set=home");
  const workAction = goTo(work, "/favorites?set=work");

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-2.5">
        <Tile
          icon={<LocateFixed className="h-5 w-5" />}
          label="Standort"
          sub={fix ? `± ${Math.round(fix.accuracy)} m` : locStatus === "denied" ? "Verweigert" : "Freigeben"}
          onClick={locate}
        />
        <Tile
          icon={<Home className="h-5 w-5" />}
          label="Zuhause"
          sub={home ? home.name : "Festlegen"}
          accent="pink"
          {...(typeof homeAction === "string" ? { href: homeAction } : { onClick: homeAction })}
        />
        <Tile
          icon={<Briefcase className="h-5 w-5" />}
          label="Arbeit"
          sub={work ? work.name : "Festlegen"}
          accent="violet"
          {...(typeof workAction === "string" ? { href: workAction } : { onClick: workAction })}
        />
        <Tile icon={<Star className="h-5 w-5" />} label="Favoriten" sub={`${favorites.length} Orte`} href="/favorites" accent="pink" />
        <Tile icon={<Clock className="h-5 w-5" />} label="Letzte" sub={`${recents.length} Ziele`} href="/search" accent="violet" />
        <Tile icon={<Settings className="h-5 w-5" />} label="Einstellungen" href="/settings" />
      </div>

      {recents.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-dim">Letzte Ziele</h3>
          <ul className="flex flex-col gap-1">
            {recents.slice(0, 4).map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => plan(p)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-white/5"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-muted">
                    <PlaceIcon place={p} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted">{p.address}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
