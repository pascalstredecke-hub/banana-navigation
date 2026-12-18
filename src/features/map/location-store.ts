"use client";
import { create } from "zustand";
import type { GeoFix } from "@/types";

export type LocationStatus = "idle" | "prompt" | "watching" | "denied" | "unavailable" | "error";

interface LocationStore {
  fix: GeoFix | null;
  status: LocationStatus;
  error: string | null;
  setFix: (fix: GeoFix) => void;
  setStatus: (status: LocationStatus, error?: string | null) => void;
}

export const useLocation = create<LocationStore>()((set) => ({
  fix: null,
  status: "idle",
  error: null,
  setFix: (fix) => set({ fix, status: "watching", error: null }),
  setStatus: (status, error = null) => set({ status, error }),
}));
