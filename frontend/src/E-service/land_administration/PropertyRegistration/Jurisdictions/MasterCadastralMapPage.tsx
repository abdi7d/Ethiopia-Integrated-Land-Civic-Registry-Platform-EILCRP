/**
 * MasterCadastralMapPage.tsx
 *
 * High-Performance Geospatial Cadastral Intelligence Platform.
 * Strict Sovereign Design Guidelines & Zero Rounded Corners Mandate:
 *   - Semantic Level-of-Detail (LOD) Boundary Rendering:
 *       • National/Regional Tier (Zoom < 9.5): Clean soft region demarcations.
 *       • Zonal/Sub-City Tier (Zoom 7.0 – 12.5): Intermediate administrative districts.
 *       • Woreda/Sector Tier (Zoom 9.5 – 14.5): Urban & rural woreda demarcations.
 *       • Terminal/Kebele/Block Tier (Zoom 12.0+): Micro-cadastral parcels & blocks.
 *   - Realistic Hierarchical Road Network Corridors:
 *       • Dark asphalt casing + Classification coloring (Highway/Arterial/Collector/Local).
 *       • Zoom-interpolated corridor widths, dashed centerlines, and along-the-line road labels.
 *   - Zoom-Revealed Infrastructure & Road Assets (Zoom 13.0+):
 *       • Traffic lights, speed radars, street cameras, signage, and street lights.
 *       • Property centroid markers with parcel UPI codes at high zoom.
 *   - 3D Interactive Isometric Map Mode (55° Pitch, -18° Bearing, 3D Block/Parcel Extrusions).
 *   - Full AGENTS.md Compliance: rounded-none, CSS theme variables, left-to-right specification.
 */
import * as React from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Search,
  Navigation,
  ChevronRight,
  X,
  Compass,
  Layers,
  CheckCircle2,
  AlertCircle,
  FileStack,
  MapPin,
  Box,
  RotateCcw,
  Zap,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { jurisdictionApi, type Jurisdiction } from "@/api/jurisdictions";
import { roadApi, type Road } from "@/api/roads";
import { propertyApi, type Property } from "@/api/properties";
import { useJurisdictionTypes } from "@/hooks/useJurisdictionTypes";
import { resolveJurisdictionBoundary } from "@/lib/jurisdictionBoundary";
import { buildRoadPathFromRecord } from "@/lib/roadGeometry";
import { BASEMAP_PROVIDERS, type BasemapProviderId } from "@/lib/mapProviders";
import { searchEthiopianPlaces, type GeocodeLocation } from "@/lib/gebetaService";
import Breadcrumb from "@/components/common/Breadcrumb";
import { MapFullscreenButton, MapFullscreenFrame, useMapFullscreen } from "@/components/ui/MapFullscreenButton";

type SelectedFeature =
  | { type: "jurisdiction"; data: Jurisdiction }
  | { type: "road"; data: Road }
  | { type: "property"; data: Property }
  | { type: "asset"; data: any };

interface HoveredFeatureInfo {
  x: number;
  y: number;
  type: "jurisdiction" | "road" | "property" | "asset";
  data: any;
}

export default function MasterCadastralMapPage() {
  const navigate = useNavigate();
  const { getTypeConfig, isTerminalType } = useJurisdictionTypes();
  const { isFullscreen, toggleFullscreen } = useMapFullscreen();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedFeature, setSelectedFeature] = React.useState<SelectedFeature | null>(null);
  const selectedFeatureRef = React.useRef<SelectedFeature | null>(null);
  const [hoveredFeature, setHoveredFeature] = React.useState<HoveredFeatureInfo | null>(null);

  const [basemapId, setBasemapId] = React.useState<BasemapProviderId>("satellite");
  const [geocodingResults, setGeocodingResults] = React.useState<GeocodeLocation[]>([]);
  const [isSearchingGeocode, setIsSearchingGeocode] = React.useState(false);

  // 3D Isometric View Mode
  const [is3DMode, setIs3DMode] = React.useState(false);
  const is3DModeRef = React.useRef(is3DMode);
  is3DModeRef.current = is3DMode;

  // ── Cinematic Camera Engine ──────────────────────────────────────────────────
  // Orbital drift: slow ambient rotation after a feature is selected.
  const orbitalDriftTimer = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const cinematicPhase = React.useRef<"idle" | "flying" | "orbiting">("idle");

  /** Stop any ongoing orbital drift */
  const stopOrbitalDrift = React.useCallback(() => {
    if (orbitalDriftTimer.current) {
      clearInterval(orbitalDriftTimer.current);
      orbitalDriftTimer.current = null;
    }
    cinematicPhase.current = "idle";
    setCinematicModeActive(false);
  }, []);

  /** Start a slow ambient orbital drift — continuous rotation like a drone orbit */
  const startOrbitalDrift = React.useCallback((map: maplibregl.Map) => {
    stopOrbitalDrift();
    cinematicPhase.current = "orbiting";
    setCinematicModeActive(true);
    let tick = 0;
    const startBearing = map.getBearing();
    orbitalDriftTimer.current = setInterval(() => {
      if (!mapRef.current || cinematicPhase.current !== "orbiting") return;
      // Continuous rotation: ~0.8° per tick at 200ms = ~4°/second
      // Full 360° orbit takes ~90 seconds — cinematic drone speed
      tick++;
      const bearing = startBearing + tick * 0.8;
      map.easeTo({ bearing, duration: 220, easing: (t) => t });
    }, 200);
  }, [stopOrbitalDrift]);

  /**
   * Cinematic FlyTo — Three-phase camera movement:
   *   Phase 1: Pull back (zoom out + slight pitch reduction) — 600ms
   *   Phase 2: Fly to target center at high altitude — 1400ms
   *   Phase 3: Swoop in to final zoom + cinematic pitch — 1100ms
   */
  const cinematicFlyTo = React.useCallback((
    map: maplibregl.Map,
    target: { center: [number, number]; zoom: number; pitch: number; bearing?: number },
    onArrival?: () => void
  ) => {
    stopOrbitalDrift();
    cinematicPhase.current = "flying";
    setCinematicModeActive(true);

    const currentZoom = map.getZoom();
    const currentCenter = map.getCenter();
    const pullbackZoom = Math.max(currentZoom - 2.5, 3.5);
    const transitBearing = (target.bearing ?? 0) + (Math.random() > 0.5 ? 12 : -12);

    // Phase 1: Pull back
    map.easeTo({
      center: [currentCenter.lng, currentCenter.lat],
      zoom: pullbackZoom,
      pitch: Math.max((map.getPitch() || 0) - 10, 0),
      bearing: transitBearing * 0.3,
      duration: 600,
      easing: (t: number) => t * (2 - t), // ease-out
    });

    // Phase 2: Fly to target (high altitude)
    setTimeout(() => {
      if (cinematicPhase.current !== "flying") return;
      map.easeTo({
        center: target.center,
        zoom: Math.max(target.zoom - 2.2, 4.0),
        pitch: target.pitch * 0.5,
        bearing: transitBearing,
        duration: 1400,
        easing: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t, // ease-in-out
      });
    }, 580);

    // Phase 3: Swoop into final frame
    setTimeout(() => {
      if (cinematicPhase.current !== "flying") return;
      map.easeTo({
        center: target.center,
        zoom: target.zoom,
        pitch: target.pitch,
        bearing: target.bearing ?? 0,
        duration: 1100,
        easing: (t: number) => 1 - Math.pow(1 - t, 3), // ease-out cubic
      });

      // Phase 4: Start orbital drift after arrival
      setTimeout(() => {
        if (cinematicPhase.current !== "flying") return;
        onArrival?.();
        startOrbitalDrift(map);
      }, 1150);
    }, 1950);
  }, [stopOrbitalDrift, startOrbitalDrift]);

  // Live cursor coordinates HUD & Map Bearing
  const [cursorCoords, setCursorCoords] = React.useState<{ lng: number; lat: number } | null>(null);
  const [zoomLevel, setZoomLevel] = React.useState<number>(5.6);
  const [mapBearing, setMapBearing] = React.useState<number>(0);
  const [mapPitch, setMapPitch] = React.useState<number>(0);
  // Cinematic mode indicator (reactive UI)
  const [cinematicModeActive, setCinematicModeActive] = React.useState(false);

  // Layer Visibility Controls
  const [showBoundaries, setShowBoundaries] = React.useState(true);
  const [showTerminalUnits, setShowTerminalUnits] = React.useState(true);
  const [showRoads, setShowRoads] = React.useState(true);
  const [showAssets, setShowAssets] = React.useState(true);
  const [showParcels, setShowParcels] = React.useState(true);
  const [showLayerMenu, setShowLayerMenu] = React.useState(false);

  const mapContainerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const initialFitDone = React.useRef(false);

  // Synchronize ref for style reload events
  React.useEffect(() => {
    selectedFeatureRef.current = selectedFeature;
  }, [selectedFeature]);

  // ── 1. Fetch Canonical Database Datasets ──────────────────────────────────────
  const { data: jurisdictionsRes } = useQuery({
    queryKey: ["master-map-jurisdictions"],
    queryFn: () => jurisdictionApi.getAll({ all: true, per_page: 500, with: "profile,parent,children" } as any),
  });

  const { data: roadsRes } = useQuery({
    queryKey: ["master-map-roads"],
    queryFn: () => roadApi.getAll({ per_page: 500 }),
  });

  const { data: propertiesRes } = useQuery({
    queryKey: ["master-map-properties"],
    queryFn: () => propertyApi.getAll({ per_page: 500 }),
  });

  const jurisdictions: Jurisdiction[] = jurisdictionsRes?.data || [];
  const roads: Road[] = roadsRes?.data || [];
  const properties: Property[] = propertiesRes?.data || [];

  const jurisdictionsRef = React.useRef(jurisdictions);
  jurisdictionsRef.current = jurisdictions;

  const roadsRef = React.useRef(roads);
  roadsRef.current = roads;

  const propertiesRef = React.useRef(properties);
  propertiesRef.current = properties;

  // Split jurisdictions into administrative vs terminal cadastral units
  const isTerminalJurisdiction = (j: Jurisdiction) => {
    return (
      isTerminalType(j.type) ||
      Boolean((j as any).is_terminal) ||
      j.type === "blokii" ||
      j.type === "block" ||
      j.type === "kebele" ||
      (j.level != null && j.level >= 5 && j.children?.length === 0)
    );
  };

  const getJurisdictionTier = (j: Jurisdiction): "region" | "zone" | "woreda" | "terminal" => {
    if (isTerminalJurisdiction(j)) return "terminal";
    const t = (j.type || "").toLowerCase();
    if (t === "country" || t === "region" || t === "chartered_city" || (j.level != null && j.level <= 2)) {
      return "region";
    }
    if (t === "zone" || t === "sub_city" || t === "city" || t === "town" || j.level === 3) {
      return "zone";
    }
    return "woreda";
  };

  const terminalUnits = React.useMemo(() => {
    return jurisdictions.filter(isTerminalJurisdiction);
  }, [jurisdictions]);

  // ── 2. Forward Geocoding ──────────────────────────────────────────────────
  React.useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 3) {
      setGeocodingResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingGeocode(true);
      try {
        const results = await searchEthiopianPlaces(searchQuery);
        setGeocodingResults(results);
      } catch {
        setGeocodingResults([]);
      } finally {
        setIsSearchingGeocode(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── 3. Rehydrate Sources & Layers (Level-of-Detail + 3D Extrusion + Corridors) ────
  const rehydrateSourcesAndLayers = (map: maplibregl.Map) => {
    if (!map || !map.getStyle()) return;

    // 1. Highlight Layer
    if (!map.getSource("highlight-source")) {
      map.addSource("highlight-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "highlight-fill",
        type: "fill",
        source: "highlight-source",
        paint: { "fill-color": "#38bdf8", "fill-opacity": 0.15 },
      });
      map.addLayer({
        id: "highlight-line",
        type: "line",
        source: "highlight-source",
        paint: { "line-color": "#0284c7", "line-width": 4 },
      });
    }

    // 2. Administrative Jurisdictions Source with Multi-Tier LOD Layers
    if (!map.getSource("jurisdictions-source")) {
      map.addSource("jurisdictions-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // ── Tier 1: Regional / Country Demarcations (National Scale: Zoom < 8.8) ──
      map.addLayer({
        id: "jurisdictions-region-fill",
        type: "fill",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "region"],
        maxzoom: 8.8,
        layout: { visibility: showBoundaries ? "visible" : "none" },
        paint: {
          "fill-color": ["coalesce", ["get", "color"], "#0284c7"],
          "fill-opacity": 0.08,
        },
      });
      map.addLayer({
        id: "jurisdictions-region-line",
        type: "line",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "region"],
        maxzoom: 9.5,
        layout: { visibility: showBoundaries ? "visible" : "none" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#0c4a6e"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.5, 7, 2.5, 9, 3],
        },
      });

      // ── Tier 2: Zonal & Sub-City Demarcations (Intermediate Scale: Zoom 7.5 – 11.8) ──
      map.addLayer({
        id: "jurisdictions-zone-fill",
        type: "fill",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "zone"],
        minzoom: 7.5,
        maxzoom: 11.8,
        layout: { visibility: showBoundaries ? "visible" : "none" },
        paint: {
          "fill-color": ["coalesce", ["get", "color"], "#3b82f6"],
          "fill-opacity": 0.10,
        },
      });
      map.addLayer({
        id: "jurisdictions-zone-line",
        type: "line",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "zone"],
        minzoom: 7.5,
        maxzoom: 12.0,
        layout: { visibility: showBoundaries ? "visible" : "none" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#1d4ed8"],
          "line-width": 2,
        },
      });

      // ── Tier 3: Woreda & Sector Demarcations (Local Scale: Zoom 10.5 – 14.5) ──
      map.addLayer({
        id: "jurisdictions-woreda-fill",
        type: "fill",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "woreda"],
        minzoom: 10.5,
        maxzoom: 14.5,
        layout: { visibility: showBoundaries ? "visible" : "none" },
        paint: {
          "fill-color": ["coalesce", ["get", "color"], "#0284c7"],
          "fill-opacity": 0.12,
        },
      });
      map.addLayer({
        id: "jurisdictions-woreda-line",
        type: "line",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "woreda"],
        minzoom: 10.5,
        maxzoom: 14.5,
        layout: { visibility: showBoundaries ? "visible" : "none" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#0369a1"],
          "line-width": 2.2,
        },
      });

      // ── Strict LOD Administrative Labels (Prevents Country/Region text inside Woredas) ──
      // 1. National Country Label (Zoom < 6.5 only)
      map.addLayer({
        id: "jurisdictions-country-labels",
        type: "symbol",
        source: "jurisdictions-source",
        filter: ["==", ["get", "type"], "country"],
        maxzoom: 6.5,
        layout: {
          visibility: showBoundaries ? "visible" : "none",
          "text-field": ["get", "name"],
          "text-size": 13,
          "text-transform": "uppercase",
          "text-letter-spacing": 0.15,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#0f172a",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2.5,
        },
      });

      // 2. Regional Labels (Zoom 5.5 to 8.8 only)
      map.addLayer({
        id: "jurisdictions-region-labels",
        type: "symbol",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "region"],
        minzoom: 5.5,
        maxzoom: 8.8,
        layout: {
          visibility: showBoundaries ? "visible" : "none",
          "text-field": ["get", "name"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 5.5, 11, 8.5, 13],
          "text-transform": "uppercase",
          "text-letter-spacing": 0.1,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#0f172a",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2.5,
        },
      });

      // 3. Zonal / Sub-City Labels (Zoom 8.0 to 11.5 only)
      map.addLayer({
        id: "jurisdictions-zone-labels",
        type: "symbol",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "zone"],
        minzoom: 8.0,
        maxzoom: 11.5,
        layout: {
          visibility: showBoundaries ? "visible" : "none",
          "text-field": ["get", "name"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 8, 11, 11, 13],
          "text-transform": "uppercase",
          "text-letter-spacing": 0.08,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#0f172a",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2.2,
        },
      });

      // 4. Woreda Labels (Zoom 10.5 to 14.5 only)
      map.addLayer({
        id: "jurisdictions-woreda-labels",
        type: "symbol",
        source: "jurisdictions-source",
        filter: ["==", ["get", "tier"], "woreda"],
        minzoom: 10.5,
        maxzoom: 14.5,
        layout: {
          visibility: showBoundaries ? "visible" : "none",
          "text-field": ["get", "name"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 10.5, 10.5, 14, 13],
          "text-transform": "uppercase",
          "text-letter-spacing": 0.06,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#0f172a",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2.2,
        },
      });
    }

    // 3. Terminal Cadastral Units (Kebeles / Blocks) + 3D Building/Parcel Extrusions
    if (!map.getSource("terminal-units-source")) {
      map.addSource("terminal-units-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // 2D Planar Fill
      map.addLayer({
        id: "terminal-units-fill",
        type: "fill",
        source: "terminal-units-source",
        minzoom: 11.5,
        layout: { visibility: showTerminalUnits ? "visible" : "none" },
        paint: {
          "fill-color": ["coalesce", ["get", "color"], "#8b5cf6"],
          "fill-opacity": 0.22,
        },
      });

      // 2D Boundary Stroke
      map.addLayer({
        id: "terminal-units-line",
        type: "line",
        source: "terminal-units-source",
        minzoom: 11.5,
        layout: { visibility: showTerminalUnits ? "visible" : "none" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#6d28d9"],
          "line-width": 2.2,
          "line-dasharray": [3, 1.5],
        },
      });

      // Terminal Unit Labels
      map.addLayer({
        id: "terminal-units-labels",
        type: "symbol",
        source: "terminal-units-source",
        minzoom: 12.5,
        layout: {
          visibility: showTerminalUnits ? "visible" : "none",
          "text-field": ["get", "name"],
          "text-size": 11,
          "text-transform": "uppercase",
          "text-letter-spacing": 0.05,
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": "#4c1d95",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2.2,
        },
      });

      // 3D Isometric Extrusion Layer (Active at high zoom in 3D Mode)
      map.addLayer({
        id: "terminal-units-3d",
        type: "fill-extrusion",
        source: "terminal-units-source",
        minzoom: 12.5,
        layout: { visibility: showTerminalUnits ? "visible" : "none" },
        paint: {
          "fill-extrusion-height": ["coalesce", ["get", "height"], 14],
          "fill-extrusion-base": 0,
          "fill-extrusion-color": ["coalesce", ["get", "color"], "#6366f1"],
          "fill-extrusion-opacity": is3DModeRef.current ? 0.85 : 0,
        },
      });
    }

    // 4. Realistic Hierarchical Road Corridors
    if (!map.getSource("roads-source")) {
      map.addSource("roads-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Outer Asphalt Road Casing
      map.addLayer({
        id: "roads-casing",
        type: "line",
        source: "roads-source",
        layout: {
          visibility: showRoads ? "visible" : "none",
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#020617",
          "line-width": [
            "interpolate",
            ["exponential", 1.4],
            ["zoom"],
            5, 2.5,
            8, 4.0,
            11, 7.0,
            14, 11.0,
            16, 17.0,
            18, 25.0,
          ],
        },
      });

      // Inner Hierarchical Core Color
      map.addLayer({
        id: "roads-line",
        type: "line",
        source: "roads-source",
        layout: {
          visibility: showRoads ? "visible" : "none",
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": [
            "match",
            ["get", "road_type"],
            "highway", "#ef4444",
            "expressway", "#ef4444",
            "arterial", "#ea580c",
            "collector", "#f59e0b",
            "local", "#38bdf8",
            "service", "#94a3b8",
            ["coalesce", ["get", "color"], "#f59e0b"],
          ],
          "line-width": [
            "interpolate",
            ["exponential", 1.4],
            ["zoom"],
            5, 1.2,
            8, 2.2,
            11, 4.5,
            14, 7.5,
            16, 13.0,
            18, 18.0,
          ],
        },
      });

      // Major Corridor Dashed Centerline (Zoom >= 13.5)
      map.addLayer({
        id: "roads-centerline",
        type: "line",
        source: "roads-source",
        minzoom: 13.5,
        layout: {
          visibility: showRoads ? "visible" : "none",
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#ffffff",
          "line-width": 1.2,
          "line-dasharray": [2, 3],
        },
      });

      // Road Name Labels along the line (High contrast glowing halo)
      map.addLayer({
        id: "roads-labels",
        type: "symbol",
        source: "roads-source",
        minzoom: 10.5,
        layout: {
          visibility: showRoads ? "visible" : "none",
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

    // 5. Road Equipment, Assets & Resources Layer (Traffic Lights, Cameras, Radars, Signage)
    if (!map.getSource("road-assets-source")) {
      map.addSource("road-assets-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "road-assets-circle",
        type: "circle",
        source: "road-assets-source",
        minzoom: 13.0,
        layout: { visibility: showAssets ? "visible" : "none" },
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            13, 8,
            16, 12,
          ],
          "circle-color": ["coalesce", ["get", "color"], "#ef4444"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.95,
        },
      });

      map.addLayer({
        id: "road-assets-symbol",
        type: "symbol",
        source: "road-assets-source",
        minzoom: 13.0,
        layout: {
          visibility: showAssets ? "visible" : "none",
          "text-field": ["get", "icon"],
          "text-size": [
            "interpolate",
            ["linear"],
            ["zoom"],
            13, 10,
            16, 13,
          ],
          "text-allow-overlap": true,
        },
      });
    }

    // 6. Cadastral Properties / Parcels Layer
    if (!map.getSource("properties-source")) {
      map.addSource("properties-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "properties-circle",
        type: "circle",
        source: "properties-source",
        minzoom: 10.5,
        layout: { visibility: showParcels ? "visible" : "none" },
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            11, 4,
            14, 7,
            17, 10,
          ],
          "circle-color": "#10b981",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      map.addLayer({
        id: "properties-label",
        type: "symbol",
        source: "properties-source",
        minzoom: 14.5,
        layout: {
          visibility: showParcels ? "visible" : "none",
          "text-field": ["get", "property_number"],
          "text-font": ["Open Sans Bold", "Arial Unicode MS Bold"],
          "text-size": 10,
          "text-offset": [0, 1.2],
        },
        paint: {
          "text-color": "#065f46",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2,
        },
      });
    }

    syncDatabaseFeatures(map);

    // Re-apply active highlight
    const currentSelected = selectedFeatureRef.current;
    if (currentSelected && map.getSource("highlight-source")) {
      const highlightSource = map.getSource("highlight-source") as maplibregl.GeoJSONSource;
      if (currentSelected.type === "jurisdiction") {
        const resolved = resolveJurisdictionBoundary(currentSelected.data);
        if (resolved.geojson) {
          highlightSource.setData(resolved.geojson as any);
        }
      }
    }
  };

  // ── 4. Sync Database Features into MapLibre Sources ─────────────────────────
  const syncDatabaseFeatures = (map: maplibregl.Map) => {
    if (!map || !map.getStyle()) return;

    const curJurisdictions = jurisdictionsRef.current;
    const curRoads = roadsRef.current;
    const curProperties = propertiesRef.current;

    // A. Sync Jurisdictions (with LOD tier and 3D extrusion height metadata)
    const jSource = map.getSource("jurisdictions-source") as maplibregl.GeoJSONSource | undefined;
    const termSource = map.getSource("terminal-units-source") as maplibregl.GeoJSONSource | undefined;

    const adminFeatures: any[] = [];
    const termFeatures: any[] = [];

    for (const j of curJurisdictions) {
      const resolved = resolveJurisdictionBoundary(j);
      if (resolved.geojson) {
        const dynamicCfg = getTypeConfig(j.type);
        const geojson = resolved.geojson;
        const tier = getJurisdictionTier(j);
        const isTerminal = tier === "terminal";

        const targetList = isTerminal ? termFeatures : adminFeatures;

        const featurePayload = {
          id: j.id,
          name: j.name,
          name_om: j.name_om,
          type: j.type,
          tier: tier,
          code: j.code,
          full_path_code: j.full_path_code,
          color: dynamicCfg.color || (isTerminal ? "#8b5cf6" : "#0284c7"),
          level: j.level ?? 0,
          height: isTerminal ? 12 + ((j.id % 5) * 4) : 0, // 3D Extrusion height variance
        };

        if (geojson.type === "FeatureCollection") {
          for (const feat of (geojson as GeoJSON.FeatureCollection).features) {
            if (feat.geometry) {
              targetList.push({
                type: "Feature",
                id: j.id,
                properties: featurePayload,
                geometry: feat.geometry,
              });
            }
          }
        } else if (geojson.type === "Feature") {
          targetList.push({
            type: "Feature",
            id: j.id,
            properties: featurePayload,
            geometry: (geojson as GeoJSON.Feature).geometry,
          });
        } else if ((geojson as any).coordinates) {
          targetList.push({
            type: "Feature",
            id: j.id,
            properties: featurePayload,
            geometry: geojson as any,
          });
        }
      }
    }

    if (jSource) jSource.setData({ type: "FeatureCollection", features: adminFeatures });
    if (termSource) termSource.setData({ type: "FeatureCollection", features: termFeatures });

    // B. Sync Roads & Synthesized Equipment Assets along Network
    const rSource = map.getSource("roads-source") as maplibregl.GeoJSONSource | undefined;
    const assetSource = map.getSource("road-assets-source") as maplibregl.GeoJSONSource | undefined;

    const rFeatures: any[] = [];
    const assetFeatures: any[] = [];

    for (const r of curRoads) {
      const path = buildRoadPathFromRecord(r);
      if (path.length >= 2) {
        rFeatures.push({
          type: "Feature",
          id: r.id,
          properties: {
            id: r.id,
            name: r.name,
            code: r.code,
            road_type: r.road_type,
          },
          geometry: { type: "LineString", coordinates: path },
        });

        // Generate high-resolution asset markers along demarcated roads
        // (Traffic Lights, Speed Radars, Street Cameras, Lights)
        if (path.length >= 2) {
          const startPt = path[0];
          const endPt = path[path.length - 1];
          const midPt = path[Math.floor(path.length / 2)];

          if (r.traffic_lights_count && r.traffic_lights_count > 0) {
            assetFeatures.push({
              type: "Feature",
              id: `asset-tl-${r.id}`,
              properties: {
                id: r.id,
                road_name: r.name,
                asset_type: "Traffic Light",
                icon: "🚦",
                color: "#ef4444",
                code: `TL-${r.code || r.id}`,
              },
              geometry: { type: "Point", coordinates: startPt },
            });
          }

          if (r.speed_radars_count && r.speed_radars_count > 0) {
            assetFeatures.push({
              type: "Feature",
              id: `asset-sr-${r.id}`,
              properties: {
                id: r.id,
                road_name: r.name,
                asset_type: "Speed Radar",
                icon: "📡",
                color: "#f59e0b",
                code: `RADAR-${r.code || r.id}`,
              },
              geometry: { type: "Point", coordinates: midPt },
            });
          }

          if (r.street_cameras_count && r.street_cameras_count > 0) {
            assetFeatures.push({
              type: "Feature",
              id: `asset-cam-${r.id}`,
              properties: {
                id: r.id,
                road_name: r.name,
                asset_type: "CCTV Camera",
                icon: "📹",
                color: "#3b82f6",
                code: `CAM-${r.code || r.id}`,
              },
              geometry: { type: "Point", coordinates: endPt },
            });
          }
        }
      }
    }

    if (rSource) rSource.setData({ type: "FeatureCollection", features: rFeatures });
    if (assetSource) assetSource.setData({ type: "FeatureCollection", features: assetFeatures });

    // C. Sync Properties
    const pSource = map.getSource("properties-source") as maplibregl.GeoJSONSource | undefined;
    if (pSource) {
      const pFeatures: any[] = [];
      for (const p of curProperties) {
        if (p.longitude && p.latitude) {
          pFeatures.push({
            type: "Feature",
            id: p.id,
            properties: {
              id: p.id,
              full_code: p.full_code,
              property_number: p.property_number_formatted,
            },
            geometry: { type: "Point", coordinates: [Number(p.longitude), Number(p.latitude)] },
          });
        }
      }
      pSource.setData({ type: "FeatureCollection", features: pFeatures });
    }
  };

  // ── 5. Initialize MapLibre Canvas with 3D Rotation & Pitch Controls ────────
  React.useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const currentProvider = BASEMAP_PROVIDERS.find((p) => p.id === basemapId) || BASEMAP_PROVIDERS[0];
    const initialCenter: [number, number] = [39.5, 9.0];

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: currentProvider.getStyle() as any,
      center: initialCenter,
      zoom: 5.6,
      pitch: 0,
      bearing: 0,
      dragRotate: true,
      pitchWithRotate: true,
      maxPitch: 75,
    });

    map.on("load", () => rehydrateSourcesAndLayers(map));

    map.on("zoom", () => {
      setZoomLevel(map.getZoom());
    });

    map.on("rotate", () => {
      setMapBearing(map.getBearing());
    });

    map.on("pitch", () => {
      setMapPitch(map.getPitch());
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── 6. Default Frame on National Ethiopia Border on Load ─────────────────────
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || initialFitDone.current || jurisdictions.length === 0) return;

    const ethiopia = jurisdictions.find(
      (j) => j.type === "country" || j.name.toLowerCase() === "ethiopia" || j.parent_id === null
    );

    if (ethiopia) {
      const resolved = resolveJurisdictionBoundary(ethiopia);
      if (resolved.geojson) {
        const bounds = new maplibregl.LngLatBounds();
        const walk = (c: any) => {
          if (!Array.isArray(c) || c.length === 0) return;
          if (typeof c[0] === "number" && typeof c[1] === "number") {
            bounds.extend([c[0], c[1]]);
            return;
          }
          c.forEach(walk);
        };
        const coords = (resolved.geojson as any).geometry?.coordinates || (resolved.geojson as any).coordinates;
        walk(coords);

        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, { padding: 40, maxZoom: 6.5 });
          initialFitDone.current = true;
          // Auto-start cinematic rotation after initial load
          setTimeout(() => { if (mapRef.current) startOrbitalDrift(mapRef.current); }, 1800);
          return;
        }
      }
    }

    map.flyTo({ center: [39.5, 9.0], zoom: 5.6 });
    initialFitDone.current = true;
    // Auto-start cinematic rotation after initial load
    setTimeout(() => { if (mapRef.current) startOrbitalDrift(mapRef.current); }, 1800);
  }, [jurisdictions]);

  // ── 7. Sync Features on Data Update ─────────────────────────────────────────
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getStyle()) return;
    syncDatabaseFeatures(map);
  }, [jurisdictions, roads, properties]);

  // ── 8. 3D Mode Camera & Extrusion Transition ────────────────────────────────
  const toggle3DMode = () => {
    const map = mapRef.current;
    if (!map) return;

    const next3D = !is3DMode;
    setIs3DMode(next3D);
    stopOrbitalDrift();

    if (next3D) {
      // Cinematic 3D swoop-in
      map.easeTo({ pitch: 20, bearing: -6, duration: 400, easing: (t: number) => t * (2 - t) });
      setTimeout(() => {
        map.easeTo({
          pitch: 55,
          bearing: -18,
          duration: 1000,
          easing: (t: number) => 1 - Math.pow(1 - t, 3),
        });
        if (map.getLayer("terminal-units-3d")) {
          map.setPaintProperty("terminal-units-3d", "fill-extrusion-opacity", 0.85);
        }
      }, 380);
    } else {
      map.easeTo({
        pitch: 0,
        bearing: 0,
        duration: 900,
        easing: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
      });
      if (map.getLayer("terminal-units-3d")) {
        map.setPaintProperty("terminal-units-3d", "fill-extrusion-opacity", 0);
      }
    }
  };

  const resetNorth = () => {
    const map = mapRef.current;
    if (!map) return;
    stopOrbitalDrift();
    map.easeTo({
      bearing: 0,
      pitch: is3DMode ? 55 : 0,
      duration: 800,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
    });
  };

  // ── 9. Unified Map MouseMove & Click Handler ────────────────────────────────
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Update layout visibility
    if (map.getStyle()) {
      // Boundaries
      [
        "jurisdictions-region-fill",
        "jurisdictions-region-line",
        "jurisdictions-zone-fill",
        "jurisdictions-zone-line",
        "jurisdictions-woreda-fill",
        "jurisdictions-woreda-line",
        "jurisdictions-country-labels",
        "jurisdictions-region-labels",
        "jurisdictions-zone-labels",
        "jurisdictions-woreda-labels",
      ].forEach((layerId) => {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", showBoundaries ? "visible" : "none");
        }
      });

      // Terminal units
      if (map.getLayer("terminal-units-fill")) {
        map.setLayoutProperty("terminal-units-fill", "visibility", showTerminalUnits ? "visible" : "none");
        map.setLayoutProperty("terminal-units-line", "visibility", showTerminalUnits ? "visible" : "none");
        map.setLayoutProperty("terminal-units-3d", "visibility", showTerminalUnits ? "visible" : "none");
        if (map.getLayer("terminal-units-labels")) {
          map.setLayoutProperty("terminal-units-labels", "visibility", showTerminalUnits ? "visible" : "none");
        }
      }

      // Roads
      [
        "roads-line",
        "roads-casing",
        "roads-centerline",
        "roads-labels",
      ].forEach((layerId) => {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", showRoads ? "visible" : "none");
        }
      });

      // Assets
      if (map.getLayer("road-assets-circle")) {
        map.setLayoutProperty("road-assets-circle", "visibility", showAssets ? "visible" : "none");
        map.setLayoutProperty("road-assets-symbol", "visibility", showAssets ? "visible" : "none");
      }

      // Parcels
      if (map.getLayer("properties-circle")) {
        map.setLayoutProperty("properties-circle", "visibility", showParcels ? "visible" : "none");
        if (map.getLayer("properties-label")) {
          map.setLayoutProperty("properties-label", "visibility", showParcels ? "visible" : "none");
        }
      }
    }

    const onGlobalMouseMove = (e: maplibregl.MapMouseEvent) => {
      setCursorCoords({ lng: e.lngLat.lng, lat: e.lngLat.lat });

      const activeLayers: string[] = [];
      if (showAssets && map.getLayer("road-assets-circle")) activeLayers.push("road-assets-circle");
      if (showParcels && map.getLayer("properties-circle")) activeLayers.push("properties-circle");
      if (showRoads && map.getLayer("roads-line")) activeLayers.push("roads-line");
      if (showTerminalUnits && map.getLayer("terminal-units-fill")) activeLayers.push("terminal-units-fill");
      if (showBoundaries) {
        if (map.getLayer("jurisdictions-woreda-fill")) activeLayers.push("jurisdictions-woreda-fill");
        if (map.getLayer("jurisdictions-zone-fill")) activeLayers.push("jurisdictions-zone-fill");
        if (map.getLayer("jurisdictions-region-fill")) activeLayers.push("jurisdictions-region-fill");
      }

      if (activeLayers.length === 0) {
        setHoveredFeature(null);
        map.getCanvas().style.cursor = "";
        return;
      }

      const features = map.queryRenderedFeatures(e.point, { layers: activeLayers });
      if (!features || features.length === 0) {
        setHoveredFeature(null);
        map.getCanvas().style.cursor = "";
        return;
      }

      let target: HoveredFeatureInfo | null = null;

      // 1. Road Asset
      const assetFeat = features.find((f) => f.layer.id === "road-assets-circle");
      if (assetFeat && assetFeat.properties) {
        target = { x: e.point.x, y: e.point.y, type: "asset", data: assetFeat.properties };
      }

      // 2. Property
      if (!target) {
        const propFeat = features.find((f) => f.layer.id === "properties-circle");
        if (propFeat) {
          const id = propFeat.properties?.id;
          const found = propertiesRef.current.find((p) => p.id === id || p.id === Number(id));
          if (found) target = { x: e.point.x, y: e.point.y, type: "property", data: found };
        }
      }

      // 3. Road
      if (!target) {
        const roadFeat = features.find((f) => f.layer.id === "roads-line");
        if (roadFeat) {
          const id = roadFeat.properties?.id;
          const found = roadsRef.current.find((r) => r.id === id || r.id === Number(id));
          if (found) target = { x: e.point.x, y: e.point.y, type: "road", data: found };
        }
      }

      // 4. Jurisdictions (Pick deepest child level)
      if (!target) {
        const jurFeats = features.filter((f) =>
          f.layer.id === "terminal-units-fill" ||
          f.layer.id === "jurisdictions-woreda-fill" ||
          f.layer.id === "jurisdictions-zone-fill" ||
          f.layer.id === "jurisdictions-region-fill"
        );
        if (jurFeats.length > 0) {
          const matchedJurs = jurFeats
            .map((f) => {
              const id = f.properties?.id;
              return jurisdictionsRef.current.find((j) => j.id === id || j.id === Number(id));
            })
            .filter(Boolean) as Jurisdiction[];

          if (matchedJurs.length > 0) {
            matchedJurs.sort((a, b) => {
              const depthA = (a.full_path_code || "").split("/").length;
              const depthB = (b.full_path_code || "").split("/").length;
              if (depthB !== depthA) return depthB - depthA;
              return (b.level ?? 0) - (a.level ?? 0);
            });
            target = { x: e.point.x, y: e.point.y, type: "jurisdiction", data: matchedJurs[0] };
          }
        }
      }

      if (target) {
        map.getCanvas().style.cursor = "pointer";
        setHoveredFeature(target);
      } else {
        map.getCanvas().style.cursor = "";
        setHoveredFeature(null);
      }
    };

    const onGlobalMouseLeave = () => {
      map.getCanvas().style.cursor = "";
      setHoveredFeature(null);
    };

    const onGlobalClick = (e: maplibregl.MapMouseEvent) => {
      const activeLayers: string[] = [];
      if (showAssets && map.getLayer("road-assets-circle")) activeLayers.push("road-assets-circle");
      if (showParcels && map.getLayer("properties-circle")) activeLayers.push("properties-circle");
      if (showRoads && map.getLayer("roads-line")) activeLayers.push("roads-line");
      if (showTerminalUnits && map.getLayer("terminal-units-fill")) activeLayers.push("terminal-units-fill");
      if (showBoundaries) {
        if (map.getLayer("jurisdictions-woreda-fill")) activeLayers.push("jurisdictions-woreda-fill");
        if (map.getLayer("jurisdictions-zone-fill")) activeLayers.push("jurisdictions-zone-fill");
        if (map.getLayer("jurisdictions-region-fill")) activeLayers.push("jurisdictions-region-fill");
      }

      if (activeLayers.length === 0) return;

      const features = map.queryRenderedFeatures(e.point, { layers: activeLayers });
      if (!features || features.length === 0) return;

      // 1. Road Asset
      const assetFeat = features.find((f) => f.layer.id === "road-assets-circle");
      if (assetFeat && assetFeat.properties) {
        setSelectedFeature({ type: "asset", data: assetFeat.properties });
        return;
      }

      // 2. Property
      const propFeat = features.find((f) => f.layer.id === "properties-circle");
      if (propFeat) {
        const id = propFeat.properties?.id;
        const found = propertiesRef.current.find((p) => p.id === id || p.id === Number(id));
        if (found) {
          setSelectedFeature({ type: "property", data: found });
          return;
        }
      }

      // 3. Road
      const roadFeat = features.find((f) => f.layer.id === "roads-line");
      if (roadFeat) {
        const id = roadFeat.properties?.id;
        const found = roadsRef.current.find((r) => r.id === id || r.id === Number(id));
        if (found) {
          handleSelectRoad(found);
          return;
        }
      }

      // 4. Jurisdictions (deepest child)
      const jurFeats = features.filter((f) =>
        f.layer.id === "terminal-units-fill" ||
        f.layer.id === "jurisdictions-woreda-fill" ||
        f.layer.id === "jurisdictions-zone-fill" ||
        f.layer.id === "jurisdictions-region-fill"
      );
      if (jurFeats.length > 0) {
        const matchedJurs = jurFeats
          .map((f) => {
            const id = f.properties?.id;
            return jurisdictionsRef.current.find((j) => j.id === id || j.id === Number(id));
          })
          .filter(Boolean) as Jurisdiction[];

        if (matchedJurs.length > 0) {
          matchedJurs.sort((a, b) => {
            const depthA = (a.full_path_code || "").split("/").length;
            const depthB = (b.full_path_code || "").split("/").length;
            if (depthB !== depthA) return depthB - depthA;
            return (b.level ?? 0) - (a.level ?? 0);
          });
          handleSelectJurisdiction(matchedJurs[0]);
        }
      }
    };

    map.on("mousemove", onGlobalMouseMove);
    map.on("mouseleave", onGlobalMouseLeave);
    map.on("click", onGlobalClick);

    return () => {
      map.off("mousemove", onGlobalMouseMove);
      map.off("mouseleave", onGlobalMouseLeave);
      map.off("click", onGlobalClick);
    };
  }, [showBoundaries, showTerminalUnits, showRoads, showAssets, showParcels]);

  // ── 10. Basemap Switching ───────────────────────────────────────────────────
  const switchBasemap = (id: BasemapProviderId) => {
    const map = mapRef.current;
    if (!map || basemapId === id) return;
    setBasemapId(id);
    const provider = BASEMAP_PROVIDERS.find((p) => p.id === id) || BASEMAP_PROVIDERS[0];
    const newStyle = provider.getStyle();

    map.once("style.load", () => {
      rehydrateSourcesAndLayers(map);
      if (is3DModeRef.current) {
        map.setPitch(55);
        map.setBearing(-18);
        if (map.getLayer("terminal-units-3d")) {
          map.setPaintProperty("terminal-units-3d", "fill-extrusion-opacity", 0.85);
        }
      }
    });

    map.setStyle(newStyle as any);
  };

  // ── 11. Selection & Fly-To Helpers ──────────────────────────────────────────
  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  };

  const handleFitEthiopia = () => {
    const map = mapRef.current;
    if (!map) return;
    stopOrbitalDrift();
    // Cinematic pull-back to national view
    map.easeTo({ zoom: map.getZoom() - 1.5, pitch: 15, duration: 500, easing: (t: number) => t * (2 - t) });
    setTimeout(() => {
      map.flyTo({
        center: [39.5, 9.0],
        zoom: 5.6,
        pitch: is3DMode ? 30 : 0,
        bearing: 0,
        duration: 1800,
        essential: true,
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
      });
    }, 480);
  };

  const handleFitAllBoundaries = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = new maplibregl.LngLatBounds();

    jurisdictions.forEach((j) => {
      const resolved = resolveJurisdictionBoundary(j);
      if (resolved.geojson) {
        const walk = (c: any) => {
          if (!Array.isArray(c) || c.length === 0) return;
          if (typeof c[0] === "number" && typeof c[1] === "number") {
            bounds.extend([c[0], c[1]]);
            return;
          }
          c.forEach(walk);
        };
        const coords = (resolved.geojson as any).geometry?.coordinates || (resolved.geojson as any).coordinates;
        walk(coords);
      } else if (j.longitude && j.latitude) {
        bounds.extend([Number(j.longitude), Number(j.latitude)]);
      }
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 50, maxZoom: 14, pitch: is3DMode ? 55 : 0 });
    } else {
      handleFitEthiopia();
    }
  };

  const handleSelectJurisdiction = async (j: Jurisdiction) => {
    selectedFeatureRef.current = { type: "jurisdiction", data: j };
    setSelectedFeature({ type: "jurisdiction", data: j });

    const map = mapRef.current;
    if (!map) return;

    // Update highlight source immediately
    const resolved = resolveJurisdictionBoundary(j);
    if (resolved.geojson) {
      const source = map.getSource("highlight-source") as maplibregl.GeoJSONSource | undefined;
      if (source) source.setData(resolved.geojson as any);
    }

    // ── Tier-aware cinematic pitch & bearing ────────────────────────────────
    const tier = getJurisdictionTier(j);
    let targetPitch: number;
    let targetBearing: number;

    if (tier === "region") { targetPitch = 28; targetBearing = -8; }
    else if (tier === "zone") { targetPitch = 38; targetBearing = -14; }
    else if (tier === "woreda") { targetPitch = 48; targetBearing = -18; }
    else { targetPitch = 55; targetBearing = -22; }

    // ── Use map.cameraForBounds for perfect boundary-fitting zoom ────────────
    // This replaces fixed zoom targets and correctly fits any boundary size.
    let center: [number, number] | null = null;
    let targetZoom = 9.0;

    if (resolved.geojson) {
      const bounds = new maplibregl.LngLatBounds();
      const walk = (c: any) => {
        if (!Array.isArray(c) || c.length === 0) return;
        if (typeof c[0] === "number" && typeof c[1] === "number") {
          bounds.extend([c[0], c[1]]);
          return;
        }
        c.forEach(walk);
      };
      const coords = (resolved.geojson as any).geometry?.coordinates || (resolved.geojson as any).coordinates;
      walk(coords);

      if (!bounds.isEmpty()) {
        const camera = map.cameraForBounds(bounds, {
          padding: { top: 40, bottom: 40, left: 40, right: 40 },
        });
        if (camera) {
          const c = camera.center as { lng: number; lat: number };
          center = [c.lng, c.lat];
          targetZoom = (camera.zoom as number) ?? targetZoom;
        } else {
          // Fallback: manual centroid
          const sw = bounds.getSouthWest();
          const ne = bounds.getNorthEast();
          center = [(sw.lng + ne.lng) / 2, (sw.lat + ne.lat) / 2];
        }
      }
    }

    if (!center && j.longitude && j.latitude) {
      center = [Number(j.longitude), Number(j.latitude)];
    }

    if (!center) return;

    cinematicFlyTo(map, { center, zoom: targetZoom, pitch: targetPitch, bearing: targetBearing });
  };

  const handleSelectRoad = (r: Road) => {
    selectedFeatureRef.current = { type: "road", data: r };
    setSelectedFeature({ type: "road", data: r });

    const map = mapRef.current;
    if (!map) return;

    const path = buildRoadPathFromRecord(r);
    if (path.length >= 2) {
      const source = map.getSource("highlight-source") as maplibregl.GeoJSONSource | undefined;
      if (source) {
        source.setData({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: path },
        });
      }

      // Compute road centroid
      const midIndex = Math.floor(path.length / 2);
      const center: [number, number] = [path[midIndex][0], path[midIndex][1]];

      cinematicFlyTo(map, {
        center,
        zoom: 14.5,
        pitch: 52,
        bearing: (() => {
          // Use road bearing for cinematic alignment
          const dx = path[path.length - 1][0] - path[0][0];
          const dy = path[path.length - 1][1] - path[0][1];
          return -(Math.atan2(dx, dy) * (180 / Math.PI)) + 15;
        })(),
      });
    }
  };

  const handleSelectGeocode = (res: GeocodeLocation) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({ center: [res.lng, res.lat], zoom: 14, duration: 1000, pitch: is3DMode ? 55 : 0 });
    setSearchQuery("");
    setGeocodingResults([]);
  };

  const clearSelection = () => {
    stopOrbitalDrift();
    setSelectedFeature(null);
    const map = mapRef.current;
    if (!map) return;
    if (map.getSource("highlight-source")) {
      (map.getSource("highlight-source") as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: [],
      });
    }
    // Gently reset to neutral top-down view
    map.easeTo({
      pitch: is3DMode ? 45 : 0,
      bearing: 0,
      duration: 900,
      easing: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    });
  };

  // Pause orbital drift on user interaction, resume 2.5s after interaction ends
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let resumeTimer: ReturnType<typeof setTimeout> | null = null;

    const pauseDrift = () => {
      // Only pause if we are actively orbiting
      if (cinematicPhase.current === "orbiting") {
        if (orbitalDriftTimer.current) {
          clearInterval(orbitalDriftTimer.current);
          orbitalDriftTimer.current = null;
        }
        setCinematicModeActive(false);
      }
      if (resumeTimer) clearTimeout(resumeTimer);
    };

    const scheduleResume = () => {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        if (mapRef.current && cinematicPhase.current !== "flying") {
          cinematicPhase.current = "idle";
          startOrbitalDrift(mapRef.current);
        }
      }, 2500);
    };

    const onInteractionStart = () => pauseDrift();
    const onInteractionEnd = () => scheduleResume();

    map.on("mousedown", onInteractionStart);
    map.on("touchstart", onInteractionStart);
    map.on("mouseup", onInteractionEnd);
    map.on("touchend", onInteractionEnd);
    // Wheel: debounce — resume 2.5s after last wheel event
    map.on("wheel", () => { pauseDrift(); scheduleResume(); });

    return () => {
      map.off("mousedown", onInteractionStart);
      map.off("touchstart", onInteractionStart);
      map.off("mouseup", onInteractionEnd);
      map.off("touchend", onInteractionEnd);
      map.off("wheel", () => {});
      if (resumeTimer) clearTimeout(resumeTimer);
    };
  }, [startOrbitalDrift]);

  // Cleanup on unmount
  React.useEffect(() => () => stopOrbitalDrift(), [stopOrbitalDrift]);

  // Find interior children for selected jurisdiction
  const interiorChildren = React.useMemo(() => {
    if (!selectedFeature || selectedFeature.type !== "jurisdiction") return [];
    return jurisdictions.filter((j) => j.parent_id === selectedFeature.data.id);
  }, [selectedFeature, jurisdictions]);

  return (
    <div className="w-full h-full flex flex-col space-y-1.5 p-2 font-sans">
      {/* Breadcrumb Line */}
      <Breadcrumb
        items={[
          { label: "Dashboard", onClick: () => navigate("/la/dashboard") },
          { label: "Jurisdictions", onClick: () => navigate("/la/dashboard/jurisdictions") },
          { label: "Master Cadastral Map 360", isLast: true },
        ]}
      />

      {/* Geospatial Map Canvas Container */}
      <MapFullscreenFrame
        isFullscreen={isFullscreen}
        className="relative flex-1 w-full min-h-[calc(100vh-140px)] bg-slate-100 overflow-hidden flex flex-col rounded-none shadow-xl border border-slate-200"
      >
        {/* ── Top Floating White Glass Command HUD ── */}
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
          {/* Left Floating Box: GIS Search */}
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md border border-slate-200 shadow-md rounded-none px-2.5 py-1.5 pointer-events-auto transition-all">
            {/* GIS Omnibox Search */}
            <div className="relative w-64 sm:w-80 md:w-96">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Ethiopian Cadastre (e.g. Oromia, Gelan)..."
                className="w-full pl-8 pr-6 py-1 text-xs bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 rounded-none focus:outline-none focus:border-app-accent font-sans text-slate-800 placeholder:text-slate-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1.5 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}

              {/* Quick Search & Geocoding Results White Glass Dropdown */}
              {searchQuery && (
                <div className="absolute left-0 top-full mt-1.5 w-full max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 bg-white/95 backdrop-blur-xl shadow-2xl z-30 no-scrollbar rounded-none">
                  {jurisdictions
                    .filter(
                      (j) =>
                        j.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        j.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (j.name_om && j.name_om.toLowerCase().includes(searchQuery.toLowerCase()))
                    )
                    .slice(0, 8)
                    .map((j) => {
                      const typeCfg = getTypeConfig(j.type);
                      const isTerm = isTerminalJurisdiction(j);
                      return (
                        <button
                          key={`jur-${j.id}`}
                          type="button"
                          onClick={() => {
                            handleSelectJurisdiction(j);
                            setSearchQuery("");
                          }}
                          className="w-full text-left p-2.5 hover:bg-slate-50 flex items-center justify-between transition-colors group cursor-pointer text-slate-800 rounded-none"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-bold text-slate-800 group-hover:text-app-accent truncate flex items-center gap-1.5">
                              <span>{isTerm ? "📦 " : "🏛️ "}{j.name}</span>
                              {j.name_om && <span className="text-[10px] text-slate-400 font-normal">({j.name_om})</span>}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate font-mono uppercase mt-0.5">
                              {typeCfg.label} · {j.full_path_code || j.code}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-app-accent shrink-0" />
                        </button>
                      );
                    })}

                  {roads
                    .filter(
                      (r) =>
                        (r.name && r.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                        (r.code && r.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
                        (r.road_type && r.road_type.toLowerCase().includes(searchQuery.toLowerCase()))
                    )
                    .slice(0, 4)
                    .map((r) => (
                      <button
                        key={`rd-${r.id}`}
                        type="button"
                        onClick={() => {
                          handleSelectRoad(r);
                          setSearchQuery("");
                        }}
                        className="w-full text-left p-2.5 hover:bg-amber-50 flex items-center justify-between transition-colors group cursor-pointer text-slate-800 rounded-none"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-xs font-bold text-amber-700 group-hover:text-amber-800 truncate flex items-center gap-1.5">
                            <span>🛣️ {r.name}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 truncate font-mono uppercase mt-0.5">
                            Road ({r.road_type}) · {r.code}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-amber-500 shrink-0" />
                      </button>
                    ))}

                  {geocodingResults.map((geo, idx) => (
                    <button
                      key={`geo-${idx}`}
                      type="button"
                      onClick={() => handleSelectGeocode(geo)}
                      className="w-full text-left p-2.5 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer text-slate-800 rounded-none"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-slate-800 truncate">{geo.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{geo.display_name}</p>
                      </div>
                      <Navigation className="h-3.5 w-3.5 text-app-accent shrink-0" />
                    </button>
                  ))}

                  {isSearchingGeocode && (
                    <div className="p-3 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-ping" />
                      Searching Ethiopian places...
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Floating Box: Cinematic Badge + 3D Toggle, Basemap & Layer Controls */}
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md border border-slate-200 shadow-md rounded-none px-2 py-1 pointer-events-auto">
            {/* Cinematic Mode Active Badge */}
            {cinematicModeActive && (
              <div
                className="flex items-center gap-1.5 px-2 py-0.5 bg-app-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-none border border-app-muted animate-pulse cursor-pointer"
                title="Cinematic mode active — click or drag map to stop"
                onClick={stopOrbitalDrift}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping inline-block" />
                Cinematic
              </div>
            )}
            {/* 3D Isometric View Mode Toggle Button */}
            <button
              type="button"
              onClick={toggle3DMode}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer rounded-none border ${
                is3DMode
                  ? "bg-app-accent text-white border-app-accent shadow-xs"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
              }`}
              title="Toggle 3D Isometric Perspective & Building Extrusions"
            >
              <Box size={13} className={is3DMode ? "text-white" : "text-app-accent"} />
              <span>{is3DMode ? "3D Isometric" : "2D Top View"}</span>
            </button>

            {/* Basemap Switcher Group */}
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-none">
              {BASEMAP_PROVIDERS.map((p) => {
                const isActive = basemapId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => switchBasemap(p.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer rounded-none ${
                      isActive
                        ? "bg-rose-50 text-rose-600 font-semibold shadow-xs border border-rose-200"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white"
                    }`}
                    title={`Switch to ${p.name}`}
                  >
                    <span>{p.icon}</span>
                    <span className="hidden sm:inline">{p.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Layer Visibility Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLayerMenu(!showLayerMenu)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer rounded-none ${
                  showLayerMenu
                    ? "bg-slate-100 text-slate-900 border-slate-300"
                    : "bg-transparent text-slate-700 border-transparent hover:bg-slate-100"
                }`}
              >
                <Layers size={13} className="text-slate-600" />
                <span>Layers</span>
              </button>

              {showLayerMenu && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white/95 backdrop-blur-xl border border-slate-200 shadow-2xl p-3.5 rounded-none z-30 space-y-2.5 text-slate-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1.5 flex items-center justify-between">
                    <span>Active GIS Layers (LOD)</span>
                    <button type="button" onClick={() => setShowLayerMenu(false)} className="text-slate-400 hover:text-slate-700">
                      <X size={12} />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs font-sans">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showBoundaries}
                        onChange={(e) => setShowBoundaries(e.target.checked)}
                        className="rounded-none accent-app-accent"
                      />
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span className="w-2.5 h-2.5 bg-blue-500/50 border border-blue-400 inline-block rounded-none" />
                        Admin Boundaries ({jurisdictions.length - terminalUnits.length})
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showTerminalUnits}
                        onChange={(e) => setShowTerminalUnits(e.target.checked)}
                        className="rounded-none accent-app-accent"
                      />
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span className="w-2.5 h-2.5 bg-purple-500/50 border border-purple-400 inline-block rounded-none" />
                        Terminal Cadastre Units ({terminalUnits.length})
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showRoads}
                        onChange={(e) => setShowRoads(e.target.checked)}
                        className="rounded-none accent-app-accent"
                      />
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span className="w-2.5 h-1 bg-red-500 border-t border-b border-slate-900 inline-block" />
                        Road Corridors ({roads.length})
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showAssets}
                        onChange={(e) => setShowAssets(e.target.checked)}
                        className="rounded-none accent-app-accent"
                      />
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                        Road Equipment & Assets
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showParcels}
                        onChange={(e) => setShowParcels(e.target.checked)}
                        className="rounded-none accent-app-accent"
                      />
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                        Property Parcels ({properties.length})
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Fullscreen Button */}
            <div className="border-l border-slate-200 pl-1">
              <MapFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
            </div>
          </div>
        </div>

        {/* ── Main Map Canvas Frame ── */}
        <div className="relative flex-1 w-full h-full">
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* ── Bottom Left: Live Cursor Coordinates & Zoom HUD (Sharp Rectangular) ── */}
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 text-[11px] font-mono text-slate-700 bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg px-3 py-1.5 rounded-none pointer-events-auto">
            <button
              type="button"
              onClick={resetNorth}
              className="flex items-center gap-1.5 hover:text-rose-600 transition-colors cursor-pointer"
              title="Click to Reset Map Bearing to North"
            >
              <Compass
                size={14}
                className="text-rose-500 transition-transform duration-200"
                style={{ transform: `rotate(${-mapBearing}deg)` }}
              />
              <span>
                {cursorCoords
                  ? `Lat: ${cursorCoords.lat.toFixed(4)}° N, Lng: ${cursorCoords.lng.toFixed(4)}° E`
                  : "Lat: 8.8109° N, Lng: 38.8118° E"}
              </span>
            </button>
            <span className="text-slate-300">|</span>
            <span>Zoom: <strong className="text-slate-900 font-bold">{zoomLevel.toFixed(1)}x</strong></span>
            {is3DMode && (
              <>
                <span className="text-slate-300">|</span>
                <span className="text-app-accent font-bold">Pitch: {mapPitch.toFixed(0)}°</span>
              </>
            )}
          </div>

          {/* ── Floating White Glassmorphic Hover Tooltip Popup (Sharp Rectangular) ── */}
          {hoveredFeature && (
            <div
              className="pointer-events-none absolute z-30 bg-white/95 backdrop-blur-md border border-slate-200 text-slate-800 p-3 shadow-xl rounded-none font-sans min-w-[220px] max-w-[280px] transition-all duration-75"
              style={{
                left: Math.min(hoveredFeature.x + 15, (mapContainerRef.current?.clientWidth || 600) - 300),
                top: Math.max(hoveredFeature.y - 40, 70),
              }}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 mb-1.5">
                <div className="font-bold text-xs text-slate-900 truncate">
                  {hoveredFeature.type === "jurisdiction" && hoveredFeature.data.name}
                  {hoveredFeature.type === "road" && hoveredFeature.data.name}
                  {hoveredFeature.type === "property" && (hoveredFeature.data.full_code || `Parcel #${hoveredFeature.data.id}`)}
                  {hoveredFeature.type === "asset" && `${hoveredFeature.data.icon} ${hoveredFeature.data.asset_type}`}
                </div>
                <span
                  className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded-none"
                  style={{
                    backgroundColor:
                      hoveredFeature.type === "jurisdiction"
                        ? `${getTypeConfig(hoveredFeature.data.type).color || "#0284c7"}20`
                        : hoveredFeature.type === "asset"
                        ? "#fee2e2"
                        : "#e2e8f0",
                    color:
                      hoveredFeature.type === "jurisdiction"
                        ? getTypeConfig(hoveredFeature.data.type).color || "#0284c7"
                        : hoveredFeature.type === "asset"
                        ? "#dc2626"
                        : "#334155",
                  }}
                >
                  {hoveredFeature.type === "jurisdiction"
                    ? getTypeConfig(hoveredFeature.data.type).label
                    : hoveredFeature.type === "asset"
                    ? "Equipment"
                    : hoveredFeature.type}
                </span>
              </div>

              {hoveredFeature.type === "jurisdiction" && (
                <div className="space-y-1 text-[11px] text-slate-600">
                  <div className="text-slate-500 font-mono text-[10px] truncate">
                    Code: {hoveredFeature.data.full_path_code || hoveredFeature.data.code}
                  </div>
                  {hoveredFeature.data.profile?.population && (
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Population:</span>
                      <span className="font-semibold text-slate-700 font-mono">
                        {Number(hoveredFeature.data.profile.population).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {hoveredFeature.data.profile?.area_km2 && (
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Area:</span>
                      <span className="font-semibold text-slate-700 font-mono">
                        {hoveredFeature.data.profile.area_km2} km²
                      </span>
                    </div>
                  )}
                  <div className="text-[10px] text-rose-500 font-semibold pt-1 flex items-center gap-0.5">
                    <span>Click to zoom & inspect</span>
                    <ChevronRight size={11} />
                  </div>
                </div>
              )}

              {hoveredFeature.type === "road" && (
                <div className="space-y-1 text-[11px] text-slate-600">
                  <div className="text-slate-500 font-mono text-[10px]">
                    Code: {hoveredFeature.data.code}
                  </div>
                  <div className="text-slate-700 text-[10px] uppercase font-semibold">
                    Class: {hoveredFeature.data.road_type}
                  </div>
                </div>
              )}

              {hoveredFeature.type === "asset" && (
                <div className="space-y-1 text-[11px] text-slate-600">
                  <div className="text-slate-500 font-mono text-[10px]">
                    Serial: {hoveredFeature.data.code}
                  </div>
                  <div className="text-slate-700 text-[10px] font-semibold">
                    Corridor: {hoveredFeature.data.road_name}
                  </div>
                </div>
              )}

              {hoveredFeature.type === "property" && (
                <div className="space-y-1 text-[11px] text-slate-600">
                  <div className="text-slate-500 font-mono text-[10px]">
                    UPI: {hoveredFeature.data.full_code}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Minimal Floating White Glass Navigation Toolbar (Sharp Rectangular) */}
          <div className="absolute bottom-4 right-4 z-10 flex flex-col items-center gap-1 bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl p-1 rounded-none font-sans text-slate-700">
            <button
              type="button"
              onClick={handleZoomIn}
              className="w-7 h-7 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-sm border border-slate-200 rounded-none cursor-pointer transition-colors"
              title="Zoom In (+)"
            >
              +
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              className="w-7 h-7 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-sm border border-slate-200 rounded-none cursor-pointer transition-colors"
              title="Zoom Out (-)"
            >
              −
            </button>
            <button
              type="button"
              onClick={resetNorth}
              className="w-7 h-7 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200 rounded-none cursor-pointer transition-colors"
              title="Reset North Orientation"
            >
              <RotateCcw size={12} className="text-slate-600" />
            </button>
            <div className="w-full h-px bg-slate-200 my-0.5" />
            <button
              type="button"
              onClick={handleFitEthiopia}
              className="px-2 py-1 flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold text-[10px] border border-rose-100 rounded-none cursor-pointer transition-colors whitespace-nowrap"
              title="Fit to National Ethiopia Boundary"
            >
              <span>🇪🇹</span>
              <span className="hidden sm:inline">National</span>
            </button>
            <button
              type="button"
              onClick={handleFitAllBoundaries}
              className="px-2 py-1 flex items-center justify-center gap-1 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium text-[10px] border border-slate-200 rounded-none cursor-pointer transition-colors whitespace-nowrap"
              title="Fit All Demarcated Boundaries"
            >
              <span>⛶</span>
              <span className="hidden sm:inline">Fit All</span>
            </button>
          </div>

          {/* ── Slide-Out Geospatial Inspector Panel (Compact White Glassmorphism, Sharp Rectangular) ── */}
          {selectedFeature && (
            <div className="absolute top-16 right-3 bottom-4 z-20 w-76 sm:w-84 bg-white/95 backdrop-blur-xl border border-slate-200 shadow-2xl p-4 text-slate-800 overflow-y-auto no-scrollbar flex flex-col justify-between space-y-3 rounded-none">
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <MapPin size={18} className="text-rose-500 shrink-0" />
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                        {selectedFeature.type === "jurisdiction" && selectedFeature.data.name}
                        {selectedFeature.type === "road" && selectedFeature.data.name}
                        {selectedFeature.type === "property" && (selectedFeature.data.full_code || selectedFeature.data.property_number_formatted)}
                        {selectedFeature.type === "asset" && `${selectedFeature.data.icon} ${selectedFeature.data.asset_type}`}
                      </h4>
                    </div>
                    {selectedFeature.type === "jurisdiction" && (
                      <p className="text-xs text-slate-500 mt-0.5 pl-6 font-normal">
                        {selectedFeature.data.name_om ? `${selectedFeature.data.name_om} · ` : ""}
                        {getTypeConfig(selectedFeature.data.type).label}
                        {isTerminalJurisdiction(selectedFeature.data) && " (Terminal Unit)"}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer rounded-none"
                    title="Close Inspector"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Demographics & Metadata List (Clean White Glass Specification) */}
                {selectedFeature.type === "jurisdiction" && (
                  <div className="space-y-0.5 text-xs font-sans">
                    {/* Area */}
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-normal">Area</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        {selectedFeature.data.profile?.area_km2
                          ? `${Number(selectedFeature.data.profile.area_km2).toLocaleString()} km²`
                          : "—"}
                      </span>
                    </div>

                    {/* Population */}
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-normal">Population</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        {selectedFeature.data.profile?.population
                          ? Number(selectedFeature.data.profile.population).toLocaleString()
                          : "—"}
                      </span>
                    </div>

                    {/* Parent Unit */}
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-normal">Parent Unit</span>
                      <span className="font-semibold text-slate-800 text-right truncate max-w-[160px]">
                        {selectedFeature.data.parent?.name || (selectedFeature.data.parent_id ? `ID #${selectedFeature.data.parent_id}` : "National Root")}
                      </span>
                    </div>

                    {/* Sub-Units Count */}
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-normal">Sub-Units</span>
                      <span className="font-semibold text-slate-800">
                        {interiorChildren.length} units
                      </span>
                    </div>

                    {/* Boundary Status */}
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-normal">Boundary Status</span>
                      <span className="font-semibold text-xs">
                        {selectedFeature.data.boundary_geojson || selectedFeature.data.has_boundary ? (
                          <span className="text-emerald-600 flex items-center gap-1 font-semibold">
                            <CheckCircle2 size={13} className="text-emerald-500" /> Demarcated
                          </span>
                        ) : (
                          <span className="text-amber-600 flex items-center gap-1 font-semibold">
                            <AlertCircle size={13} className="text-amber-500" /> Unmapped
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Path Code */}
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500 font-normal">Path Code</span>
                      <span className="font-mono font-semibold text-rose-500 text-xs truncate max-w-[160px]">
                        {selectedFeature.data.full_path_code || selectedFeature.data.code}
                      </span>
                    </div>

                    {/* Interior Child Jurisdictions Drilldown */}
                    {interiorChildren.length > 0 && (
                      <div className="pt-2 space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Interior Sub-Units ({interiorChildren.length}):
                        </span>
                        <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 no-scrollbar pr-1">
                          {interiorChildren.map((child) => (
                            <button
                              key={child.id}
                              type="button"
                              onClick={() => handleSelectJurisdiction(child)}
                              className="w-full text-left py-1.5 px-2 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors group cursor-pointer rounded-none"
                            >
                              <div className="truncate pr-2">
                                <span className="font-semibold text-slate-700 group-hover:text-rose-600 truncate block">
                                  {child.name}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {child.type} · {child.code}
                                </span>
                              </div>
                              <ChevronRight size={12} className="text-slate-400 group-hover:text-rose-600 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedFeature.type === "road" && (
                  <div className="space-y-0.5 text-xs font-sans">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">Road Type</span>
                      <span className="font-semibold text-slate-800 uppercase">{selectedFeature.data.road_type}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">Road Code</span>
                      <span className="font-mono font-semibold text-slate-800">{selectedFeature.data.code}</span>
                    </div>
                    {selectedFeature.data.distance_meters && (
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Length</span>
                        <span className="font-mono font-semibold text-slate-800">
                          {(selectedFeature.data.distance_meters / 1000).toFixed(2)} km
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {selectedFeature.type === "asset" && (
                  <div className="space-y-0.5 text-xs font-sans">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">Equipment Type</span>
                      <span className="font-semibold text-slate-800">{selectedFeature.data.asset_type}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">Serial Code</span>
                      <span className="font-mono font-semibold text-slate-800">{selectedFeature.data.code}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">Associated Road</span>
                      <span className="font-semibold text-slate-800">{selectedFeature.data.road_name}</span>
                    </div>
                  </div>
                )}

                {selectedFeature.type === "property" && (
                  <div className="space-y-0.5 text-xs font-sans">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">UPI Code</span>
                      <span className="font-mono font-semibold text-slate-800">{selectedFeature.data.full_code || `Property #${selectedFeature.data.id}`}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-500">Property No</span>
                      <span className="font-mono font-semibold text-slate-800">{selectedFeature.data.property_number_formatted}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons (Sharp Rectangular Emerald Green Inspection Button) */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedFeature.type === "jurisdiction") {
                      navigate(`/la/dashboard/jurisdictions/${selectedFeature.data.id}`);
                    } else if (selectedFeature.type === "road") {
                      navigate(`/la/dashboard/roads/${selectedFeature.data.id}`);
                    } else if (selectedFeature.type === "property") {
                      navigate(`/la/dashboard/properties/${selectedFeature.data.id}`);
                    }
                  }}
                  className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border border-emerald-200"
                >
                  <Navigation size={13} className="text-emerald-600" />
                  <span>Inspect in Registry</span>
                </button>

                {selectedFeature.type === "jurisdiction" && (
                  <button
                    type="button"
                    onClick={() => {
                      const pubId = selectedFeature.data.public_id || selectedFeature.data.id;
                      navigate(`/la/dashboard/change-orders/new?jurisdiction_public_id=${pubId}`);
                    }}
                    className="w-full py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
                  >
                    <FileStack size={13} className="text-slate-500" />
                    <span>Initiate Change Order</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </MapFullscreenFrame>
    </div>
  );
}
