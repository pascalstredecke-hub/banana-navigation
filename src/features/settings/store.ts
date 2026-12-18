"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RoutingProfile } from "@/types";

export interface Settings {
  voiceEnabled: boolean;
  voiceVolume: number; // 0–1
  voiceRate: number; // 0.8–1.3
  voicePitch: number; // 0.8–1.3 (etwas höher klingt freundlicher)
  voiceURI: string | null;
  profile: RoutingProfile;
  avoidTolls: boolean;
  avoidMotorways: boolean;
  avoidFerries: boolean;
  buildings3d: boolean;
  keepScreenOn: boolean;
  /** Einwilligung zur Standortnutzung (DSGVO). null = noch nicht gefragt. */
  locationConsent: boolean | null;
}

interface SettingsStore extends Settings {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reset: () => void;
}

export const defaultSettings: Settings = {
  voiceEnabled: true,
  voiceVolume: 1,
  voiceRate: 0.95,
  voicePitch: 1.08,
  voiceURI: null,
  profile: "driving-traffic",
  avoidTolls: false,
  avoidMotorways: false,
  avoidFerries: false,
  buildings3d: true,
  keepScreenOn: true,
  locationConsent: null,
};

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      set: (key, value) => set({ [key]: value } as Partial<Settings>),
      reset: () => set({ ...defaultSettings }),
    }),
    { name: "banana.settings", version: 1, skipHydration: true },
  ),
);
