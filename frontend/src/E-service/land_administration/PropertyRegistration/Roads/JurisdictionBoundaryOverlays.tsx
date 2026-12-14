import * as React from "react";
import { RefreshCcw, Layers } from "lucide-react";
import { MapFitBounds, MapMarker, MapPolygon } from "@/components/ui/map";
import { useJurisdictions } from "@/hooks/useJurisdictions";
import { useJurisdictionTypes } from "@/hooks/useJurisdictionTypes";
import { resolveJurisdictionBoundary, collectBoundaryFitGeoJsons } from "@/lib/jurisdictionBoundary";
import type { Jurisdiction } from "@/api/jurisdictions";

const TYPE_COLORS: Record<string, { fill: string; stroke: string; opacity: number }> = {
  country: { fill: "#64748b", stroke: "#334155", opacity: 0.04 },
  region: { fill: "#64748b", stroke: "#334155", opacity: 0.06 },
  chartered_city: { fill: "#0284c7", stroke: "#0369a1", opacity: 0.08 },
  city: { fill: "#0284c7", stroke: "#0369a1", opacity: 0.08 },
  sub_city: { fill: "#0284c7", stroke: "#0c4a6e", opacity: 0.12 },
  zone: { fill: "#0284c7", stroke: "#0c4a6e", opacity: 0.10 },
  woreda: { fill: "#3b82f6", stroke: "#1d4ed8", opacity: 0.18 },
  sector_zone: { fill: "#10b981", stroke: "#047857", opacity: 0.18 },
  kebele: { fill: "#8b5cf6", stroke: "#6d28d9", opacity: 0.22 },
  got: { fill: "#ec4899", stroke: "#be185d", opacity: 0.24 },
  garee: { fill: "#f59e0b", stroke: "#b45309", opacity: 0.24 },
  blokii: { fill: "#f97316", stroke: "#c2410c", opacity: 0.28 },
  block: { fill: "#f97316", stroke: "#c2410c", opacity: 0.28 },
};

interface Props {
  /** Optional selected jurisdiction ID (highlighted) */
  jurisdictionId?: number;
  /** When true, fits map to combined boundaries on initial load */
  fitEnabled?: boolean;
  /** Show legend overlay */
  showLegend?: boolean;
  /** Extra geometries to include in bounding box */
  additionalFitGeojsons?: Array<GeoJSON.Feature | GeoJSON.FeatureCollection>;
}

export default function JurisdictionBoundaryOverlays({
  jurisdictionId,
  fitEnabled = false,
  showLegend = true,
  additionalFitGeojsons = [],
}: Props) {
  const { data: jurisdictionsRes, isLoading } = useJurisdictions({
    all: true,
    per_page: 500,
  });

  const jurisdictions: Jurisdiction[] = jurisdictionsRes?.data || [];
  const hasFittedOnceRef = React.useRef(false);

  // Extract resolved boundaries and centroid points for all jurisdictions
  const resolvedList = React.useMemo(() => {
    return jurisdictions.map((j) => {
      const boundary = resolveJurisdictionBoundary(j);
      const colorScheme = TYPE_COLORS[j.type] || { fill: "#0284c7", stroke: "#0369a1", opacity: 0.16 };
      
      let centroid = boundary.point;
      if (!centroid) {
        const lat = Number(j.latitude ?? j.profile?.centroid_lat);
        const lng = Number(j.longitude ?? j.profile?.centroid_lng);
        if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0 && lng !== 0) {
          centroid = { lat, lng };
        }
      }

      return {
        jurisdiction: j,
        boundary,
        colorScheme,
        centroid,
        isSelected: jurisdictionId != null && j.id === jurisdictionId,
      };
    }).filter((item) => item.boundary.source !== "none" || item.centroid != null);
  }, [jurisdictions, jurisdictionId]);

  const fitGeojsons = React.useMemo(() => {
    const geos = collectBoundaryFitGeoJsons(resolvedList.map((item) => item.boundary));
    if (additionalFitGeojsons.length > 0) geos.push(...additionalFitGeojsons);
    return geos;
  }, [resolvedList, additionalFitGeojsons]);

  return (
    <>
      {/* Auto-fit map camera to Gelan/jurisdictions bounds ONCE */}
      {fitGeojsons.length > 0 && (
        <MapFitBounds
          geojsons={fitGeojsons}
          enabled={fitEnabled && !hasFittedOnceRef.current}
          padding={90}
          maxZoom={13}
        />
      )}

      {/* Render all Jurisdiction Boundary Polygons */}
      {resolvedList.map(({ jurisdiction: j, boundary, colorScheme, isSelected }) => {
        const fill = isSelected ? "#22d3ee" : colorScheme.fill;
        const stroke = isSelected ? "#0891b2" : colorScheme.stroke;
        const opacity = isSelected ? 0.35 : colorScheme.opacity;
        const strokeWidth = isSelected ? 3.5 : 2;

        if (boundary.geojson) {
          return (
            <MapPolygon
              key={`jur-poly-geo-${j.id}`}
              geojson={boundary.geojson}
              color={fill}
              opacity={opacity}
              strokeColor={stroke}
              strokeWidth={strokeWidth}
              fit={false}
            />
          );
        }

        if (boundary.wkt) {
          return (
            <MapPolygon
              key={`jur-poly-wkt-${j.id}`}
              wkt={boundary.wkt}
              color={fill}
              opacity={opacity}
              strokeColor={stroke}
              strokeWidth={strokeWidth}
              fit={false}
            />
          );
        }

        return null;
      })}

      {/* Render Jurisdiction Name Labels / Badges Directly On Map */}
      {resolvedList.map(({ jurisdiction: j, centroid, isSelected }) => {
        if (!centroid) return null;

        const isSubCityOrWoreda = j.type === "sub_city" || j.type === "woreda" || j.type === "city";

        return (
          <MapMarker
            key={`jur-label-${j.id}`}
            position={[centroid.lng, centroid.lat]}
            icon="pin"
            color="transparent"
            size={0}
          >
            <div
              className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-md flex items-center gap-1.5 whitespace-nowrap pointer-events-none rounded-none border ${
                isSelected
                  ? "bg-app-accent text-white border-white scale-110 z-30"
                  : isSubCityOrWoreda
                  ? "bg-app-dark/95 text-white border-slate-400/50 z-20"
                  : "bg-white/95 text-app-dark border-slate-300 z-10"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-none shrink-0 ${
                  isSelected
                    ? "bg-white"
                    : isSubCityOrWoreda
                    ? "bg-cyan-400"
                    : "bg-app-accent"
                }`}
              />
              <span className="font-extrabold">{j.name}</span>
              {j.code && (
                <span className="font-mono text-[9px] opacity-80 border-l border-current/30 pl-1">
                  {j.code}
                </span>
              )}
            </div>
          </MapMarker>
        );
      })}

      {/* Map Boundary Legend Overlay */}
      {showLegend && (
        <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1.5 max-w-[280px]">
          {isLoading && (
            <div className="bg-app-dark text-white px-3 py-1.5 text-[11px] font-bold shadow-md flex items-center gap-2 rounded-none border border-app-muted/30">
              <RefreshCcw size={12} className="animate-spin text-app-accent" />
              Loading published jurisdiction boundaries...
            </div>
          )}
          {!isLoading && resolvedList.length > 0 && (
            <div className="bg-white/95 backdrop-blur-xs border border-slate-300 px-3 py-1.5 text-[10.5px] font-bold shadow-md flex items-center gap-2 rounded-none text-app-dark">
              <Layers size={13} className="text-app-accent shrink-0" />
              <span>{resolvedList.length} Active Jurisdiction Boundaries Loaded</span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
