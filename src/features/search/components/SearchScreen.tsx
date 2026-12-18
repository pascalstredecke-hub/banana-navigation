"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { Place } from "@/types";
import { SearchBar } from "./SearchBar";
import { usePlanTrip } from "@/features/navigation/usePlanTrip";

/** Vollbild-Suche (Mobil) bzw. Suchpanel (Desktop). */
export function SearchScreen() {
  const router = useRouter();
  const plan = usePlanTrip();

  const onSelect = (p: Place) => {
    plan(p);
    router.push("/");
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-30 bg-night/85 backdrop-blur-xl lg:bg-transparent lg:backdrop-blur-none"
    >
      <div
        className="glass-strong scrollbar-none h-full overflow-y-auto p-4 lg:absolute lg:bottom-3 lg:left-[100px] lg:top-3 lg:h-auto lg:w-[440px] lg:rounded-[28px] lg:p-5"
        style={{ paddingTop: "calc(var(--safe-top) + 14px)" }}
      >
        <h1 className="mb-4 font-display text-2xl font-semibold">Ziel suchen</h1>
        <SearchBar onSelect={onSelect} autoFocus inline onBack={() => router.back()} />
        <p className="mt-6 text-xs leading-relaxed text-dim">
          Suche nach Adressen mit Hausnummer, Straßen, Städten, Sehenswürdigkeiten, Geschäften und Restaurants in
          Deutschland und Europa. Ergebnisse in deiner Nähe werden bevorzugt.
        </p>
      </div>
    </motion.div>
  );
}
