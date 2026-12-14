/**
 * LocationPicker.tsx
 *
 * Universal 4-in-1 Location & GIS Boundary Input Component.
 * Integrates directly with the unified SpatialMapEngine:
 *   1. 🔍 National Catalog Selector (Instant search & assignment from HDX COD-AB 2026 dataset).
 *   2. 📁 Multi-Format GIS Uploader (.geojson, .json, .kml, .kmz, .shp in zip).
 *   3. ✏️ Interactive Multi-Mode GIS Sketcher (Polygon, Freehand, Rectangle, Snapping, Sibling Overlap checks).
 *   4. 📍 Coordinate Pin & High-Accuracy GPS ("Share My Location").
 */
import React from "react";
import {
  MapPin, Navigation, AlertCircle, CheckCircle2,
  Pencil, Trash2, Undo2, Layers, Search, Upload, Crosshair, X, Loader2
} from "lucide-react";
import toast from "react-hot-toast";
import { SpatialMapEngine } from "@/components/gis";
import { getGeoJsonCentroid } from "@/lib/jurisdictionBoundary";
import BoundaryCatalogSelector from "./BoundaryCatalogSelector";
import GeoJsonUploader from "./GeoJsonUploader";

interface Props {
  lat?: string | null;
  lng?: string | null;
  onLocationChange: (lat: number | null, lng: number | null) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onBoundaryChange?: (geojson: Record<string, any> | null, provenance?: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  boundaryGeojson?: Record<string, any> | null;
  /** Parent jurisdiction boundary overlay (shown as reference guide). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parentBoundaryGeojson?: Record<string, any> | GeoJSON.Feature | GeoJSON.FeatureCollection | null;
  parentBoundaryName?: string;
  siblingBoundaries?: Array<{ id: number; name: string; type?: string; color?: string; geojson: any }>;
}

type Tab = "catalog" | "upload" | "sketch" | "point";

const DEFAULT_LNG = 38.7578;
const DEFAULT_LAT = 8.9806;

export default function LocationPicker({
  lat,
  lng,
  onLocationChange,
  onBoundaryChange,
  boundaryGeojson,
  parentBoundaryGeojson,
  parentBoundaryName,
  siblingBoundaries = [],
}: Props) {
  const [activeTab, setActiveTab] = React.useState<Tab>("catalog");
  const [gpsLoading, setGpsLoading] = React.useState(false);

  const currentLat = lat ? parseFloat(lat) : null;
  const currentLng = lng ? parseFloat(lng) : null;

  // ── High-Accuracy GPS Location ──────────────────────────────────────────────
  const handleGpsLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        onLocationChange(latitude, longitude);
        setGpsLoading(false);
        toast.success(`GPS Location locked (±${Math.round(accuracy)}m accuracy)`);
      },
      (err) => {
        setGpsLoading(false);
        toast.error(`GPS Error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-3 bg-white border border-slate-300 p-4 rounded-none shadow-xs font-sans">
      {/* 4-in-1 Mode Selection Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2.5 bg-slate-50 p-1.5 rounded-none">
        <button
          type="button"
          onClick={() => setActiveTab("catalog")}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-none transition-all cursor-pointer ${
            activeTab === "catalog"
              ? "bg-app-dark text-white shadow-xs"
              : "text-slate-600 hover:text-app-dark hover:bg-slate-200"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>1. National Catalog (HDX 2026)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("upload")}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-none transition-all cursor-pointer ${
            activeTab === "upload"
              ? "bg-app-dark text-white shadow-xs"
              : "text-slate-600 hover:text-app-dark hover:bg-slate-200"
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>2. File Upload / Converter</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("sketch")}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-none transition-all cursor-pointer ${
            activeTab === "sketch"
              ? "bg-app-dark text-white shadow-xs"
              : "text-slate-600 hover:text-app-dark hover:bg-slate-200"
          }`}
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>3. GIS Drawing Suite</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("point")}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-none transition-all cursor-pointer ${
            activeTab === "point"
              ? "bg-app-dark text-white shadow-xs"
              : "text-slate-600 hover:text-app-dark hover:bg-slate-200"
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>4. Pin / GPS</span>
        </button>

        {/* GPS Quick Action */}
        <button
          type="button"
          onClick={handleGpsLocation}
          disabled={gpsLoading}
          className="ml-auto flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white border border-slate-300 text-app-dark hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <Navigation className={`h-3 w-3 text-app-accent ${gpsLoading ? "animate-spin" : ""}`} />
          <span>{gpsLoading ? "Locating..." : "Share My GPS"}</span>
        </button>
      </div>

      {/* Tab 1: Catalog Selector */}
      {activeTab === "catalog" && (
        <BoundaryCatalogSelector
          onSelect={(feat) => {
            onBoundaryChange?.(feat.geometry, feat.provenance);
            if (feat.geometry) {
              const centroid = getGeoJsonCentroid(feat.geometry);
              if (centroid) onLocationChange(centroid.lat, centroid.lng);
            }
            toast.success(`Assigned boundary from national catalog: "${feat.name}"`);
          }}
        />
      )}

      {/* Tab 2: GIS File Uploader */}
      {activeTab === "upload" && (
        <div className="space-y-2">
          <GeoJsonUploader
            value={boundaryGeojson}
            onChange={(geojson) => {
              onBoundaryChange?.(geojson, {
                source_dataset_name: "Manual File Upload",
                source_administrative_level: "Municipal Cadastre",
              });
              if (geojson) {
                const centroid = getGeoJsonCentroid(geojson);
                if (centroid) onLocationChange(centroid.lat, centroid.lng);
              }
            }}
          />
        </div>
      )}

      {/* Shared GIS Map Engine */}
      <div className="relative">
        {parentBoundaryName && (
          <div className="mb-1.5 px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center gap-2">
            <span className="h-2 w-2 bg-blue-600 rounded-full animate-pulse" />
            <span>Parent Boundary Reference: <strong>{parentBoundaryName}</strong></span>
          </div>
        )}

        <SpatialMapEngine
          context="location-picker"
          initialCenter={[currentLng ?? DEFAULT_LNG, currentLat ?? DEFAULT_LAT]}
          initialZoom={currentLat ? 13 : 11}
          mode={activeTab === "sketch" ? "draw-polygon" : activeTab === "point" ? "draw-point" : "view"}
          valueGeoJson={boundaryGeojson}
          parentBoundaryGeoJson={parentBoundaryGeojson}
          siblingBoundaries={siblingBoundaries}
          onChangeGeoJson={(geojson) => {
            if (activeTab === "point" && geojson?.type === "Point") {
              onLocationChange(geojson.coordinates[1], geojson.coordinates[0]);
            } else if (activeTab === "sketch" && geojson?.type === "Polygon") {
              onBoundaryChange?.(geojson, {
                source_dataset_name: "Interactive GIS Drawing Suite",
                source_administrative_level: "Draft Survey",
              });
              const centroid = getGeoJsonCentroid(geojson);
              if (centroid) onLocationChange(centroid.lat, centroid.lng);
            }
          }}
          height="h-[440px]"
        />
      </div>

      {/* Coordinate & Boundary Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 text-xs font-mono">
        <div className="flex items-center gap-4">
          <span>Lat: <strong className="text-app-dark">{currentLat ? currentLat.toFixed(6) : "—"}</strong></span>
          <span>Lng: <strong className="text-app-dark">{currentLng ? currentLng.toFixed(6) : "—"}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === "sketch" && (
            <span className="text-[11px] font-sans font-bold text-app-accent">
              ✏️ Use the GIS drawing toolbar to draft boundaries with snapping and topology checks.
            </span>
          )}
          <span className="text-[10px] text-app-muted">
            {boundaryGeojson ? "✅ Boundary Attached" : "⚠️ No Boundary Defined"}
          </span>
        </div>
      </div>
    </div>
  );
}
