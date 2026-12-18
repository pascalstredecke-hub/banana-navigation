"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Home, Navigation, Pencil, Plus, Star, Trash2 } from "lucide-react";
import type { Place } from "@/types";
import { usePlaces } from "@/features/favorites/store";
import { usePlanTrip } from "@/features/navigation/usePlanTrip";
import { SearchBar } from "@/features/search/components/SearchBar";
import { PlaceIcon } from "@/features/search/components/PlaceIcon";

type Editing = "home" | "work" | "favorite" | null;

export function FavoritesManager() {
  const params = useSearchParams();
  const initial = params.get("set");
  const [editing, setEditing] = useState<Editing>(initial === "home" || initial === "work" ? initial : null);
  const { home, work, favorites, setHome, setWork, toggleFavorite } = usePlaces();
  const plan = usePlanTrip();
  const router = useRouter();

  const go = (p: Place) => {
    plan(p);
    router.push("/");
  };

  const onPick = (p: Place) => {
    if (editing === "home") setHome({ ...p });
    else if (editing === "work") setWork({ ...p });
    else if (editing === "favorite" && !favorites.some((f) => f.id === p.id)) toggleFavorite(p);
    setEditing(null);
  };

  const Fixed = ({ kind, place, icon, label }: { kind: "home" | "work"; place: Place | null; icon: React.ReactNode; label: string }) => (
    <div className="glass flex items-center gap-4 rounded-[var(--radius-card)] p-4">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-neon-pink/15 text-neon-pink">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{label}</p>
        <p className="truncate text-sm text-muted">{place ? `${place.name} · ${place.address}` : "Noch nicht festgelegt"}</p>
      </div>
      {place && (
        <button type="button" onClick={() => go(place)} aria-label={`Zu ${label} navigieren`} className="flex h-11 w-11 items-center justify-center rounded-full bg-neon-pink text-white">
          <Navigation className="h-5 w-5 fill-white" />
        </button>
      )}
      <button type="button" onClick={() => setEditing(kind)} aria-label={`${label} ändern`} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-muted hover:text-ink">
        <Pencil className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {editing && (
        <div className="glass-strong rounded-[var(--radius-card)] p-4">
          <p className="mb-3 text-sm font-semibold text-neon-cyan">
            {editing === "home" ? "Zuhause festlegen" : editing === "work" ? "Arbeit festlegen" : "Favorit hinzufügen"}
          </p>
          <SearchBar onSelect={onPick} autoFocus onBack={() => setEditing(null)} />
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <Fixed kind="home" place={home} icon={<Home className="h-6 w-6" />} label="Zuhause" />
        <Fixed kind="work" place={work} icon={<Briefcase className="h-6 w-6" />} label="Arbeit" />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Gespeicherte Orte</h2>
          <button type="button" onClick={() => setEditing("favorite")} className="flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm font-medium text-neon-cyan hover:bg-white/10">
            <Plus className="h-4 w-4" /> Hinzufügen
          </button>
        </div>
        {favorites.length === 0 ? (
          <div className="glass flex flex-col items-center rounded-[var(--radius-card)] p-10 text-center">
            <Star className="h-10 w-10 text-neon-violet" />
            <p className="mt-3 font-medium">Noch keine Favoriten</p>
            <p className="mt-1 text-sm text-muted">Tippe in der Routenübersicht auf den Stern, um ein Ziel zu speichern.</p>
          </div>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {favorites.map((p) => (
              <li key={p.id} className="glass flex items-center gap-3 rounded-2xl p-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-neon-cyan">
                  <PlaceIcon place={p} />
                </span>
                <button type="button" onClick={() => go(p)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted">{p.address}</span>
                </button>
                <button type="button" onClick={() => toggleFavorite(p)} aria-label={`${p.name} entfernen`} className="p-2 text-muted hover:text-danger">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
