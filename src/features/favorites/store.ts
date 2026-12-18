"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Place } from "@/types";

/**
 * Orte des Benutzers. Aktuell lokal im Browser gespeichert (localStorage).
 * Für spätere Benutzerkonten kann `persist` durch einen Supabase-Storage-Adapter
 * ersetzt werden, ohne dass sich die UI ändert.
 */
interface PlacesStore {
  home: Place | null;
  work: Place | null;
  favorites: Place[];
  recents: Place[];
  setHome: (p: Place | null) => void;
  setWork: (p: Place | null) => void;
  toggleFavorite: (p: Place) => void;
  isFavorite: (id: string) => boolean;
  addRecent: (p: Place) => void;
  removeRecent: (id: string) => void;
  clearRecents: () => void;
}

export const usePlaces = create<PlacesStore>()(
  persist(
    (set, get) => ({
      home: null,
      work: null,
      favorites: [],
      recents: [],
      setHome: (home) => set({ home }),
      setWork: (work) => set({ work }),
      toggleFavorite: (p) =>
        set((s) => ({
          favorites: s.favorites.some((f) => f.id === p.id)
            ? s.favorites.filter((f) => f.id !== p.id)
            : [p, ...s.favorites].slice(0, 50),
        })),
      isFavorite: (id) => get().favorites.some((f) => f.id === id),
      addRecent: (p) => set((s) => ({ recents: [p, ...s.recents.filter((r) => r.id !== p.id)].slice(0, 12) })),
      removeRecent: (id) => set((s) => ({ recents: s.recents.filter((r) => r.id !== id) })),
      clearRecents: () => set({ recents: [] }),
    }),
    { name: "banana.places", version: 1, skipHydration: true },
  ),
);
