import type { Map as MapboxMap } from "mapbox-gl";

/**
 * "Neon Night" – individueller dunkler Kartenstil.
 * Basis: Mapbox dark-v11; Farben werden zur Laufzeit an das Banana-Farbsystem
 * angepasst und um 3D-Gebäude, Nebel und Sternenhimmel ergänzt.
 * Mit NEXT_PUBLIC_MAPBOX_STYLE_URL kann stattdessen ein Mapbox-Studio-Stil genutzt werden.
 */

export const DEFAULT_STYLE = "mapbox://styles/mapbox/dark-v11";
export const BUILDINGS_LAYER = "banana-3d-buildings";

const C = {
  night: "#080B14",
  land: "#0B1020",
  water: "#0A1B2F",
  park: "#0C1A1F",
  roadMinor: "#1A2238",
  roadMajor: "#26304D",
  motorway: "#4A2F7A",
  label: "#9AA4C7",
  labelMajor: "#D6DBF5",
};

function trySet(map: MapboxMap, id: string, prop: string, value: unknown) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    map.setPaintProperty(id, prop as any, value as any);
  } catch {
    /* Layer/Property existiert im Stil nicht – ignorieren */
  }
}

export function applyNeonTheme(map: MapboxMap, opts: { buildings3d: boolean; customStyle: boolean }) {
  const style = map.getStyle();
  if (!style?.layers) return;

  if (!opts.customStyle) {
    for (const layer of style.layers) {
      const id = layer.id;
      if (layer.type === "background") trySet(map, id, "background-color", C.night);
      else if (layer.type === "fill") {
        if (id.includes("water")) trySet(map, id, "fill-color", C.water);
        else if (id.includes("land") && !id.includes("landuse")) trySet(map, id, "fill-color", C.land);
        else if (id.includes("park") || id.includes("landuse")) trySet(map, id, "fill-color", C.park);
      } else if (layer.type === "line") {
        if (id.includes("water")) trySet(map, id, "line-color", C.water);
        else if (id.includes("motorway") || id.includes("trunk")) trySet(map, id, "line-color", C.motorway);
        else if (id.includes("primary") || id.includes("secondary")) trySet(map, id, "line-color", C.roadMajor);
        else if (id.startsWith("road") || id.startsWith("bridge") || id.startsWith("tunnel"))
          trySet(map, id, "line-color", C.roadMinor);
        else if (id.includes("admin")) trySet(map, id, "line-color", "#3B2A66");
      } else if (layer.type === "symbol") {
        const major = id.includes("settlement-major") || id.includes("country") || id.includes("state");
        trySet(map, id, "text-color", major ? C.labelMajor : C.label);
        trySet(map, id, "text-halo-color", C.night);
        trySet(map, id, "text-halo-width", 1.2);
      }
    }
  }

  // Atmosphäre: violetter Horizont, Sterne
  try {
    map.setFog({
      color: "#0d1022",
      "high-color": "#2b1055",
      "horizon-blend": 0.12,
      "space-color": "#04050b",
      "star-intensity": 0.35,
    });
  } catch {
    /* ältere Stile */
  }

  // 3D-Gebäude
  if (!map.getLayer(BUILDINGS_LAYER) && map.getSource("composite")) {
    const labelLayer = style.layers.find(
      (l) => l.type === "symbol" && (l.layout as Record<string, unknown> | undefined)?.["text-field"],
    )?.id;
    // flache Standard-Gebäude ausblenden
    if (map.getLayer("building")) map.setLayoutProperty("building", "visibility", "none");
    map.addLayer(
      {
        id: BUILDINGS_LAYER,
        source: "composite",
        "source-layer": "building",
        filter: ["==", ["get", "extrude"], "true"],
        type: "fill-extrusion",
        minzoom: 13,
        paint: {
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            ["get", "height"],
            0, "#121a2e",
            25, "#1d2142",
            60, "#2d2160",
            120, "#4b2a7d",
            250, "#7a2f86",
          ],
          "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 13, 0, 14.5, ["get", "height"]],
          "fill-extrusion-base": ["interpolate", ["linear"], ["zoom"], 13, 0, 14.5, ["get", "min_height"]],
          "fill-extrusion-opacity": 0.88,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      labelLayer,
    );
  }
  if (map.getLayer(BUILDINGS_LAYER)) {
    map.setLayoutProperty(BUILDINGS_LAYER, "visibility", opts.buildings3d ? "visible" : "none");
  }
}
