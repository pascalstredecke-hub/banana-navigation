"use client";
import { Box, Compass, LocateFixed, Minus, Plus, Square } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { useMapStore } from "@/features/map/map-store";
import { useLocation } from "@/features/map/location-store";
import { useNavigation } from "@/features/navigation/store";
import { useSettings } from "@/features/settings/store";
import { cn } from "@/lib/cn";

/** Zoom, Neigung (2D/3D), Kompass und Zentrieren. */
export function MapControls({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const map = useMapStore((s) => s.map);
  const pitched = useMapStore((s) => s.pitched);
  const bearing = useMapStore((s) => s.bearing);
  const cameraMode = useMapStore((s) => s.cameraMode);
  const fix = useLocation((s) => s.fix);
  const phase = useNavigation((s) => s.phase);
  const consent = useSettings((s) => s.locationConsent);

  const recenter = () => {
    if (!map) return;
    if (consent !== true) {
      useSettings.getState().set("locationConsent", true);
      return;
    }
    if (phase === "navigating") {
      useMapStore.getState().setCameraMode("follow");
      return;
    }
    if (fix) map.flyTo({ center: fix.coordinates, zoom: Math.max(map.getZoom(), 15.5), duration: 1200, essential: true });
  };

  const togglePitch = () => {
    if (!map) return;
    const next = !pitched;
    useMapStore.getState().setPitched(next);
    map.easeTo({ pitch: next ? 60 : 0, duration: 700 });
  };

  return (
    <div className={cn("flex flex-col gap-2.5", className)} style={style}>
      <IconButton label="Hineinzoomen" onClick={() => map?.zoomIn({ duration: 300 })}>
        <Plus className="h-5 w-5" />
      </IconButton>
      <IconButton label="Herauszoomen" onClick={() => map?.zoomOut({ duration: 300 })}>
        <Minus className="h-5 w-5" />
      </IconButton>
      <IconButton label={pitched ? "2D-Ansicht" : "3D-Ansicht"} onClick={togglePitch} active={pitched}>
        {pitched ? <Box className="h-5 w-5" /> : <Square className="h-5 w-5" />}
      </IconButton>
      <IconButton label="Nach Norden ausrichten" onClick={() => map?.easeTo({ bearing: 0, duration: 600 })}>
        <Compass className="h-5 w-5 transition-transform" style={{ transform: `rotate(${-bearing - 45}deg)` }} />
      </IconButton>
      <IconButton
        label="Auf meinen Standort zentrieren"
        onClick={recenter}
        active={cameraMode === "follow"}
      >
        <LocateFixed className="h-5 w-5" />
      </IconButton>
    </div>
  );
}
