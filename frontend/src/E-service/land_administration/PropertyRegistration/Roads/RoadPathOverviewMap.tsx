/**
 * RoadPathOverviewMap.tsx
 *
 * Dedicated overview map for road detail pages powered by SpatialMapEngine.
 * Defaults to Streets / Gebeta / Satellite with full provider selection.
 */
import * as React from "react";
import { AlertCircle, Navigation2, Route } from "lucide-react";
import { SpatialMapEngine } from "@/components/gis";
import type { Road } from "@/api/roads";
import { buildRoadPathFromRecord, roadHasMapGeometry } from "@/lib/roadGeometry";

interface Props {
  road: Road;
  onEdit?: () => void;
}

export default function RoadPathOverviewMap({ road, onEdit }: Props) {
  const path = React.useMemo(() => buildRoadPathFromRecord(road), [road]);
  const hasPath = roadHasMapGeometry(road);
  const center: [number, number] = path[0] ?? [38.7578, 8.9806];

  const distanceLabel =
    road.distance_meters != null
      ? road.distance_meters >= 1000
        ? `${(road.distance_meters / 1000).toFixed(2)} km`
        : `${Math.round(road.distance_meters)} m`
      : null;

  return (
    <div className="bg-white border border-app-muted/30 shadow-xs rounded-none overflow-hidden">
      {/* Header Bar */}
      <div className="px-6 py-4 border-b border-[#edf2f4] flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="w-[3.5px] h-4 bg-app-dark" />
          <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
            Road Centerline Path ({road.name})
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-bold text-slate-500">
          {distanceLabel && (
            <span className="inline-flex items-center gap-1">
              <Navigation2 size={11} className="text-app-accent" />
              {distanceLabel}
            </span>
          )}
          {road.direction && (
            <span className="inline-flex items-center gap-1 capitalize">
              <Route size={11} className="text-app-accent" />
              {road.direction}
            </span>
          )}
          {hasPath && <span className="font-mono text-slate-400">{path.length} vertices</span>}
        </div>
      </div>

      {!hasPath ? (
        <div className="px-6 py-8 flex flex-col items-center justify-center text-center gap-3 bg-slate-50 border-t border-[#edf2f4]">
          <AlertCircle size={22} className="text-amber-500" />
          <p className="text-[12px] font-bold text-app-dark">No path traced yet</p>
          <p className="text-[11px] text-slate-500 max-w-md leading-relaxed">
            This road has no traced geometry on the map. Use <strong>Edit Road</strong> to draw the
            centerline route.
          </p>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="mt-1 px-4 py-1.5 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark cursor-pointer rounded-none"
            >
              Edit Road Path
            </button>
          )}
        </div>
      ) : (
        <div className="relative">
          <SpatialMapEngine
            context="road-detail"
            initialCenter={center}
            initialZoom={14}
            mode="view"
            valueGeoJson={{
              type: "Feature",
              geometry: { type: "LineString", coordinates: path },
              properties: { name: road.name, code: road.code },
            }}
            canonicalRoads={[road]}
            height="h-[380px]"
          />
        </div>
      )}
    </div>
  );
}
