/**
 * SpatialMapEngine.tsx
 *
 * The Single, Shared MapLibre GIS Map Engine across the entire application.
 * Master Map 360, Jurisdiction Create/Edit/Detail, Road Create/Edit/Detail/Manage,
 * Block pages, and Property pages ALL render through this unified engine.
 *
 * Core Capabilities:
 *   1. Unified provider registry (Satellite, Streets, OSM, Gebeta when configured)
 *   2. Context-aware initial basemaps + global/contextual user preference persistence
 *   3. 100% state preservation during basemap style reloads (camera, draft geometry, layers, markers)
 *   4. Multi-mode Geoman-inspired drawing suite (Polygon, Freehand, Rectangle, Circle, Polyline, Point)
 *   5. Real-time topology validations, sibling overlap protection, edge snapping & neighbor tracing
 *   6. Canonical database layer overlays (Jurisdictions, Roads, Blocks, Parcels)
 *   7. Dynamic Feature/Boundary auto-fitting & interactive point/device marker placement
 */
import * as React from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  BASEMAP_PROVIDERS,
  type BasemapProviderId,
} from "@/lib/mapProviders";
import {
  validateBoundaryTopology,
  snapCoordinate,
  type Coordinate,
  type TopologyValidationResult,
} from "./GisTopologyEngine";
import GisDrawingToolbar, { type DrawingToolMode } from "./GisDrawingToolbar";
import GisLiveMetricsHud from "./GisLiveMetricsHud";
import { searchEthiopianPlaces, type GeocodeLocation } from "@/lib/gebetaService";
import { buildRoadPathFromRecord } from "@/lib/roadGeometry";
import {
  normalizeToFeatureGeoJson,
  parseBoundaryGeoJson,
  normalizeCoordinatesLngLat,
} from "@/lib/jurisdictionBoundary";
import { Search, Navigation, MousePointer2, Box } from "lucide-react";
import { MapFullscreenButton, useMapFullscreen } from "@/components/ui/MapFullscreenButton";

export type GisMapContext =
  | "master-map"
  | "jurisdiction-create"
  | "jurisdiction-edit"
  | "jurisdiction-detail"
  | "road-create"
  | "road-edit"
  | "road-detail"
  | "block-create"
  | "block-edit"
  | "block-detail"
  | "property-create"
  | "property-edit"
  | "property-detail"
  | "location-picker";

export interface SpatialMapEngineMarker {
  id: string | number;
  position: [number, number]; // [lng, lat]
  label?: string;
  color?: string;
  size?: number;
  draggable?: boolean;
  onDragEnd?: (coords: { lat: number; lng: number }) => void;
  onClick?: () => void;
}

export interface SpatialMapEngineProps {
  context?: GisMapContext;
  initialCenter?: [number, number]; // [lng, lat]
  initialZoom?: number;
  mode?: "view" | "draw-polygon" | "draw-line" | "draw-point";
  valueGeoJson?: any;
  onChangeGeoJson?: (geojson: any) => void;
  parentBoundaryGeoJson?: any;
  siblingBoundaries?: Array<{ id: number; name: string; type?: string; color?: string; geojson: any }>;
  showCanonicalLayers?: boolean;
  canonicalJurisdictions?: any[];
  canonicalRoads?: any[];
  canonicalBlocks?: any[];
  canonicalProperties?: any[];
  onSelectFeature?: (feature: any) => void;
  showSearchBar?: boolean;
  className?: string;
  height?: string;
  // Route & Device Marker Support
  routePoints?: [number, number][];
  routeColor?: string;
  routeWidth?: number;
  markers?: SpatialMapEngineMarker[];
  onMapClick?: (coords: { lat: number; lng: number }) => void;
  onMouseMove?: (coords: { lat: number; lng: number }) => void;
  instruction?: string;
  autoFit?: boolean;
}

/** Extract 2D bounding box [minLng, minLat, maxLng, maxLat] from any GeoJSON or Coordinate Array */
export function getGeoJsonBounds(geojson: any): [number, number, number, number] | null {
  if (!geojson) return null;
  let minLng = Infinity,
    minLat = Infinity,
    maxLng = -Infinity,
    maxLat = -Infinity;

  const walk = (c: any) => {
    if (!Array.isArray(c) || c.length === 0) return;
    if (typeof c[0] === "number" && typeof c[1] === "number") {
      const lng = c[0];
      const lat = c[1];
      if (!Number.isNaN(lng) && !Number.isNaN(lat)) {
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
      }
      return;
    }
    c.forEach(walk);
  };

  if (geojson.type === "FeatureCollection") {
    (geojson.features || []).forEach((f: any) => f.geometry && walk(f.geometry.coordinates));
  } else if (geojson.type === "Feature") {
    if (geojson.geometry) walk(geojson.geometry.coordinates);
  } else if (geojson.coordinates) {
    walk(geojson.coordinates);
  } else if (Array.isArray(geojson)) {
    walk(geojson);
  }

  if (minLng === Infinity || minLat === Infinity) return null;
  return [minLng, minLat, maxLng, maxLat];
}

/** Extract coordinates from GeoJSON polygon/feature into Coordinate array */
function extractCoordsFromGeoJson(rawGeoJson: any): Coordinate[] {
  const geojson = parseBoundaryGeoJson(rawGeoJson) as any;
  if (!geojson) return [];

  if (geojson.type === "FeatureCollection") {
    const feat = (geojson.features || []).find((f: any) => f?.geometry?.coordinates);
    if (feat) return extractCoordsFromGeoJson(feat);
    return [];
  }
  if (geojson.type === "Feature") {
    return extractCoordsFromGeoJson(geojson.geometry);
  }
  if (geojson.type === "Polygon" && Array.isArray(geojson.coordinates?.[0])) {
    const rawRing = geojson.coordinates[0];
    return normalizeCoordinatesLngLat(rawRing) as Coordinate[];
  }
  if (geojson.type === "MultiPolygon" && Array.isArray(geojson.coordinates?.[0]?.[0])) {
    const rawRing = geojson.coordinates[0][0];
    return normalizeCoordinatesLngLat(rawRing) as Coordinate[];
  }
  if (geojson.type === "LineString" && Array.isArray(geojson.coordinates)) {
    return normalizeCoordinatesLngLat(geojson.coordinates) as Coordinate[];
  }
  if (geojson.type === "Point" && Array.isArray(geojson.coordinates)) {
    return [normalizeCoordinatesLngLat(geojson.coordinates) as Coordinate];
  }
  return [];
}

export default function SpatialMapEngine({
  context = "master-map",
  initialCenter = [38.7578, 8.9806], // Addis Ababa / Ethiopia
  initialZoom = 12,
  mode = "view",
  valueGeoJson,
  onChangeGeoJson,
  parentBoundaryGeoJson,
  siblingBoundaries = [],
  showCanonicalLayers = false,
  canonicalJurisdictions = [],
  canonicalRoads = [],
  canonicalBlocks = [],
  canonicalProperties = [],
  onSelectFeature,
  showSearchBar = true,
  className = "",
  height = "h-[500px]",
  routePoints = [],
  routeColor = "#ea580c",
  routeWidth = 4,
  markers = [],
  onMapClick,
  onMouseMove,
  instruction,
  autoFit = true,
}: SpatialMapEngineProps) {
  const { isFullscreen, toggleFullscreen } = useMapFullscreen();
  const mapContainerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const markersRef = React.useRef<maplibregl.Marker[]>([]);

  // ── Context-Aware Basemap Default & Persistence ─────────────────────────────
  const determineInitialBasemap = (): BasemapProviderId => {
    const saved = localStorage.getItem("preferred_gis_basemap") as BasemapProviderId;
    if (saved && BASEMAP_PROVIDERS.some((p) => p.id === saved)) {
      return saved;
    }
    if (context.startsWith("road")) return "streets";
    return "satellite";
  };

  const [activeBasemapId, setActiveBasemapId] = React.useState<BasemapProviderId>(determineInitialBasemap);
  const [is3DMode, setIs3DMode] = React.useState(false);
  const is3DModeRef = React.useRef(is3DMode);
  is3DModeRef.current = is3DMode;

  // ── Drawing & Geometry State ────────────────────────────────────────────────
  const [activeDrawingTool, setActiveDrawingTool] = React.useState<DrawingToolMode>(
    mode === "draw-line" ? "polyline" : mode === "draw-point" ? "point" : "polygon"
  );
  const [snappingEnabled, setSnappingEnabled] = React.useState(true);
  const [draftCoords, setDraftCoords] = React.useState<Coordinate[]>(() => {
    if (mode !== "view" && valueGeoJson) {
      return extractCoordsFromGeoJson(valueGeoJson);
    }
    return [];
  });
  const [history, setHistory] = React.useState<Coordinate[][]>([]);
  const [historyIndex, setHistoryIndex] = React.useState(-1);
  const [cursorCoord, setCursorCoord] = React.useState<Coordinate | null>(null);
  const [isDrawingFreehand, setIsDrawingFreehand] = React.useState(false);
  const [rectStartCoord, setRectStartCoord] = React.useState<Coordinate | null>(null);

  // Live Metrics
  const [topologyMetrics, setTopologyMetrics] = React.useState<TopologyValidationResult>(() =>
    validateBoundaryTopology(draftCoords, parentBoundaryGeoJson, siblingBoundaries)
  );

  // Search & Geocoding
  const [searchQuery, setSearchQuery] = React.useState("");
  const [geocodingResults, setGeocodingResults] = React.useState<GeocodeLocation[]>([]);

  // Keep mutable refs for event handlers and style reloading to avoid stale closures
  const draftCoordsRef = React.useRef(draftCoords);
  draftCoordsRef.current = draftCoords;

  const activeDrawingToolRef = React.useRef(activeDrawingTool);
  activeDrawingToolRef.current = activeDrawingTool;

  const snappingEnabledRef = React.useRef(snappingEnabled);
  snappingEnabledRef.current = snappingEnabled;

  const modeRef = React.useRef(mode);
  modeRef.current = mode;

  const onMapClickRef = React.useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  const onMouseMoveRef = React.useRef(onMouseMove);
  onMouseMoveRef.current = onMouseMove;

  // ── Stable GeoJSON Fingerprint & Memoized Value GeoJSON ──
  const valueGeoJsonFingerprint = React.useMemo(() => {
    if (!valueGeoJson) return "";
    try {
      return typeof valueGeoJson === "string" ? valueGeoJson : JSON.stringify(valueGeoJson);
    } catch {
      return "";
    }
  }, [valueGeoJson]);

  const normalizedValueGeoJson = React.useMemo(() => {
    if (!valueGeoJsonFingerprint) return null;
    try {
      const parsed = typeof valueGeoJson === "string" ? JSON.parse(valueGeoJson) : valueGeoJson;
      return normalizeToFeatureGeoJson(parsed);
    } catch {
      return null;
    }
  }, [valueGeoJsonFingerprint]);

  const lastFittedGeoKeyRef = React.useRef<string>("");

  // Sync draftCoords when external valueGeoJson changes in drawing/sketching mode
  React.useEffect(() => {
    if (valueGeoJson && draftCoords.length === 0) {
      const extracted = extractCoordsFromGeoJson(valueGeoJson);
      if (extracted.length > 0) {
        setDraftCoords(extracted);
        draftCoordsRef.current = extracted;
        updateMapDraftDisplay(extracted);
      }
    }
  }, [valueGeoJsonFingerprint]);

  const normalizedValueGeoJsonRef = React.useRef(normalizedValueGeoJson);
  normalizedValueGeoJsonRef.current = normalizedValueGeoJson;

  const parentBoundaryGeoJsonRef = React.useRef(parentBoundaryGeoJson);
  parentBoundaryGeoJsonRef.current = parentBoundaryGeoJson;

  const siblingBoundariesRef = React.useRef(siblingBoundaries);
  siblingBoundariesRef.current = siblingBoundaries;

  const routePointsRef = React.useRef(routePoints);
  routePointsRef.current = routePoints;

  const canonicalRoadsRef = React.useRef(canonicalRoads);
  canonicalRoadsRef.current = canonicalRoads;

  const canonicalJurisdictionsRef = React.useRef(canonicalJurisdictions);
  canonicalJurisdictionsRef.current = canonicalJurisdictions;

  const showCanonicalLayersRef = React.useRef(showCanonicalLayers);
  showCanonicalLayersRef.current = showCanonicalLayers;

  // ── Rehydrate All Sources & Layers (Called on initial load & style switches) ─
  const rehydrateSourcesAndLayers = (map: maplibregl.Map) => {
    if (!map || !map.getStyle()) return;

    const curValueGeoJson = normalizedValueGeoJsonRef.current;
    const curParentBoundary = parentBoundaryGeoJsonRef.current;
    const curSiblings = siblingBoundariesRef.current;
    const curRoutePoints = routePointsRef.current;

    // 1. Parent Boundary Overlay
    if (curParentBoundary) {
      if (!map.getSource("parent-boundary-source")) {
        map.addSource("parent-boundary-source", {
          type: "geojson",
          data: curParentBoundary as any,
        });
        if (!map.getLayer("parent-boundary-fill")) {
          map.addLayer({
            id: "parent-boundary-fill",
            type: "fill",
            source: "parent-boundary-source",
            paint: { "fill-color": "#0284c7", "fill-opacity": 0.12 },
          });
        }
        if (!map.getLayer("parent-boundary-line")) {
          map.addLayer({
            id: "parent-boundary-line",
            type: "line",
            source: "parent-boundary-source",
            paint: { "line-color": "#0284c7", "line-width": 2.5, "line-dasharray": [3, 2] },
          });
        }
      } else {
        (map.getSource("parent-boundary-source") as maplibregl.GeoJSONSource).setData(curParentBoundary as any);
      }
    }

    // 2. Sibling Boundaries Overlay
    if (curSiblings && curSiblings.length > 0) {
      const features: any[] = [];
      for (const s of curSiblings) {
        if (!s.geojson) continue;
        const color = s.color || "#10b981";
        if (s.geojson.type === "FeatureCollection") {
          for (const feat of (s.geojson.features || [])) {
            if (feat.geometry) {
              features.push({
                type: "Feature",
                id: s.id,
                properties: { id: s.id, name: s.name, color },
                geometry: feat.geometry,
              });
            }
          }
        } else if (s.geojson.type === "Feature") {
          features.push({
            type: "Feature",
            id: s.id,
            properties: { id: s.id, name: s.name, color },
            geometry: s.geojson.geometry,
          });
        } else if (s.geojson.coordinates) {
          features.push({
            type: "Feature",
            id: s.id,
            properties: { id: s.id, name: s.name, color },
            geometry: s.geojson,
          });
        }
      }

      if (!map.getSource("siblings-boundary-source")) {
        map.addSource("siblings-boundary-source", {
          type: "geojson",
          data: { type: "FeatureCollection", features },
        });
        if (!map.getLayer("siblings-boundary-fill")) {
          map.addLayer({
            id: "siblings-boundary-fill",
            type: "fill",
            source: "siblings-boundary-source",
            paint: { "fill-color": ["coalesce", ["get", "color"], "#10b981"], "fill-opacity": 0.22 },
          });
        }
        if (!map.getLayer("siblings-boundary-line")) {
          map.addLayer({
            id: "siblings-boundary-line",
            type: "line",
            source: "siblings-boundary-source",
            paint: { "line-color": ["coalesce", ["get", "color"], "#059669"], "line-width": 2 },
          });
        }
      } else {
        (map.getSource("siblings-boundary-source") as maplibregl.GeoJSONSource).setData({
          type: "FeatureCollection",
          features,
        });
      }
    }

    // 3. Saved Feature Boundary Source (for Detail / View / Edit mode)
    if (!map.getSource("feature-boundary-source")) {
      map.addSource("feature-boundary-source", {
        type: "geojson",
        data: curValueGeoJson || { type: "FeatureCollection", features: [] },
      });
      if (!map.getLayer("feature-boundary-fill")) {
        map.addLayer({
          id: "feature-boundary-fill",
          type: "fill",
          source: "feature-boundary-source",
          paint: { "fill-color": "#c1121f", "fill-opacity": 0.18 },
        });
      }
      if (!map.getLayer("feature-boundary-line")) {
        map.addLayer({
          id: "feature-boundary-line",
          type: "line",
          source: "feature-boundary-source",
          paint: { "line-color": "#c1121f", "line-width": 2.5 },
        });
      }
    } else {
      (map.getSource("feature-boundary-source") as maplibregl.GeoJSONSource).setData(
        curValueGeoJson || { type: "FeatureCollection", features: [] }
      );
    }

    // 4. Custom Route / Line Source
    if (!map.getSource("route-path-source")) {
      map.addSource("route-path-source", {
        type: "geojson",
        data:
          curRoutePoints.length >= 2
            ? { type: "Feature", geometry: { type: "LineString", coordinates: curRoutePoints }, properties: {} }
            : { type: "FeatureCollection", features: [] },
      });
      if (!map.getLayer("route-path-casing")) {
        map.addLayer({
          id: "route-path-casing",
          type: "line",
          source: "route-path-source",
          paint: { "line-color": "#1e293b", "line-width": routeWidth + 2 },
        });
      }
      if (!map.getLayer("route-path-line")) {
        map.addLayer({
          id: "route-path-line",
          type: "line",
          source: "route-path-source",
          paint: { "line-color": routeColor, "line-width": routeWidth },
        });
      }
    }

    // 5. Draft Geometry Sources (Polygon, Line, Points)
    if (!map.getSource("draft-polygon-source")) {
      map.addSource("draft-polygon-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      if (!map.getLayer("draft-polygon-fill")) {
        map.addLayer({
          id: "draft-polygon-fill",
          type: "fill",
          source: "draft-polygon-source",
          paint: { "fill-color": "#c1121f", "fill-opacity": 0.22 },
        });
      }
      if (!map.getLayer("draft-polygon-line")) {
        map.addLayer({
          id: "draft-polygon-line",
          type: "line",
          source: "draft-polygon-source",
          paint: { "line-color": "#c1121f", "line-width": 3 },
        });
      }
    }

    if (!map.getSource("draft-vertices-source")) {
      map.addSource("draft-vertices-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      if (!map.getLayer("draft-vertices-circles")) {
        map.addLayer({
          id: "draft-vertices-circles",
          type: "circle",
          source: "draft-vertices-source",
          paint: {
            "circle-radius": 6,
            "circle-color": "#ffffff",
            "circle-stroke-width": 2.5,
            "circle-stroke-color": "#c1121f",
          },
        });
      }
    }

    // 6. Canonical Layers (if enabled or canonicalRoads supplied)
    if (showCanonicalLayersRef.current || canonicalRoadsRef.current.length > 0 || canonicalJurisdictionsRef.current.length > 0) {
      if (!map.getSource("canonical-jurisdictions")) {
        map.addSource("canonical-jurisdictions", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        if (!map.getLayer("canonical-jurisdictions-fill")) {
          map.addLayer({
            id: "canonical-jurisdictions-fill",
            type: "fill",
            source: "canonical-jurisdictions",
            paint: { "fill-color": "#0284c7", "fill-opacity": 0.15 },
          });
        }
        if (!map.getLayer("canonical-jurisdictions-line")) {
          map.addLayer({
            id: "canonical-jurisdictions-line",
            type: "line",
            source: "canonical-jurisdictions",
            paint: { "line-color": "#0c4a6e", "line-width": 2 },
          });
        }
      }

      if (!map.getSource("canonical-roads")) {
        map.addSource("canonical-roads", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        if (!map.getLayer("canonical-roads-casing")) {
          map.addLayer({
            id: "canonical-roads-casing",
            type: "line",
            source: "canonical-roads",
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": "#0f172a",
              "line-width": [
                "interpolate",
                ["exponential", 1.4],
                ["zoom"],
                5, 2,
                8, 3.5,
                11, 6,
                14, 10,
                16, 16,
                18, 24,
              ],
            },
          });
        }
        if (!map.getLayer("canonical-roads-line")) {
          map.addLayer({
            id: "canonical-roads-line",
            type: "line",
            source: "canonical-roads",
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": [
                "match",
                ["get", "road_type"],
                "highway", "#dc2626",
                "expressway", "#dc2626",
                "arterial", "#ea580c",
                "collector", "#d97706",
                "local", "#2563eb",
                "service", "#64748b",
                ["coalesce", ["get", "color"], "#ea580c"],
              ],
              "line-width": [
                "interpolate",
                ["exponential", 1.4],
                ["zoom"],
                5, 1,
                8, 2,
                11, 4,
                14, 7,
                16, 12,
                18, 18,
              ],
            },
          });
        }
        if (!map.getLayer("canonical-roads-centerline")) {
          map.addLayer({
            id: "canonical-roads-centerline",
            type: "line",
            source: "canonical-roads",
            minzoom: 13.5,
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": "#ffffff",
              "line-width": 1.2,
              "line-dasharray": [2, 3],
            },
          });
        }
        if (!map.getLayer("canonical-roads-labels")) {
          map.addLayer({
            id: "canonical-roads-labels",
            type: "symbol",
            source: "canonical-roads",
            minzoom: 10.5,
            layout: {
              "symbol-placement": "line",
              "symbol-spacing": 250,
              "text-field": ["get", "name"],
              "text-size": [
                "interpolate",
                ["linear"],
                ["zoom"],
                10.5, 9.5,
                13, 11.5,
                16, 13.5,
              ],
              "text-letter-spacing": 0.05,
              "text-max-angle": 35,
              "text-keep-upright": true,
              "text-allow-overlap": false,
            },
            paint: {
              "text-color": "#ffffff",
              "text-halo-color": "#020617",
              "text-halo-width": 2.5,
              "text-halo-blur": 0.5,
            },
          });
        }
      }
    }

    // Refresh draft and canonical data onto reloaded layers
    updateMapDraftDisplay(draftCoordsRef.current);
    syncCanonicalRoadsData(map);
    syncFeatureBoundaryData(map);
  };

  // ── Sync Saved Feature Boundary ─────────────────────────────────────────────
  const syncFeatureBoundaryData = (map: maplibregl.Map) => {
    if (!map || !map.getStyle()) return;
    const curVal = normalizedValueGeoJsonRef.current;
    if (!curVal) return;

    const sourceId = "feature-boundary-source";
    const fillLayerId = "feature-boundary-fill";
    const lineLayerId = "feature-boundary-line";

    let src = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
    if (!src) {
      map.addSource(sourceId, {
        type: "geojson",
        data: curVal,
      });
    } else {
      src.setData(curVal);
    }

    if (!map.getLayer(fillLayerId)) {
      map.addLayer({
        id: fillLayerId,
        type: "fill",
        source: sourceId,
        paint: {
          "fill-color": "#16a34a",
          "fill-opacity": 0.22,
        },
      });
    }

    if (!map.getLayer(lineLayerId)) {
      map.addLayer({
        id: lineLayerId,
        type: "line",
        source: sourceId,
        paint: {
          "line-color": "#22c55e",
          "line-width": 3.5,
          "line-opacity": 1,
        },
      });
    }
  };

  // ── Sync Canonical Roads Data ───────────────────────────────────────────────
  const syncCanonicalRoadsData = (map: maplibregl.Map) => {
    const roadSource = map.getSource("canonical-roads") as maplibregl.GeoJSONSource | undefined;
    if (roadSource && canonicalRoads.length > 0) {
      const features = canonicalRoads
        .map((r) => {
          const path = buildRoadPathFromRecord(r);
          if (path.length < 2) return null;
          const roadColor = r.type_color || r.road_type_color || r.road_type_definition?.color || undefined;
          return {
            type: "Feature" as const,
            id: r.id,
            properties: {
              id: r.id,
              name: r.name,
              code: r.code,
              road_type: r.road_type,
              color: roadColor,
            },
            geometry: { type: "LineString" as const, coordinates: path },
          };
        })
        .filter(Boolean);

      roadSource.setData({ type: "FeatureCollection", features: features as any });
    }
  };

  // ── Sync Draft Geometry into Map Source ─────────────────────────────────────
  const updateMapDraftDisplay = (coords: Coordinate[]) => {
    const map = mapRef.current;
    if (!map || !map.getStyle()) return;

    // A. Update Polygon / Line Source
    const polySource = map.getSource("draft-polygon-source") as maplibregl.GeoJSONSource | undefined;
    if (polySource) {
      if (coords.length >= 2) {
        if (modeRef.current === "draw-line") {
          polySource.setData({
            type: "Feature",
            geometry: { type: "LineString", coordinates: coords },
            properties: {},
          });
        } else if (coords.length >= 3) {
          const isClosed =
            coords[0][0] === coords[coords.length - 1][0] &&
            coords[0][1] === coords[coords.length - 1][1];
          const ring = isClosed ? coords : [...coords, coords[0]];
          polySource.setData({
            type: "Feature",
            geometry: { type: "Polygon", coordinates: [ring] },
            properties: {},
          });
        }
      } else {
        polySource.setData({ type: "FeatureCollection", features: [] });
      }
    }

    // B. Update Vertex Handles
    const vertSource = map.getSource("draft-vertices-source") as maplibregl.GeoJSONSource | undefined;
    if (vertSource) {
      const vertFeatures = coords.map((c, idx) => ({
        type: "Feature" as const,
        id: idx,
        geometry: { type: "Point" as const, coordinates: c },
        properties: { index: idx },
      }));
      vertSource.setData({ type: "FeatureCollection", features: vertFeatures });
    }

    // Recalculate topology metrics
    const metrics = validateBoundaryTopology(coords, parentBoundaryGeoJson, siblingBoundaries);
    setTopologyMetrics(metrics);
  };

  // ── Push History Step ───────────────────────────────────────────────────────
  const pushHistory = (newCoords: Coordinate[]) => {
    setDraftCoords(newCoords);
    draftCoordsRef.current = newCoords;
    const newHist = history.slice(0, historyIndex + 1);
    newHist.push(newCoords);
    setHistory(newHist);
    setHistoryIndex(newHist.length - 1);
    updateMapDraftDisplay(newCoords);

    if (onChangeGeoJson && newCoords.length >= 3) {
      const isClosed =
        newCoords[0][0] === newCoords[newCoords.length - 1][0] &&
        newCoords[0][1] === newCoords[newCoords.length - 1][1];
      const ring = isClosed ? newCoords : [...newCoords, newCoords[0]];
      onChangeGeoJson({
        type: "Polygon",
        coordinates: [ring],
      });
    }
  };

  // ── MapLibre Initialization ─────────────────────────────────────────────────
  React.useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const provider = BASEMAP_PROVIDERS.find((p) => p.id === activeBasemapId) || BASEMAP_PROVIDERS[0];

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: provider.getStyle() as any,
      center: initialCenter,
      zoom: initialZoom,
      pitch: 0,
      bearing: 0,
      dragRotate: true,
      pitchWithRotate: true,
      maxPitch: 75,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");

    map.on("load", () => {
      rehydrateSourcesAndLayers(map);

      // Auto-fit to feature boundary, route, or parent boundary
      if (autoFit) {
        const bounds =
          getGeoJsonBounds(normalizedValueGeoJson) ||
          (routePoints.length >= 2 ? getGeoJsonBounds(routePoints) : null) ||
          getGeoJsonBounds(parentBoundaryGeoJson);
        if (bounds) {
          map.fitBounds(
            [
              [bounds[0], bounds[1]],
              [bounds[2], bounds[3]],
            ],
            { padding: 50, maxZoom: 14, duration: 800 }
          );
        }
      }
    });

    // ── Mouse Move / Snapping ──
    map.on("mousemove", (e) => {
      let pt: Coordinate = [e.lngLat.lng, e.lngLat.lat];

      if (snappingEnabledRef.current && siblingBoundaries.length > 0) {
        const snapFeatures = siblingBoundaries.map((s) => ({
          name: s.name,
          coords: (s.geojson?.coordinates?.[0] || []) as Coordinate[],
        }));
        const { snapped } = snapCoordinate(pt, snapFeatures);
        pt = snapped;
      }

      setCursorCoord(pt);
      onMouseMoveRef.current?.({ lat: pt[1], lng: pt[0] });

      // Handle freehand drafting drag
      if (isDrawingFreehand && activeDrawingToolRef.current === "freehand") {
        const current = draftCoordsRef.current;
        const last = current[current.length - 1];
        if (!last || Math.abs(last[0] - pt[0]) > 0.0001 || Math.abs(last[1] - pt[1]) > 0.0001) {
          pushHistory([...current, pt]);
        }
      }
    });

    // ── Map Click Event (Drawing vertices or custom callback) ──
    map.on("click", (e) => {
      let pt: Coordinate = [e.lngLat.lng, e.lngLat.lat];
      if (snappingEnabledRef.current && siblingBoundaries.length > 0) {
        const snapFeatures = siblingBoundaries.map((s) => ({
          name: s.name,
          coords: (s.geojson?.coordinates?.[0] || []) as Coordinate[],
        }));
        const { snapped } = snapCoordinate(pt, snapFeatures);
        pt = snapped;
      }

      // If consumer provided a custom onMapClick handler, invoke it
      if (onMapClickRef.current) {
        onMapClickRef.current({ lat: pt[1], lng: pt[0] });
      }

      if (modeRef.current === "view") return;

      const tool = activeDrawingToolRef.current;
      const current = draftCoordsRef.current;

      if (tool === "polygon" || tool === "polyline") {
        pushHistory([...current, pt]);
      } else if (tool === "point") {
        pushHistory([pt]);
        if (onChangeGeoJson) {
          onChangeGeoJson({ type: "Point", coordinates: pt });
        }
      } else if (tool === "rectangle") {
        if (!rectStartCoord) {
          setRectStartCoord(pt);
          pushHistory([pt]);
        } else {
          // Generate 4-corner rectangle
          const [x1, y1] = rectStartCoord;
          const [x2, y2] = pt;
          const box: Coordinate[] = [
            [x1, y1],
            [x2, y1],
            [x2, y2],
            [x1, y2],
            [x1, y1],
          ];
          setRectStartCoord(null);
          pushHistory(box);
        }
      } else if (tool === "circle") {
        // Generate 32-vertex circle approximation
        const radiusDeg = 0.005; // ~500m
        const circleCoords: Coordinate[] = [];
        for (let i = 0; i <= 32; i++) {
          const angle = (i * 2 * Math.PI) / 32;
          circleCoords.push([
            pt[0] + radiusDeg * Math.cos(angle),
            pt[1] + (radiusDeg / 1.1) * Math.sin(angle),
          ]);
        }
        pushHistory(circleCoords);
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Dynamic Center & Zoom Panning (Preserves user zoom level without zooming out) ──
  const lastCenterRef = React.useRef(initialCenter);
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !initialCenter) return;
    const prev = lastCenterRef.current;
    lastCenterRef.current = initialCenter;
    if (prev && prev[0] === initialCenter[0] && prev[1] === initialCenter[1]) return;
    const curr = map.getCenter();
    const distance = Math.hypot(curr.lng - initialCenter[0], curr.lat - initialCenter[1]);
    if (distance > 0.005) {
      map.flyTo({ center: initialCenter, zoom: Math.max(map.getZoom(), 15), duration: 600 });
    }
  }, [initialCenter]);

  // ── Sync Feature Boundary when valueGeoJson changes dynamically ─────────────
  const lastFittedValueRef = React.useRef<any>(null);
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getStyle()) return;

    syncFeatureBoundaryData(map);

    if (autoFit && normalizedValueGeoJson && normalizedValueGeoJson !== lastFittedValueRef.current) {
      lastFittedValueRef.current = normalizedValueGeoJson;
      const bounds = getGeoJsonBounds(normalizedValueGeoJson);
      if (bounds) {
        map.fitBounds(
          [
            [bounds[0], bounds[1]],
            [bounds[2], bounds[3]],
          ],
          { padding: 60, maxZoom: 16, duration: 600 }
        );
      }
    }
  }, [normalizedValueGeoJson, autoFit]);

  // ── Sync Parent Boundary & Sibling Boundaries dynamically ───────────────────
  const lastFittedParentRef = React.useRef<any>(null);
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getStyle()) return;

    // 1. Parent Boundary Source
    let parentSource = map.getSource("parent-boundary-source") as maplibregl.GeoJSONSource | undefined;
    if (parentBoundaryGeoJson) {
      if (!parentSource) {
        map.addSource("parent-boundary-source", {
          type: "geojson",
          data: parentBoundaryGeoJson as any,
        });
        if (!map.getLayer("parent-boundary-fill")) {
          map.addLayer({
            id: "parent-boundary-fill",
            type: "fill",
            source: "parent-boundary-source",
            paint: { "fill-color": "#0284c7", "fill-opacity": 0.12 },
          });
        }
        if (!map.getLayer("parent-boundary-line")) {
          map.addLayer({
            id: "parent-boundary-line",
            type: "line",
            source: "parent-boundary-source",
            paint: { "line-color": "#0284c7", "line-width": 2.5, "line-dasharray": [3, 2] },
          });
        }
      } else {
        parentSource.setData(parentBoundaryGeoJson as any);
      }

      // If a new parent boundary is attached, fit once without overriding manual user interactions
      if (autoFit && parentBoundaryGeoJson !== lastFittedParentRef.current && !normalizedValueGeoJson && draftCoords.length === 0) {
        lastFittedParentRef.current = parentBoundaryGeoJson;
        const bounds = getGeoJsonBounds(parentBoundaryGeoJson);
        if (bounds) {
          map.fitBounds(
            [
              [bounds[0], bounds[1]],
              [bounds[2], bounds[3]],
            ],
            { padding: 50, maxZoom: 16, duration: 600 }
          );
        }
      }
    } else if (parentSource) {
      parentSource.setData({ type: "FeatureCollection", features: [] });
    }

    // 2. Sibling Boundaries Source
    let sibSource = map.getSource("siblings-boundary-source") as maplibregl.GeoJSONSource | undefined;
    if (siblingBoundaries && siblingBoundaries.length > 0) {
      const features: any[] = [];
      for (const s of siblingBoundaries) {
        if (!s.geojson) continue;
        const color = s.color || "#10b981";
        if (s.geojson.type === "FeatureCollection") {
          for (const feat of (s.geojson.features || [])) {
            if (feat.geometry) {
              features.push({
                type: "Feature",
                id: s.id,
                properties: { id: s.id, name: s.name, color },
                geometry: feat.geometry,
              });
            }
          }
        } else if (s.geojson.type === "Feature") {
          features.push({
            type: "Feature",
            id: s.id,
            properties: { id: s.id, name: s.name, color },
            geometry: s.geojson.geometry,
          });
        } else if (s.geojson.coordinates) {
          features.push({
            type: "Feature",
            id: s.id,
            properties: { id: s.id, name: s.name, color },
            geometry: s.geojson,
          });
        }
      }

      if (!sibSource) {
        map.addSource("siblings-boundary-source", {
          type: "geojson",
          data: { type: "FeatureCollection", features },
        });
        if (!map.getLayer("siblings-boundary-fill")) {
          map.addLayer({
            id: "siblings-boundary-fill",
            type: "fill",
            source: "siblings-boundary-source",
            paint: { "fill-color": ["coalesce", ["get", "color"], "#10b981"], "fill-opacity": 0.22 },
          });
        }
        if (!map.getLayer("siblings-boundary-line")) {
          map.addLayer({
            id: "siblings-boundary-line",
            type: "line",
            source: "siblings-boundary-source",
            paint: { "line-color": ["coalesce", ["get", "color"], "#059669"], "line-width": 2 },
          });
        }
      } else {
        sibSource.setData({ type: "FeatureCollection", features });
      }
    } else if (sibSource) {
      sibSource.setData({ type: "FeatureCollection", features: [] });
    }
  }, [parentBoundaryGeoJson, siblingBoundaries, autoFit, normalizedValueGeoJson, draftCoords.length]);

  // ── Sync Feature Boundary & Fit Camera dynamically when geometry content actually changes ──
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateAndFit = () => {
      if (!map.getStyle()) return;
      syncFeatureBoundaryData(map);

      if (normalizedValueGeoJson) {
        const geoKey = valueGeoJsonFingerprint;
        const isActivelyDrawingOrEditing = isDrawingFreehand || (modeRef.current !== "view" && draftCoordsRef.current.length > 0);

        // Compute bounding box
        const bounds = new maplibregl.LngLatBounds();
        const walk = (c: unknown) => {
          if (!Array.isArray(c) || c.length === 0) return;
          if (typeof c[0] === "number" && typeof c[1] === "number") {
            bounds.extend(c as [number, number]);
          } else {
            c.forEach(walk);
          }
        };

        if (normalizedValueGeoJson.type === "FeatureCollection") {
          ((normalizedValueGeoJson as any).features || []).forEach((f: any) => walk(f.geometry?.coordinates));
        } else if (normalizedValueGeoJson.type === "Feature") {
          walk((normalizedValueGeoJson as any).geometry?.coordinates);
        } else {
          walk((normalizedValueGeoJson as any).coordinates);
        }

        console.log("[Boundary Debug]", {
          styleLoaded: map.isStyleLoaded(),
          sourceExists: Boolean(map.getSource("feature-boundary-source")),
          fillLayerExists: Boolean(map.getLayer("feature-boundary-fill")),
          lineLayerExists: Boolean(map.getLayer("feature-boundary-line")),
          center: map.getCenter(),
          zoom: map.getZoom(),
          style: map.getStyle()?.name ?? (map.getStyle() as any)?.sprite,
        });

        console.log("[Boundary Geometry Debug]", {
          type: normalizedValueGeoJson.type,
          featureCount:
            normalizedValueGeoJson.type === "FeatureCollection"
              ? (normalizedValueGeoJson as any).features?.length
              : 1,
          geometryTypes:
            normalizedValueGeoJson.type === "FeatureCollection"
              ? (normalizedValueGeoJson as any).features?.map((f: any) => f.geometry?.type)
              : [(normalizedValueGeoJson as any).geometry?.type ?? normalizedValueGeoJson.type],
        });

        console.log("[Boundary Bounds]", {
          isEmpty: bounds.isEmpty(),
          bounds: bounds.isEmpty() ? null : bounds.toArray(),
        });

        // Only fit camera on initial load / geometry replacement, not while actively editing vertices
        if (!bounds.isEmpty() && geoKey !== lastFittedGeoKeyRef.current && !isActivelyDrawingOrEditing) {
          lastFittedGeoKeyRef.current = geoKey;
          try {
            map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 700 });
          } catch (e) {
            console.warn("fitBounds failed:", e);
          }
        }
      }
    };

    if (map.getStyle()) {
      updateAndFit();
    } else {
      map.once("style.load", updateAndFit);
    }
  }, [normalizedValueGeoJson, valueGeoJsonFingerprint, isDrawingFreehand]);

  // ── Sync Route Points Overlay dynamically ────────────────────────────────────
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getStyle()) return;

    const routeSource = map.getSource("route-path-source") as maplibregl.GeoJSONSource | undefined;
    if (routeSource) {
      if (routePoints.length >= 2) {
        routeSource.setData({
          type: "Feature",
          geometry: { type: "LineString", coordinates: routePoints },
          properties: {},
        });
      } else {
        routeSource.setData({ type: "FeatureCollection", features: [] });
      }
    }
  }, [routePoints]);

  // ── Sync Markers dynamically ────────────────────────────────────────────────
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Add new markers
    markers.forEach((m) => {
      const el = document.createElement("div");
      el.className = "gis-custom-marker flex flex-col items-center cursor-pointer select-none transition-transform hover:scale-110 active:scale-95";
      
      if (m.label) {
        const lbl = document.createElement("span");
        lbl.className = "px-2 py-0.5 bg-slate-900/95 text-white text-[9px] font-bold shadow-md rounded-none whitespace-nowrap mb-1 border border-slate-700 tracking-wider uppercase font-mono";
        lbl.innerText = m.label;
        el.appendChild(lbl);
      }

      const pinColor = m.color || "#16a34a";
      const pinContainer = document.createElement("div");
      pinContainer.innerHTML = `
        <svg width="32" height="40" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.4)); display: block;">
          <path d="M12 0C5.37258 0 0 5.37258 0 12C0 19.5 12 30 12 30C12 30 24 19.5 24 12C24 5.37258 18.6274 0 12 0Z" fill="${pinColor}" stroke="#ffffff" stroke-width="1.8" />
          <circle cx="12" cy="11" r="4.2" fill="#ffffff" />
          <circle cx="12" cy="11" r="2.2" fill="${pinColor}" />
        </svg>
      `;
      el.appendChild(pinContainer);

      const marker = new maplibregl.Marker({
        element: el,
        draggable: !!m.draggable,
        anchor: "bottom",
      })
        .setLngLat(m.position)
        .addTo(map);

      if (m.draggable && m.onDragEnd) {
        marker.on("dragend", () => {
          const lngLat = marker.getLngLat();
          m.onDragEnd!({ lat: lngLat.lat, lng: lngLat.lng });
        });
      }

      if (m.onClick) {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          m.onClick!();
        });
      }

      markersRef.current.push(marker);
    });
  }, [markers]);

  // ── Sync Canonical Datasets (Roads, Jurisdictions) ───────────────────────────
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getStyle()) return;

    syncCanonicalRoadsData(map);

    if (canonicalRoads.length > 0) {
      // Add click and hover cursor on road lines
      const onRoadClick = (e: maplibregl.MapMouseEvent) => {
        const bbox: [maplibregl.PointLike, maplibregl.PointLike] = [
          [e.point.x - 5, e.point.y - 5],
          [e.point.x + 5, e.point.y + 5],
        ];
        const features = map.queryRenderedFeatures(bbox, { layers: ["canonical-roads-line"] });
        if (features.length > 0) {
          const clickedId = features[0].properties?.id;
          const found = canonicalRoads.find((r) => r.id === clickedId || r.id === Number(clickedId));
          if (found && onSelectFeature) {
            onSelectFeature(found);
          }
        }
      };

      const onRoadEnter = () => {
        map.getCanvas().style.cursor = "pointer";
      };
      const onRoadLeave = () => {
        map.getCanvas().style.cursor = "";
      };

      map.on("click", "canonical-roads-line", onRoadClick);
      map.on("mouseenter", "canonical-roads-line", onRoadEnter);
      map.on("mouseleave", "canonical-roads-line", onRoadLeave);

      return () => {
        map.off("click", "canonical-roads-line", onRoadClick);
        map.off("mouseenter", "canonical-roads-line", onRoadEnter);
        map.off("mouseleave", "canonical-roads-line", onRoadLeave);
      };
    }
  }, [canonicalRoads, onSelectFeature]);

  // ── Switch Basemap & Preserve State ─────────────────────────────────────────
  const handleBasemapChange = (id: BasemapProviderId) => {
    const map = mapRef.current;
    if (!map || activeBasemapId === id) return;
    setActiveBasemapId(id);
    localStorage.setItem("preferred_gis_basemap", id);

    const provider = BASEMAP_PROVIDERS.find((p) => p.id === id) || BASEMAP_PROVIDERS[0];
    const newStyle = provider.getStyle();

    // "style.load" fires once after the new style spec is fully parsed
    // and before tile fetches begin — the only safe window to add sources/layers.
    map.once("style.load", () => {
      rehydrateSourcesAndLayers(map);
    });

    map.setStyle(newStyle as any);
  };

  // ── Geocoding Search ────────────────────────────────────────────────────────
  React.useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 3) {
      setGeocodingResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await searchEthiopianPlaces(searchQuery);
        setGeocodingResults(results);
      } catch {
        setGeocodingResults([]);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectGeocode = (geo: GeocodeLocation) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({ center: [geo.lng, geo.lat], zoom: 14 });
    setSearchQuery("");
    setGeocodingResults([]);
  };

  const toggle3DMode = () => {
    const map = mapRef.current;
    if (!map) return;
    const next3D = !is3DMode;
    setIs3DMode(next3D);
    if (next3D) {
      map.easeTo({ pitch: 55, bearing: -18, duration: 1000 });
    } else {
      map.easeTo({ pitch: 0, bearing: 0, duration: 800 });
    }
  };

  return (
    <div className={`relative w-full ${height} bg-slate-900 border border-slate-300 overflow-hidden ${className}`}>
      {/* MapLibre DOM Target */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Basemap Provider Selector & 3D Toggle */}
      <div className="absolute top-3 right-12 z-20 flex items-center gap-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={toggle3DMode}
          className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer rounded-none border ${
            is3DMode
              ? "bg-app-accent text-white border-app-accent shadow-xs"
              : "bg-white/95 text-slate-700 hover:bg-slate-100 border-slate-300 shadow-md backdrop-blur-md"
          }`}
          title="Toggle 3D Isometric View"
        >
          <Box size={12} className={is3DMode ? "text-white" : "text-app-accent"} />
          <span>{is3DMode ? "3D" : "2D"}</span>
        </button>

        <div className="flex items-center bg-white/95 backdrop-blur-md border border-slate-300 shadow-md p-0.5 rounded-none">
          {BASEMAP_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleBasemapChange(p.id)}
              className={`px-2 py-1 text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer rounded-none ${
                activeBasemapId === p.id
                  ? "bg-app-dark text-white shadow-xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>{p.icon}</span>
              <span className="hidden sm:inline">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Instruction Banner if provided */}
      {instruction && (
        <div className="absolute top-3 left-3 z-20 pointer-events-none">
          <div className="bg-white/95 backdrop-blur-sm border border-slate-300 shadow-md px-3 py-1.5 text-[11px] font-bold flex items-center gap-2 text-app-dark">
            <MousePointer2 size={13} className="text-app-accent" />
            <span>{instruction}</span>
          </div>
        </div>
      )}

      {/* Floating Drawing Toolbar (When in draw mode) */}
      {mode !== "view" && (
        <div className="absolute top-3 left-3 z-20 max-w-[calc(100%-120px)]">
          <GisDrawingToolbar
            activeMode={activeDrawingTool}
            onModeChange={setActiveDrawingTool}
            snappingEnabled={snappingEnabled}
            onToggleSnapping={() => setSnappingEnabled((v) => !v)}
            vertexCount={draftCoords.length}
            canUndo={historyIndex > 0}
            canRedo={historyIndex < history.length - 1}
            onUndo={() => {
              if (historyIndex > 0) {
                const nextIdx = historyIndex - 1;
                setHistoryIndex(nextIdx);
                setDraftCoords(history[nextIdx]);
                draftCoordsRef.current = history[nextIdx];
                updateMapDraftDisplay(history[nextIdx]);
              }
            }}
            onRedo={() => {
              if (historyIndex < history.length - 1) {
                const nextIdx = historyIndex + 1;
                setHistoryIndex(nextIdx);
                setDraftCoords(history[nextIdx]);
                draftCoordsRef.current = history[nextIdx];
                updateMapDraftDisplay(history[nextIdx]);
              }
            }}
            onClear={() => {
              pushHistory([]);
            }}
            onComplete={() => {
              if (draftCoords.length >= 3) {
                const isClosed =
                  draftCoords[0][0] === draftCoords[draftCoords.length - 1][0] &&
                  draftCoords[0][1] === draftCoords[draftCoords.length - 1][1];
                const ring = isClosed ? draftCoords : [...draftCoords, draftCoords[0]];
                pushHistory(ring);
              }
            }}
          />
        </div>
      )}

      {/* Floating Search Bar (If enabled and no custom instruction) */}
      {showSearchBar && mode === "view" && !instruction && (
        <div className="absolute top-3 left-3 z-20 w-72 sm:w-80">
          <div className="relative bg-white/95 backdrop-blur-md border border-slate-300 shadow-md p-1">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Ethiopia places..."
              className="w-full pl-7 pr-2 py-1 text-xs bg-slate-50 border border-slate-200 focus:outline-none focus:border-app-accent font-sans"
            />
          </div>

          {searchQuery && geocodingResults.length > 0 && (
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-300 bg-white shadow-xl no-scrollbar mt-1">
              {geocodingResults.map((geo, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectGeocode(geo)}
                  className="w-full text-left p-2 hover:bg-slate-100 flex items-center justify-between transition-colors text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-app-dark truncate">{geo.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{geo.display_name}</p>
                  </div>
                  <Navigation className="h-3 w-3 text-app-accent shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Floating Topology & Live Metrics HUD */}
      {draftCoords.length >= 2 && (
        <div className="absolute bottom-3 left-3 z-20 max-w-sm">
          <GisLiveMetricsHud
            metrics={topologyMetrics}
            cursorCoord={cursorCoord}
            mode={mode === "draw-line" ? "line" : "polygon"}
          />
        </div>
      )}

      {/* Fullscreen Control Button */}
      <MapFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
    </div>
  );
}
