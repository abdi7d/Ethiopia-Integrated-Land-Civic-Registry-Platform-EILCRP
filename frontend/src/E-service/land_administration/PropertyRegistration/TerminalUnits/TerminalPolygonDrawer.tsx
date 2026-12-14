/**
 * TerminalPolygonDrawer
 * Interactive polygon drawing and boundary visualization for terminal jurisdiction units.
 * Constrained to parent jurisdiction.
 * Backed by Jurisdiction Registry boundary contracts.
 */
import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Map, MapMarker, MapRoute, MapFitBounds, MapBoundaryCollectionLayer, OSM_RASTER_STYLE } from "@/components/ui/map";
import { MapFullscreenButton, MapFullscreenFrame, useMapFullscreen } from "@/components/ui/MapFullscreenButton";
import { Pencil, FileText, CheckCircle2, AlertCircle, Loader2, MapPin } from "lucide-react";
import type { Jurisdiction } from "@/api/jurisdictions";
import {
  collectBoundaryFitGeoJsons,
  resolveJurisdictionBoundary,
  wktToFeatureGeoJson,
  type ResolvedJurisdictionBoundary,
} from "@/lib/jurisdictionBoundary";
import { useJurisdictionBoundary } from "@/hooks/useJurisdictionBoundary";

interface Props {
  terminal: Jurisdiction;
  onSaved?: () => void;
}

function isRenderableBoundary(boundary: ResolvedJurisdictionBoundary): boolean {
  if (boundary.source === "none" || boundary.isSynthetic) return false;
  if (boundary.geojson) return true;
  if (boundary.wkt) return !!wktToFeatureGeoJson(boundary.wkt);
  return false;
}

export default function TerminalPolygonDrawer({ terminal }: Props) {
  const navigate = useNavigate();
  const { isFullscreen, toggleFullscreen } = useMapFullscreen();

  const parentId = terminal.parent_id ?? terminal.parent?.id;

  // Parent boundary
  const {
    boundary: parentBoundary,
    isLoading: loadingParentBoundary,
  } = useJurisdictionBoundary(parentId ?? undefined);

  // Terminal boundary
  const {
    boundary: terminalBoundary,
    isLoading: loadingTerminalBoundary,
  } = useJurisdictionBoundary(terminal.id);

  const hasParentBoundary = isRenderableBoundary(parentBoundary);
  const hasTerminalBoundary = isRenderableBoundary(terminalBoundary);

  const terminalOverlayGeojson = React.useMemo(() => {
    if (terminalBoundary.geojson) return terminalBoundary.geojson;
    if (terminalBoundary.wkt) return wktToFeatureGeoJson(terminalBoundary.wkt);
    return null;
  }, [terminalBoundary.geojson, terminalBoundary.wkt]);

  const parentOverlayGeojson = React.useMemo(() => {
    if (!hasParentBoundary) return null;
    if (parentBoundary.geojson) return parentBoundary.geojson;
    if (parentBoundary.wkt) return wktToFeatureGeoJson(parentBoundary.wkt);
    return null;
  }, [parentBoundary, hasParentBoundary]);

  const overlaysReady = !loadingParentBoundary && !loadingTerminalBoundary;

  const boundaryItems = React.useMemo(() => {
    if (!overlaysReady) return [];
    const items: Array<{
      id: string;
      kind: "parent" | "block";
      geojson?: GeoJSON.Feature | GeoJSON.FeatureCollection | Record<string, unknown> | null;
    }> = [];
    if (parentOverlayGeojson) {
      items.push({
        id: `parent-${parentId}`,
        kind: "parent",
        geojson: parentOverlayGeojson,
      });
    }
    if (terminalOverlayGeojson) {
      items.push({
        id: `terminal-${terminal.id}`,
        kind: "block",
        geojson: terminalOverlayGeojson,
      });
    }
    return items;
  }, [overlaysReady, parentOverlayGeojson, terminalOverlayGeojson, parentId, terminal.id]);

  const containerFitGeojsons = React.useMemo(
    () =>
      overlaysReady
        ? collectBoundaryFitGeoJsons([
            ...(hasParentBoundary ? [parentBoundary] : []),
            ...(hasTerminalBoundary ? [terminalBoundary] : []),
          ])
        : [],
    [overlaysReady, parentBoundary, terminalBoundary, hasParentBoundary, hasTerminalBoundary]
  );

  const fitKey = overlaysReady
    ? `${hasParentBoundary ? "p" : "_"}${hasTerminalBoundary ? "t" : "_"}-${containerFitGeojsons.length}`
    : "pending";

  const mapCenter: [number, number] = React.useMemo(() => {
    if (hasTerminalBoundary && terminalBoundary.point) {
      return [terminalBoundary.point.lng, terminalBoundary.point.lat];
    }
    if (terminal.longitude && terminal.latitude) {
      return [Number(terminal.longitude), Number(terminal.latitude)];
    }
    if (parentBoundary.point) {
      return [parentBoundary.point.lng, parentBoundary.point.lat];
    }
    return [38.7578, 8.9806];
  }, [terminal.latitude, terminal.longitude, terminalBoundary.point, parentBoundary.point, hasTerminalBoundary]);

  const goToBoundaryChangeOrder = () => {
    if (terminal.public_id) {
      navigate(
        `/la/dashboard/change-orders/new?change_type=boundary_revision&jurisdiction_public_id=${terminal.public_id}`
      );
    }
  };

  return (
    <div className="space-y-3 font-sans rounded-none">
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200">
        <div className="flex items-center gap-1.5 min-w-0">
          <Pencil size={13} className="text-app-accent shrink-0" />
          <p className="text-[11px] font-black text-app-dark uppercase tracking-wider truncate">
            Terminal Unit Boundary Demarcation
          </p>
          {hasTerminalBoundary && (
            <span className="text-[9.5px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 border border-emerald-300 rounded-none shrink-0">
              Active Boundary
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={goToBoundaryChangeOrder}
          title="Boundary changes require a legal Change Order workflow"
          className="flex items-center gap-1.5 px-3 py-1 text-[10.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shrink-0 rounded-none uppercase tracking-wider shadow-xs cursor-pointer"
        >
          <FileText size={11} /> Propose Boundary Revision
        </button>
      </div>

      {/* Boundary status notifications */}
      {overlaysReady && !hasTerminalBoundary && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-none">
          <AlertCircle size={13} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[11px] text-amber-800 font-bold">
              No Official Polygon Recorded
            </p>
            <p className="text-[10.5px] text-amber-700 leading-relaxed">
              This terminal unit does not yet have an approved boundary polygon. To demarcate or draw its boundary, initiate a <strong>Boundary Revision Change Order</strong>.
            </p>
          </div>
        </div>
      )}

      {overlaysReady && hasParentBoundary && (
        <div className="flex flex-wrap items-center gap-3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-none text-[10px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 border-2 border-slate-500 bg-slate-400/20 shrink-0" />
            Parent: {terminal.parent?.name ?? "Parent Jurisdiction"}
          </span>
          {hasTerminalBoundary && (
            <span className="inline-flex items-center gap-1.5 text-app-accent">
              <span className="w-3 h-3 border-2 border-app-accent bg-app-accent/20 shrink-0" />
              Terminal Unit: {terminal.name}
            </span>
          )}
        </div>
      )}

      <MapFullscreenFrame
        isFullscreen={isFullscreen}
        className="relative border border-slate-200 overflow-hidden rounded-none"
      >
        <div className={isFullscreen ? "relative flex-1 min-h-0 overflow-hidden" : "relative"}>
          <Map
            style={OSM_RASTER_STYLE}
            center={mapCenter}
            zoom={15}
            resizeKey={`view-${isFullscreen}`}
            className={isFullscreen ? "h-full" : "h-72"}
          >
            {overlaysReady && containerFitGeojsons.length > 0 && (
              <MapFitBounds
                geojsons={containerFitGeojsons}
                enabled
                padding={70}
                maxZoom={16}
                fitKey={fitKey}
              />
            )}
            <MapBoundaryCollectionLayer items={boundaryItems} />
            {!terminalOverlayGeojson &&
              overlaysReady &&
              terminal.latitude != null &&
              terminal.longitude != null &&
              !Number.isNaN(Number(terminal.latitude)) && (
                <MapMarker
                  position={[Number(terminal.longitude), Number(terminal.latitude)]}
                  color="#c1121f"
                  label={terminal.name}
                />
              )}
          </Map>

          {!overlaysReady && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/70 pointer-events-none">
              <div className="flex items-center gap-2 text-slate-500">
                <Loader2 size={14} className="animate-spin text-app-accent" />
                <span className="text-[11px] font-semibold">Loading boundaries…</span>
              </div>
            </div>
          )}

          <div className="absolute top-2 right-2 z-20">
            <MapFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
          </div>
        </div>
      </MapFullscreenFrame>

      <div className="p-3 bg-slate-50 border border-slate-200 flex items-center justify-between">
        <p className="text-[10.5px] text-app-muted">
          Per Jurisdiction Registry policy, all geometric modifications must be audited via legal Change Orders.
        </p>
        <button
          type="button"
          onClick={goToBoundaryChangeOrder}
          className="text-[10.5px] font-bold text-app-accent hover:underline cursor-pointer"
        >
          Open Change Order Wizard →
        </button>
      </div>
    </div>
  );
}
