/**
 * RoadServedJurisdictionsPanel
 * Displays and manages jurisdictions traversed or served by this road based on road_jurisdiction and jurisdiction_public_id.
 * Classifies relationships into:
 *  - traverses_interior
 *  - boundary_following
 *  - primary_administrative_owner
 *  - archived_historical
 */
import * as React from "react";
import { Network, AlertCircle, Loader2, Zap, CheckCircle2, ShieldCheck, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { roadApi, type Road } from "../../../../api/roads";

interface Props {
  road: Road;
  onUpdated?: () => void;
}

export default function RoadServedJurisdictionsPanel({ road, onUpdated }: Props) {
  const qc = useQueryClient();
  const [detecting, setDetecting] = React.useState(false);
  const [freshRoad, setFreshRoad] = React.useState<Road | null>(null);
  const [loading, setLoading] = React.useState(false);

  const loadRoad = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await roadApi.getById(road.id);
      setFreshRoad(data);
    } catch {
      // fallback to prop data
    } finally {
      setLoading(false);
    }
  }, [road.id]);

  React.useEffect(() => {
    loadRoad();
  }, [loadRoad]);

  const activeRoad = freshRoad ?? road;
  const servedList = activeRoad.served_jurisdictions ?? [];

  const hasSavedGeometry = Boolean(
    activeRoad.geometry_wkt ||
    (activeRoad.start_latitude != null && activeRoad.start_longitude != null &&
     activeRoad.end_latitude != null && activeRoad.end_longitude != null)
  );

  const autoDetect = async () => {
    if (!activeRoad.geometry_wkt) {
      toast.error("Draw and save the road centerline on the map before running detection.");
      return;
    }
    setDetecting(true);
    try {
      const detected = await roadApi.previewJurisdictions(activeRoad.geometry_wkt);
      if (detected.length === 0) {
        toast("No jurisdictions intersected by this road centerline.");
        return;
      }
      const publicIds = detected.map((d) => d.public_id);
      await roadApi.attachJurisdictions(activeRoad.id, {
        jurisdiction_public_ids: publicIds,
        primary_public_id: publicIds[0],
      });
      toast.success(`Synced ${detected.length} traversed jurisdiction(s).`);
      qc.invalidateQueries({ queryKey: ["roads"] });
      await loadRoad();
      onUpdated?.();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Detection failed";
      toast.error(msg);
    } finally {
      setDetecting(false);
    }
  };

  const getClassificationBadge = (item: { is_primary?: boolean; spatial_classification?: string | null }) => {
    if (item.is_primary) {
      return (
        <span className="text-[10px] font-black text-white bg-app-accent px-2 py-0.5 uppercase tracking-wider rounded-none">
          Primary Administrative Owner
        </span>
      );
    }
    const classification = item.spatial_classification || "traverses_interior";
    switch (classification) {
      case "boundary_following":
        return (
          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 uppercase tracking-wider rounded-none">
            Boundary Following
          </span>
        );
      case "archived_historical":
        return (
          <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-300 px-2 py-0.5 uppercase tracking-wider rounded-none">
            Historical Association
          </span>
        );
      case "traverses_interior":
      default:
        return (
          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 uppercase tracking-wider rounded-none">
            Traverses Interior
          </span>
        );
    }
  };

  return (
    <div className="space-y-3 font-sans rounded-none">
      {!hasSavedGeometry && (
        <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-none">
          <AlertCircle size={13} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 leading-relaxed">
            This road has no saved path yet. Draw centerline on the map, save, then run Auto-detect.
          </p>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Network size={13} className="text-app-dark" />
          <p className="text-[11px] font-bold text-app-dark uppercase tracking-wider">
            Jurisdictions Traversed &amp; Served ({loading ? "…" : servedList.length})
          </p>
          {loading && <Loader2 size={11} className="animate-spin text-slate-400" />}
        </div>
        <button
          onClick={autoDetect}
          disabled={detecting || loading || !hasSavedGeometry}
          title="Auto-detect jurisdictions along this road using spatial line-resolution"
          className="flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-bold text-white bg-app-success hover:bg-app-success-hover transition-colors disabled:opacity-50 rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
        >
          {detecting ? <Loader2 size={11} className="animate-spin" /> : <Zap size={11} />}
          {detecting ? "Detecting…" : "Auto-detect Intersections"}
        </button>
      </div>

      {servedList.length === 0 ? (
        <div className="p-6 text-center bg-slate-50 border border-app-muted/30">
          <MapPin size={24} className="text-app-muted mx-auto mb-2" />
          <p className="text-[12px] text-app-dark font-bold">No Jurisdictions Linked Yet</p>
          <p className="text-[11px] text-app-muted mt-1">
            Draw the road centerline and click "Auto-detect Intersections" to associate traversed jurisdictions.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-app-muted/30 bg-white">
          {servedList.map((item, idx) => (
            <div key={item.public_id || item.id || idx} className="flex flex-wrap items-center justify-between p-3 gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[12.5px] font-bold text-app-dark truncate">
                    {item.name || item.public_id}
                  </p>
                  {getClassificationBadge(item)}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  {item.code && (
                    <span className="font-mono text-[10.5px] text-app-accent font-semibold">
                      {item.code}
                    </span>
                  )}
                  {item.full_path && (
                    <span className="text-[10px] text-app-muted">
                      {item.full_path}
                    </span>
                  )}
                  {item.public_id && (
                    <span className="font-mono text-[9.5px] text-slate-400">
                      UUID: {item.public_id}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[10.5px] text-app-muted">
        Authoritative road-to-jurisdiction relationships are computed via line-to-boundary spatial intersection.
      </p>
    </div>
  );
}
