"use client";
import { useEffect, useState } from "react";
import type { Place } from "@/types";
import { searchPlaces } from "@/services/api";
import { useLocation } from "@/features/map/location-store";

/** Entprellte Live-Suche über /api/geocode. */
export function useSearch(query: string, delay = 250) {
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const prox = useLocation.getState().fix?.coordinates ?? null;
        const places = await searchPlaces(q, prox, ctrl.signal);
        setResults(places);
        setError(null);
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "Suche fehlgeschlagen");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, delay);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, delay]);

  return { results, loading, error };
}
