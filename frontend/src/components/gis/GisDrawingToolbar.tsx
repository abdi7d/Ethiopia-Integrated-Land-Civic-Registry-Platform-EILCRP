/**
 * GisDrawingToolbar.tsx
 *
 * Professional GIS Drawing & Geometry Editor Suite.
 * Supports:
 *   - Pointer / Select mode
 *   - Polygon tool (click-to-draft vertices)
 *   - Freehand polygon tool (drag trace)
 *   - Rectangle tool (2-point bounding box)
 *   - Circle / Buffer tool (center + radius)
 *   - Polyline / Road LineString tool
 *   - Marker / Point tool (GPS & landmarks)
 *   - Snapping toggle (magnetic snap to parent & siblings)
 *   - History controls (Undo, Redo, Clear, Complete)
 */
import * as React from "react";
import {
  MousePointer2,
  Pentagon,
  PenTool,
  Square,
  Circle,
  Route,
  MapPin,
  Magnet,
  Undo2,
  Redo2,
  Trash2,
  CheckCircle2,
  Scissors,
  Split,
  Maximize2
} from "lucide-react";

export type DrawingToolMode =
  | "select"
  | "polygon"
  | "freehand"
  | "rectangle"
  | "circle"
  | "polyline"
  | "point";

interface Props {
  activeMode: DrawingToolMode;
  onModeChange: (mode: DrawingToolMode) => void;
  allowedModes?: DrawingToolMode[];
  snappingEnabled: boolean;
  onToggleSnapping: () => void;
  vertexCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onComplete: () => void;
  className?: string;
}

export default function GisDrawingToolbar({
  activeMode,
  onModeChange,
  allowedModes = ["select", "polygon", "freehand", "rectangle", "circle", "polyline", "point"],
  snappingEnabled,
  onToggleSnapping,
  vertexCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  onComplete,
  className = "",
}: Props) {
  const tools: Array<{ id: DrawingToolMode; label: string; icon: React.ElementType; shortcut?: string }> = [
    { id: "select", label: "Select / Edit", icon: MousePointer2 },
    { id: "polygon", label: "Polygon", icon: Pentagon },
    { id: "freehand", label: "Freehand Trace", icon: PenTool },
    { id: "rectangle", label: "Rectangle", icon: Square },
    { id: "circle", label: "Circle / Buffer", icon: Circle },
    { id: "polyline", label: "Road Polyline", icon: Route },
    { id: "point", label: "Point / Marker", icon: MapPin },
  ];

  const visibleTools = tools.filter((t) => allowedModes.includes(t.id));

  return (
    <div className={`flex flex-wrap items-center gap-1 bg-white/95 backdrop-blur-md border border-slate-300 shadow-lg p-1.5 rounded-none ${className}`}>
      {/* 1. Geometry Drawing Tool Buttons */}
      <div className="flex items-center space-x-0.5 border-r border-slate-200 pr-1.5 mr-1">
        {visibleTools.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeMode === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onModeChange(tool.id)}
              title={tool.label}
              className={`p-1.5 text-xs font-bold transition-all rounded-none flex items-center gap-1 cursor-pointer ${
                isActive
                  ? "bg-app-dark text-white shadow-xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Icon size={14} />
              <span className="hidden xl:inline text-[10.5px] font-sans">{tool.label}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Snapping Toggle Button */}
      <button
        type="button"
        onClick={onToggleSnapping}
        title={snappingEnabled ? "Snapping Enabled (Click to Disable)" : "Snapping Disabled (Click to Enable)"}
        className={`px-2 py-1 text-xs font-bold transition-all rounded-none flex items-center gap-1.5 border cursor-pointer ${
          snappingEnabled
            ? "bg-emerald-600 text-white border-emerald-700"
            : "bg-white text-slate-500 border-slate-200 hover:bg-slate-100"
        }`}
      >
        <Magnet size={13} className={snappingEnabled ? "animate-pulse" : ""} />
        <span className="text-[10px] uppercase tracking-wider font-mono">
          {snappingEnabled ? "Snap ON" : "Snap OFF"}
        </span>
      </button>

      {/* 3. Undo / Redo / Clear Actions */}
      <div className="flex items-center space-x-0.5 pl-1 border-l border-slate-200 ml-1">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo last vertex"
          className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <Undo2 size={13} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo vertex"
          className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <Redo2 size={13} />
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={vertexCount === 0}
          title="Clear all drawn points"
          className="p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <Trash2 size={13} />
        </button>
      </div>

      {/* 4. Complete / Finish Polygon Button */}
      {vertexCount >= 2 && (
        <button
          type="button"
          onClick={onComplete}
          className="ml-auto px-3 py-1 bg-app-accent hover:bg-app-accent-dark text-white text-[10.5px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer shadow-xs rounded-none"
        >
          <CheckCircle2 size={13} />
          <span>Complete ({vertexCount} pts)</span>
        </button>
      )}
    </div>
  );
}
