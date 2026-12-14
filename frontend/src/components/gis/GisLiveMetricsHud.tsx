/**
 * GisLiveMetricsHud.tsx
 *
 * Real-time floating Heads-Up Display (HUD) for live spatial topology metrics,
 * sibling overlap detection, touching neighbor analysis, and area/length metrics.
 */
import * as React from "react";
import {
  ShieldCheck,
  AlertTriangle,
  Users,
  Compass,
  Maximize2,
  Hash,
  CheckCircle2,
  XCircle,
  Footprints
} from "lucide-react";
import type { TopologyValidationResult } from "./GisTopologyEngine";

interface Props {
  metrics: TopologyValidationResult;
  cursorCoord?: [number, number] | null; // [lng, lat]
  mode?: "polygon" | "line" | "point";
  className?: string;
}

export default function GisLiveMetricsHud({
  metrics,
  cursorCoord,
  mode = "polygon",
  className = "",
}: Props) {
  return (
    <div className={`bg-white/95 backdrop-blur-md border border-slate-300 shadow-xl p-2.5 rounded-none font-sans text-xs space-y-2 ${className}`}>
      {/* 1. Header & Live Topology Status */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 gap-2">
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${metrics.isValid ? "bg-emerald-500" : "bg-amber-500"}`} />
          <span className="font-bold text-app-dark uppercase tracking-wider text-[10px]">
            {mode === "line" ? "Road Line Topology" : "Boundary Topology"}
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {metrics.vertexCount} {metrics.vertexCount === 1 ? "vertex" : "vertices"}
        </span>
      </div>

      {/* 2. Parent Containment & Sibling Overlap Indicators */}
      {mode === "polygon" && (
        <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
          {/* Inside Parent */}
          <div className="p-1.5 bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-slate-500">Inside Parent:</span>
            {metrics.isInsideParent ? (
              <span className="font-bold text-emerald-600 flex items-center gap-0.5">
                <CheckCircle2 size={11} /> Covered
              </span>
            ) : (
              <span className="font-bold text-red-600 flex items-center gap-0.5">
                <XCircle size={11} /> Outside
              </span>
            )}
          </div>

          {/* Sibling Overlap */}
          <div className="p-1.5 bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-slate-500">Overlap:</span>
            {!metrics.hasSiblingOverlap ? (
              <span className="font-bold text-emerald-600 flex items-center gap-0.5">
                <CheckCircle2 size={11} /> None
              </span>
            ) : (
              <span className="font-bold text-red-600 flex items-center gap-0.5" title={metrics.overlappingSiblings.join(", ")}>
                <AlertTriangle size={11} /> Conflict
              </span>
            )}
          </div>
        </div>
      )}

      {/* 3. Live Touching Spatial Neighbors */}
      {mode === "polygon" && metrics.touchingNeighbors.length > 0 && (
        <div className="p-1.5 bg-blue-50/70 border border-blue-200/80 text-[10.5px] space-y-1">
          <div className="flex items-center justify-between text-blue-900 font-bold">
            <span className="flex items-center gap-1">
              <Users size={11} /> Touching Neighbors ({metrics.touchingNeighbors.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {metrics.touchingNeighbors.map((n, idx) => (
              <span
                key={idx}
                className="px-1.5 py-0.5 bg-white border border-blue-200 text-blue-800 text-[9.5px] font-medium"
              >
                {n.name} {n.sharedLengthMeters ? `(${n.sharedLengthMeters}m)` : "(Point)"}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 4. Measurements (Area & Length / Perimeter) */}
      <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
        {mode === "polygon" && (
          <div className="p-1.5 bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block text-[9.5px]">Area</span>
            <span className="font-mono font-bold text-app-dark">
              {metrics.areaKm2 >= 1
                ? `${metrics.areaKm2} km²`
                : `${metrics.areaM2.toLocaleString()} m²`}
            </span>
          </div>
        )}

        <div className="p-1.5 bg-slate-50 border border-slate-200">
          <span className="text-slate-500 block text-[9.5px]">
            {mode === "line" ? "Total Length" : "Perimeter"}
          </span>
          <span className="font-mono font-bold text-app-dark">
            {metrics.perimeterMeters >= 1000
              ? `${(metrics.perimeterMeters / 1000).toFixed(2)} km`
              : `${metrics.perimeterMeters} m`}
          </span>
        </div>
      </div>

      {/* 5. Live Cursor Coordinates */}
      {cursorCoord && (
        <div className="pt-1 border-t border-slate-200 flex items-center justify-between text-[9.5px] font-mono text-slate-400">
          <span>Lat: {cursorCoord[1].toFixed(6)}°</span>
          <span>Lng: {cursorCoord[0].toFixed(6)}°</span>
        </div>
      )}
    </div>
  );
}
