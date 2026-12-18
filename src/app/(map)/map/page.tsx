import type { Metadata } from "next";
import { MapExplorer } from "@/features/map/components/MapExplorer";

export const metadata: Metadata = { title: "Karte" };

export default function MapPage() {
  return <MapExplorer />;
}
