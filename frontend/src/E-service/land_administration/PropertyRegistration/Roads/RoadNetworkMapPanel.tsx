/**
 * RoadNetworkMapPanel.tsx
 *
 * Full Interactive Road Network Overview Map & Explorer.
 * Features:
 *  - High-performance SpatialMapEngine with 4 basemaps and canonical road centerlines.
 *  - Right-side Interactive Road Explorer with real-time search, classification filters, and metrics.
 *  - Click-to-Focus interaction: selecting any road in the list immediately zooms the camera,
 *    highlights the centerline route with terminal markers (Start/End), and displays full attributes.
 *  - Strict AGENTS.md compliance: rounded-none, CSS theme tokens, left-to-right alignment.
 */
import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Search, ArrowRight, RefreshCcw, ChevronRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Road, RoadType } from "@/api/roads";
import { SpatialMapEngine, type SpatialMapEngineMarker } from "@/components/gis";
import { buildRoadPathFromRecord, roadHasMapGeometry } from "@/lib/roadGeometry";
import { useRoadTypes, useRoadTypeConfig } from "@/hooks/useRoadTypes";
import JurisdictionBoundaryOverlays from "./JurisdictionBoundaryOverlays";
import AnimatedRoadIcon from "@/components/common/AnimatedRoadIcon";

interface Props {
  roads: Road[];
  isOpen: boolean;
  onClose: () => void;
  isLoading?: boolean;
}

export default function RoadNetworkMapPanel({ roads, isOpen, onClose, isLoading }: Props) {
  const navigate = useNavigate();
  const [selectedRoadId, setSelectedRoadId] = React.useState<number | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [isRightPanelOpen, setIsRightPanelOpen] = React.useState(true);

  // Dynamic map camera — updates when a road is selected
  const [mapCenter, setMapCenter] = React.useState<[number, number]>([38.7578, 8.9806]);
  const [mapZoom, setMapZoom] = React.useState<number>(12);

  const { data: roadTypes = [] } = useRoadTypes();
  const { getConfig: getRoadTypeConfig } = useRoadTypeConfig(roadTypes);

  // Selected Road instance
  const selectedRoad = React.useMemo(() => {
    if (!selectedRoadId) return null;
    return roads.find((r) => r.id === selectedRoadId) || null;
  }, [selectedRoadId, roads]);

  // Selected road geometry path & terminal markers
  const selectedPath = React.useMemo(() => {
    if (!selectedRoad) return [];
    return buildRoadPathFromRecord(selectedRoad);
  }, [selectedRoad]);

  // Fly the map to the selected road whenever it changes
  React.useEffect(() => {
    if (!selectedPath || selectedPath.length === 0) return;

    // Compute bounding box of the path
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    for (const [lng, lat] of selectedPath) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }

    // Center = midpoint of bounding box
    const centerLng = (minLng + maxLng) / 2;
    const centerLat = (minLat + maxLat) / 2;

    // Estimate zoom from bounding box extent
    const lngSpan = maxLng - minLng;
    const latSpan = maxLat - minLat;
    const maxSpan = Math.max(lngSpan, latSpan);
    let zoom = 15;
    if (maxSpan > 0.5) zoom = 11;
    else if (maxSpan > 0.2) zoom = 12;
    else if (maxSpan > 0.05) zoom = 13;
    else if (maxSpan > 0.01) zoom = 14;
    else zoom = 15;

    setMapCenter([centerLng, centerLat]);
    setMapZoom(zoom);
  }, [selectedPath]);

  const selectedMarkers: SpatialMapEngineMarker[] = React.useMemo(() => {
    if (!selectedRoad || selectedPath.length < 2) return [];
    const start = selectedPath[0];
    const end = selectedPath[selectedPath.length - 1];
    return [
      {
        id: `start-${selectedRoad.id}`,
        position: start,
        label: `Start: ${selectedRoad.code || "Point A"}`,
        color: "#16a34a", // Emerald
      },
      {
        id: `end-${selectedRoad.id}`,
        position: end,
        label: `End: ${selectedRoad.code || "Point B"}`,
        color: "#c1121f", // Crimson
      },
    ];
  }, [selectedRoad, selectedPath]);

  // Filtered roads list for the right-side explorer
  const filteredRoads = React.useMemo(() => {
    return roads.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        (r.code && r.code.toLowerCase().includes(q)) ||
        r.road_type.toLowerCase().includes(q) ||
        (r.jurisdiction?.name && r.jurisdiction.name.toLowerCase().includes(q));

      const matchesType = typeFilter === "all" || r.road_type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [roads, searchQuery, typeFilter]);

  // Network statistics
  const stats = React.useMemo(() => {
    const totalDistMeters = roads.reduce((sum, r) => sum + (r.distance_meters || 0), 0);
    const withGeoCount = roads.filter((r) => roadHasMapGeometry(r)).length;
    return {
      totalCount: roads.length,
      withGeometry: withGeoCount,
      totalKm: (totalDistMeters / 1000).toFixed(1),
    };
  }, [roads]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 600 }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.25 }}
        className="overflow-hidden border border-slate-300 bg-white mb-4 rounded-none shadow-md font-sans"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-app-dark text-white shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AnimatedRoadIcon size={18} className="text-app-light" />
              <span className="text-xs font-black uppercase tracking-wider font-display text-white">
                Interactive Road Network & Corridor Explorer
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300">
              <span>
                {stats.totalCount} Roads ({stats.totalKm} km)
              </span>
              <span className="text-white/30">•</span>
              <span>
                {stats.withGeometry}/{stats.totalCount} Digitized
              </span>
            </div>
            {isLoading && (
              <span className="text-[10px] font-semibold text-slate-300 flex items-center gap-1 animate-pulse">
                <RefreshCcw size={11} className="animate-spin" /> Synchronizing spatial centerlines...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRightPanelOpen((v) => !v)}
              className="px-2.5 py-1 text-[10.5px] font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors uppercase tracking-wider cursor-pointer"
            >
              {isRightPanelOpen ? "Hide Road Explorer" : "Show Road Explorer"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close Road Network Map"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* 2-Column Map & Right-Side Road List Layout */}
        <div className="flex w-full h-[552px] relative overflow-hidden bg-slate-900">
          {/* Main Map Canvas (Left / Center) */}
          <div className="flex-1 h-full relative min-w-0">
            <SpatialMapEngine
              context="road-detail"
              initialCenter={mapCenter}
              initialZoom={mapZoom}
              mode="view"
              showCanonicalLayers={true}
              canonicalRoads={roads}
              routePoints={selectedPath}
              routeColor={
                selectedRoad
                  ? getRoadTypeConfig(selectedRoad.road_type).color || "#c1121f"
                  : "#c1121f"
              }
              routeWidth={5}
              markers={selectedMarkers}
              onSelectFeature={(feat) => {
                if (feat?.id) {
                  setSelectedRoadId(Number(feat.id));
                }
              }}
              height="h-[552px]"
            />

            {/* Jurisdiction Boundary Overlays Overlay inside Map */}
            <JurisdictionBoundaryOverlays />

            {/* Selected Road Floating Quick HUD (Bottom-Left) */}
            {selectedRoad && (
              <div className="absolute bottom-4 left-4 z-20 w-80 bg-white/95 backdrop-blur-md border border-slate-300 shadow-xl p-3 space-y-2 rounded-none animate-fadeIn">
                <div className="flex items-start justify-between border-b border-slate-200 pb-2">
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-app-accent block">
                      Active Focused Road Corridor
                    </span>
                    <h4 className="text-xs font-bold text-app-dark leading-tight">{selectedRoad.name}</h4>
                    <span className="text-[10px] font-mono text-app-muted uppercase">
                      Code: {selectedRoad.code || "N/A"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRoadId(null)}
                    className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>

                <div className="space-y-1.5 py-1.5 border-t border-slate-100 text-[11px]">
                  <div className="flex items-baseline gap-2">
                    <span className="w-24 shrink-0 text-app-muted font-bold uppercase text-[9.5px]">Classification:</span>
                    <span className="font-bold uppercase" style={{ color: getRoadTypeConfig(selectedRoad.road_type).color || "inherit" }}>
                      {getRoadTypeConfig(selectedRoad.road_type).label}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="w-24 shrink-0 text-app-muted font-bold uppercase text-[9.5px]">Length:</span>
                    <span className="font-mono font-bold text-app-dark">
                      {selectedRoad.distance_meters
                        ? selectedRoad.distance_meters >= 1000
                          ? `${(selectedRoad.distance_meters / 1000).toFixed(2)} km`
                          : `${selectedRoad.distance_meters} m`
                        : "—"}
                    </span>
                  </div>
                  {selectedRoad.parent_road && (
                    <div className="flex items-baseline gap-2">
                      <span className="w-24 shrink-0 text-app-muted font-bold uppercase text-[9.5px]">Parent Corridor:</span>
                      <span className="font-bold text-app-dark">{selectedRoad.parent_road.name}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/la/dashboard/roads/${selectedRoad.id}`)}
                    className="flex-1 py-1.5 bg-app-dark hover:bg-app-accent text-white text-[10.5px] font-bold flex items-center justify-center gap-1.5 transition-colors uppercase tracking-wider rounded-none cursor-pointer"
                  >
                    <span>Inspect Full Profile</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right-Side Interactive Road List & Search Panel */}
          {isRightPanelOpen && (
            <div className="w-80 md:w-96 flex flex-col bg-white border-l border-slate-300 h-full shrink-0 z-10 font-sans shadow-lg">
              {/* Explorer Search & Filter Header */}
              <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-app-dark flex items-center gap-1.5">
                    <AnimatedRoadIcon size={14} className="text-app-accent" />
                    <span>Roads Directory ({filteredRoads.length})</span>
                  </span>
                  <span className="text-[10px] text-app-muted font-mono">
                    Click to Focus on Map
                  </span>
                </div>

                {/* Search Bar */}
                <div className="relative w-full">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search road name, code, woreda..."
                    className="w-full pl-7 pr-7 py-1.5 text-xs bg-white border border-slate-300 text-app-dark placeholder-slate-400 focus:outline-hidden focus:border-app-dark rounded-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Classification Filter Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setTypeFilter("all")}
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-none transition-colors whitespace-nowrap cursor-pointer ${
                      typeFilter === "all"
                        ? "bg-app-dark text-white"
                        : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    All ({roads.length})
                  </button>
                  {roadTypes.map((rt) => {
                    const count = roads.filter((r) => r.road_type === rt.code).length;
                    return (
                      <button
                        key={rt.code}
                        type="button"
                        onClick={() => setTypeFilter(rt.code)}
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-none transition-colors whitespace-nowrap cursor-pointer ${
                          typeFilter === rt.code
                            ? "bg-app-dark text-white"
                            : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {rt.label || rt.code} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Roads List */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
                {filteredRoads.length === 0 ? (
                  <div className="p-8 text-center space-y-2 text-slate-500">
                    <AnimatedRoadIcon size={28} className="mx-auto text-slate-400" />
                    <p className="text-xs font-bold text-slate-600">No matching roads found</p>
                    <p className="text-[11px] text-slate-400">
                      {searchQuery ? "Try clearing your search query" : "No roads registered in this scope."}
                    </p>
                  </div>
                ) : (
                  filteredRoads.map((road) => {
                    const isSelected = selectedRoadId === road.id;
                    const typeCfg = getRoadTypeConfig(road.road_type);
                    const hasGeo = roadHasMapGeometry(road);

                    return (
                      <div
                        key={road.id}
                        onClick={() => {
                          setSelectedRoadId(road.id);
                        }}
                        className={`p-3 transition-all cursor-pointer text-left ${
                          isSelected
                            ? "bg-slate-100 border-l-[3.5px] border-app-muted"
                            : "bg-white hover:bg-slate-50 border-l-[3.5px] border-transparent"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
                                style={{ color: typeCfg.color || "#0f172a" }}
                              >
                                {typeCfg.label}
                              </span>
                              {road.code && (
                                <span className="text-[10px] font-mono text-slate-500 font-semibold">
                                  {road.code}
                                </span>
                              )}
                              {!hasGeo && (
                                <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wide">
                                  No Polyline
                                </span>
                              )}
                            </div>

                            <h4 className={`text-xs ${isSelected ? "font-bold text-app-dark" : "font-medium text-slate-800"} truncate`}>
                              {road.name}
                            </h4>

                            {road.parent_road && (
                              <p className="text-[10px] text-slate-500 truncate">
                                ↳ Branch of: <span className="text-slate-700 font-semibold">{road.parent_road.name}</span>
                              </p>
                            )}

                            {road.jurisdiction && (
                              <p className="text-[10px] text-slate-500 truncate">
                                {road.jurisdiction.name}
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0 space-y-1">
                            <span className="text-[10px] font-mono font-bold text-slate-700 block">
                              {road.distance_meters
                                ? road.distance_meters >= 1000
                                  ? `${(road.distance_meters / 1000).toFixed(1)} km`
                                  : `${road.distance_meters} m`
                                : "—"}
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/la/dashboard/roads/${road.id}`);
                              }}
                              className="px-1.5 py-0.5 text-[9px] font-bold bg-slate-100 hover:bg-app-dark hover:text-white text-slate-700 border border-slate-300 transition-colors uppercase tracking-wider flex items-center gap-0.5 ml-auto"
                            >
                              <span>View</span>
                              <ChevronRight size={10} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
