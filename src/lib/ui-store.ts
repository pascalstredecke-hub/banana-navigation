"use client";
import { create } from "zustand";

interface UiStore {
  consentOpen: boolean;
  setConsentOpen: (open: boolean) => void;
}

export const useUi = create<UiStore>()((set) => ({
  consentOpen: false,
  setConsentOpen: (consentOpen) => set({ consentOpen }),
}));
