/**
 * JurisdictionMapPanel.tsx
 *
 * Dedicated Spatial Viewer Panel for Jurisdiction Detail pages.
 * Powered by the central SpatialMapEngine with full basemap selection
 * and temporal boundary version timeline selector.
 */
import * as React from "react";
import { Layers, MapPin, Eye, EyeOff, AlertCircle, History, Calendar } from "lucide-react";
import type { Jurisdiction } from "@/api/jurisdictions";
import { jurisdictionApi } from "@/api/jurisdictions";
import { useJurisdictionBoundaryVersions } from "@/hooks/useJurisdictions";
import { SpatialMapEngine } from "@/components/gis";
import { resolveJurisdictionBoundary } from "@/lib/jurisdictionBoundary";

interface Props {
  jurisdiction: Jurisdiction | null;
  onChildSelect?: (j: Jurisdiction) => void;
}

export default function JurisdictionMapPanel({ jurisdiction, onChildSelect }: Props) {
  const [children, setChildren] = React.useState<Jurisdiction[]>([]);
  const [showChildren, setShowChildren] = React.useState(true);
  const [selectedVersionId, setSelectedVersionId] = React.useState<string>("current");

  // Fetch boundary versions
  const { data: boundaryVersions } = useJurisdictionBoundaryVersions(jurisdiction?.id);

  // Fetch children sub-jurisdictions
  React.useEffect(() => {
    if (!jurisdiction?.id) {
      setChildren([]);
      return;
    }
    jurisdictionApi
      .getChildren(jurisdiction.id)
      .then(setChildren)
      .catch(() => setChildren([]));
  }, [jurisdiction?.id]);

  if (!jurisdiction) return null;

  // Determine which GeoJSON to display (selected historical version or current live geometry)
  const currentResolved = resolveJurisdictionBoundary(jurisdiction);
  let activeGeoJson: any = currentResolved.geojson;
  let activeVersionInfo: string | null = null;

  if (selectedVersionId !== "current" && boundaryVersions && boundaryVersions.length > 0) {
    const foundVer = boundaryVersions.find((v) => String(v.id) === selectedVersionId);
    if (foundVer && foundVer.boundary_geojson) {
      activeGeoJson = foundVer.boundary_geojson;
      activeVersionInfo = `Version ${foundVer.version_number} (Effective: ${foundVer.effective_date})`;
    }
  }

  const hasBoundary = Boolean(activeGeoJson || currentResolved.wkt);

  const center: [number, number] =
    jurisdiction.longitude && jurisdiction.latitude
      ? [Number(jurisdiction.longitude), Number(jurisdiction.latitude)]
    : [38.7578, 8.9806];

  const siblingList = showChildren
    ? children.map((c) => ({
        id: c.id,
        name: c.name,
        geojson: resolveJurisdictionBoundary(c).geojson,
      }))
    : [];

  return (
    <div className="bg-white border border-slate-300 shadow-xs rounded-none overflow-hidden space-y-0">
      {/* Header Bar */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-4 bg-app-dark" />
          <span className="text-xs font-bold text-app-dark uppercase tracking-wider">
            Spatial Boundary & Sub-Jurisdictions ({children.length})
          </span>
          {activeVersionInfo && (
            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded-none uppercase">
              {activeVersionInfo}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Boundary Version Selector Dropdown */}
          {boundaryVersions && boundaryVersions.length > 0 && (
            <div className="flex items-center gap-1.5">
              <History size={12} className="text-app-muted" />
              <select
                value={selectedVersionId}
                onChange={(e) => setSelectedVersionId(e.target.value)}
                className="px-2 py-1 text-[11px] font-bold bg-white border border-slate-300 text-app-dark rounded-none focus:outline-none focus:border-app-accent"
              >
                <option value="current">Current Active Boundary</option>
                {boundaryVersions.map((bv) => (
                  <option key={bv.id} value={String(bv.id)}>
                    v{bv.version_number} — {bv.effective_date} ({bv.change_reason || "Demarcation"})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowChildren((v) => !v)}
            className="flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-app-dark cursor-pointer"
          >
            {showChildren ? <Eye size={12} /> : <EyeOff size={12} />}
            <span>{showChildren ? "Hide Sub-Units" : "Show Sub-Units"}</span>
          </button>
        </div>
      </div>

      {/* Main Unified GIS Map Canvas */}
      <div className="relative">
        {!hasBoundary && (
          <div className="absolute top-3 left-14 z-20 bg-amber-500/90 text-white text-[11px] font-bold px-2.5 py-1 flex items-center gap-1.5 shadow-sm">
            <AlertCircle size={13} />
            <span>No boundary polygon demarcated yet for this jurisdiction.</span>
          </div>
        )}

        <SpatialMapEngine
          context="jurisdiction-detail"
          initialCenter={center}
          initialZoom={hasBoundary ? 12 : 10}
          mode="view"
          valueGeoJson={activeGeoJson}
          siblingBoundaries={siblingList}
          height="h-[460px]"
        />
      </div>

      {/* Sub-Jurisdictions Quick Select Strip */}
      {children.length > 0 && showChildren && (
        <div className="p-2 bg-slate-50 border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-black uppercase text-app-muted shrink-0 pl-1">
            Sub-Units:
          </span>
          {children.map((child) => (
            <button
              key={child.id}
              type="button"
              onClick={() => onChildSelect?.(child)}
              className="px-2 py-1 bg-white border border-slate-200 hover:border-app-accent text-[10.5px] font-bold text-app-dark transition-all shrink-0 rounded-none cursor-pointer"
            >
              {child.name} <span className="font-mono text-[9px] text-app-muted uppercase">({child.type})</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
