"use client";
import { create } from "zustand";
import type { Map as MapboxMap } from "mapbox-gl";

/**
 * follow   – Kamera folgt der Position (Navigation)
 * overview – Kamera zeigt die ganze Route
 * free     – Benutzer bewegt die Karte selbst
 */
export type CameraMode = "follow" | "overview" | "free";

interface MapStore {
  map: MapboxMap | null;
  ready: boolean;
  cameraMode: CameraMode;
  pitched: boolean;
  bearing: number;
  setMap: (map: MapboxMap | null) => void;
  setReady: (ready: boolean) => void;
  setCameraMode: (mode: CameraMode) => void;
  setPitched: (p: boolean) => void;
  setBearing: (b: number) => void;
}

export const useMapStore = create<MapStore>()((set) => ({
  map: null,
  ready: false,
  cameraMode: "free",
  pitched: true,
  bearing: 0,
  setMap: (map) => set({ map }),
  setReady: (ready) => set({ ready }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setPitched: (pitched) => set({ pitched }),
  setBearing: (bearing) => set({ bearing }),
}));
