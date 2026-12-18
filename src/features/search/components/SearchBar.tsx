"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Loader2, Search, X } from "lucide-react";
import type { Place } from "@/types";
import { useSearch } from "@/features/search/useSearch";
import { usePlaces } from "@/features/favorites/store";
import { cn } from "@/lib/cn";
import { PlaceIcon } from "./PlaceIcon";

interface SearchBarProps {
  onSelect: (place: Place) => void;
  autoFocus?: boolean;
  /** Ergebnisse inline (Suchseite) statt als schwebendes Dropdown. */
  inline?: boolean;
  onBack?: () => void;
  /** Gibt den aktuellen Text und den ersten Treffer nach außen (für "Navigation starten"). */
  onQueryState?: (state: { query: string; first: Place | null; loading: boolean }) => void;
  className?: string;
}

export function SearchBar({ onSelect, autoFocus, inline, onBack, onQueryState, className }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const { results, loading, error } = useSearch(query);
  const recents = usePlaces((s) => s.recents);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const showingRecents = query.trim().length < 2;
  const items = showingRecents ? recents.slice(0, 6) : results;
  const open = inline || (focused && (items.length > 0 || !!error || loading));

  useEffect(() => setActive(-1), [query]);
  useEffect(() => {
    onQueryState?.({ query, first: results[0] ?? null, loading });
  }, [query, results, loading, onQueryState]);

  const choose = (p: Place) => {
    setQuery("");
    setFocused(false);
    inputRef.current?.blur();
    onSelect(p);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter") {
      const p = items[active >= 0 ? active : 0];
      if (p && !showingRecents) choose(p);
      else if (p && active >= 0) choose(p);
    } else if (e.key === "Escape") {
      setQuery("");
      inputRef.current?.blur();
    }
  };

  return (
    <div className={cn("relative", className)}>
      <div
        className={cn(
          "glass flex h-14 items-center gap-2 rounded-2xl px-4 transition",
          focused && "shadow-[var(--shadow-neon-pink)]",
        )}
      >
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Zurück" className="-ml-1 p-1 text-muted hover:text-ink">
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <Search className="h-5 w-5 shrink-0 text-neon-pink" aria-hidden="true" />
        )}
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 200))}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onKeyDown={onKey}
          autoFocus={autoFocus}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Wohin möchtest du fahren?"
          aria-label="Ziel suchen"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          className="h-full min-w-0 flex-1 bg-transparent text-[17px] text-ink placeholder:text-muted/80 focus:outline-none"
        />
        {loading && <Loader2 className="h-4 w-4 animate-spin text-neon-cyan" aria-label="Suche läuft" />}
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Eingabe löschen" className="p-1 text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className={cn(
              "overflow-hidden",
              inline ? "mt-4 space-y-1" : "glass-strong absolute inset-x-0 top-16 z-40 max-h-[60vh] overflow-y-auto rounded-2xl p-1.5",
            )}
          >
            {showingRecents && items.length > 0 && (
              <li className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-widest text-dim">Letzte Ziele</li>
            )}
            {error && <li className="px-3 py-3 text-sm text-danger">{error}</li>}
            {!error && !loading && !showingRecents && results.length === 0 && (
              <li className="px-3 py-3 text-sm text-muted">Keine Treffer für „{query.trim()}“.</li>
            )}
            {items.map((p, i) => (
              <li key={`${p.id}-${i}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(p)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition",
                    i === active ? "bg-white/10" : "hover:bg-white/5",
                  )}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-neon-cyan">
                    <PlaceIcon place={p} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{p.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {p.category ? `${p.category} · ` : ""}
                      {p.address}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
