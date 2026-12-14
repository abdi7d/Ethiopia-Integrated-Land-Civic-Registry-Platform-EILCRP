import type maplibregl from "maplibre-gl";

/**
 * High-Resolution Esri World Imagery (Satellite)
 * Reliable, fast, and covers Ethiopia with high clarity.
 */
export const ESRI_SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    esri: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "© Esri World Imagery",
    },
  },
  layers: [{ id: "satellite-layer", type: "raster", source: "esri" }],
};

/**
 * Clean, high-contrast Street Map (Esri World Street Map)
 * Zero API key required, crisp and reliable worldwide and across Ethiopia.
 */
export const ESRI_STREETS_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    esri_streets: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "© Esri — World Street Map",
    },
  },
  layers: [{ id: "streets-layer", type: "raster", source: "esri_streets" }],
};

/**
 * Standard OpenStreetMap Tiles
 */
export const OSM_STANDARD_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm-layer", type: "raster", source: "osm" }],
};

// Backwards compatibility alias
export const CARTO_VOYAGER_STYLE = ESRI_STREETS_STYLE;

export type BasemapProviderId = "satellite" | "streets" | "osm" | "gebeta";

export interface BasemapOption {
  id: BasemapProviderId;
  name: string;
  icon: string;
  description: string;
  getStyle: (gebetaApiKey?: string) => maplibregl.StyleSpecification | string;
}

export const BASEMAP_PROVIDERS: BasemapOption[] = [
  {
    id: "satellite",
    name: "Esri Satellite",
    icon: "🛰️",
    description: "High-resolution satellite imagery",
    getStyle: () => ESRI_SATELLITE_STYLE,
  },
  {
    id: "streets",
    name: "Streets",
    icon: "🗺️",
    description: "Clean high-contrast road network",
    getStyle: () => ESRI_STREETS_STYLE,
  },
  {
    id: "osm",
    name: "OpenStreetMap",
    icon: "🌐",
    description: "Standard community basemap",
    getStyle: () => OSM_STANDARD_STYLE,
  },
  {
    id: "gebeta",
    name: "Gebeta Maps",
    icon: "🇪🇹",
    description: "Ethiopia-localized map tiles & geocoding",
    getStyle: (key?: string) => {
      if (key) {
        return `https://tiles.gebeta.app/styles/default/style.json?apiKey=${key}`;
      }
      return ESRI_STREETS_STYLE;
    },
  },
];

