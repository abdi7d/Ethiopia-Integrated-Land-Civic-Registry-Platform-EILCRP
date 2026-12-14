import * as React from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft, Building2, MapPin, Hash, CheckCircle2, MinusCircle, 
  AlertTriangle, Pencil, Trash2, Activity, Route, EyeOff, Eye, Navigation2, Layers, TrafficCone, Camera, Radio, Sun, FileText
} from "lucide-react";
import toast from "react-hot-toast";

import { useRoad, useDeleteRoad } from "../../../../hooks/useRoads";
import { useAuditLogs } from "../../../../hooks/useAuditLogs";
import { DeleteConfirmModal } from "../../shared";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { DetailSkeleton } from "@/components/common/PageSkeleton";
import FolderTabs from "@/components/common/FolderTabs";
import WorldMapBackgroundSVG from "@/components/common/WorldMapBackgroundSVG";
import AnimatedRoadIcon from "@/components/common/AnimatedRoadIcon";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import RoadJurisdictionPanel from "./RoadJurisdictionPanel";
import RoadServedJurisdictionsPanel from "./RoadServedJurisdictionsPanel";
import RoadManagePanel from "./RoadManagePanel";
import RoadPathOverviewMap from "./RoadPathOverviewMap";
import RoadStreetSignModal from "./RoadStreetSignModal";
import { useRoadTypes, useRoadTypeConfig } from "../../../../hooks/useRoadTypes";
import type { RoadType } from "../../../../api/roads";

function RoadTypeBadge({ type, roadTypes }: { type: RoadType; roadTypes: import("../../../../api/roadTypes").RoadTypeDefinition[] }) {
  const { getConfig } = useRoadTypeConfig(roadTypes);
  const cfg = getConfig(type);
  
  return (
    <span
      className="text-[12px] font-bold whitespace-nowrap uppercase tracking-wider"
      style={{ color: cfg.color }}
    >
      {cfg.label}
    </span>
  );
}

function DetailRow({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: React.ElementType }) {
  return (
    <div className="py-2.5 border-b border-slate-100 last:border-0 flex items-baseline gap-4 min-w-0">
      <span className="w-48 sm:w-56 shrink-0 text-left text-[11.5px] text-app-muted font-bold flex items-center gap-1.5 uppercase tracking-wide">
        {Icon && <Icon size={12} className="text-app-dark" />}
        {label}
      </span>
      <span className="text-[12.5px] text-app-dark font-semibold text-left break-words min-w-0">{value}</span>
    </div>
  );
}

export default function RoadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const roadId = id ? Number(id) : undefined;

  const { data: systemRoot } = useSystemRoot();
  const { data: road, isLoading, isError, refetch } = useRoad(roadId);
  const deleteMut = useDeleteRoad();
  const { data: roadTypes = [] } = useRoadTypes();

  const [activeTab, setActiveTab] = React.useState<"overview" | "served" | "traversed" | "manage" | "activity">("overview");
  const { data: auditData } = useAuditLogs(
    { model_type: "Road", model_id: roadId, per_page: 10 },
    { enabled: activeTab === "activity" }
  );

  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [signModalOpen, setSignModalOpen] = React.useState(false);

  const handleDelete = async () => {
    if (!road) return;
    try {
      await deleteMut.mutateAsync(road.id);
      toast.success("Road deleted");
      navigate("/la/dashboard/roads");
    } catch {
      toast.error("Failed to delete road");
    }
  };

  const pathSegments: BreadcrumbItem[] = React.useMemo(() => {
    if (!road || !road.jurisdiction) return [{ label: road?.name || "Road", isLast: true }];
    const j = road.jurisdiction;
    let names = j.full_path ? j.full_path.split(" / ").join(" → ").split(" → ") : [j.name];
    let codes = j.full_path_code ? j.full_path_code.split("/") : [j.code];
    if (systemRoot?.name) {
      const rootIdx = names.findIndex((n) => n.trim().toLowerCase() === systemRoot.name.trim().toLowerCase());
      if (rootIdx !== -1) {
        names = names.slice(rootIdx);
        codes = codes.slice(rootIdx);
      }
    }
    const mapped: BreadcrumbItem[] = names.map((name, i) => ({ label: name, code: codes[i] || undefined, isLast: false }));
    mapped.push({ label: road.name, code: road.code || undefined, isLast: true });
    return mapped;
  }, [road, systemRoot]);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !road) {
    return (
      <div className="w-full max-w-full bg-white border border-app-muted/30 p-10 text-center rounded-none">
        <AlertTriangle size={28} className="text-app-accent mx-auto mb-3" />
        <p className="text-[14px] text-app-dark font-bold mb-3">Failed to load road.</p>
        <button onClick={() => refetch()} className="text-[13px] text-app-accent font-bold hover:underline cursor-pointer">Retry</button>
      </div>
    );
  }

  const auditEntries = auditData?.data ?? [];
  const totalAssets = (road.traffic_lights_count ?? 0) + 
                      (road.street_cameras_count ?? 0) + 
                      (road.speed_radars_count ?? 0) + 
                      (road.street_lights_count ?? 0) + 
                      (road.signage_boards_count ?? 0);

  return (
    <div className="w-full max-w-full space-y-0">
      {/* ── 1. Breadcrumb with Emerald Green Back & Action Buttons on Right ── */}
      <Breadcrumb
        items={pathSegments}
        onBack={() => navigate("/la/dashboard/roads")}
        canBack
        actionButton={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSignModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-app-dark bg-slate-100 border border-app-muted/40 hover:bg-slate-200 rounded-none cursor-pointer shadow-xs transition-colors"
            >
              <FileText size={12} className="text-app-accent" /> Street Sign
            </button>
            <button
              onClick={() => navigate('/la/dashboard/roads', { state: { editId: road.id } })}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
            >
              <Pencil size={11} /> Edit Road
            </button>
            <button
              onClick={() => setDeleteOpen(true)}
              title="Delete road"
              className="flex items-center px-2 py-1.5 text-app-muted hover:text-app-accent border border-app-muted/30 hover:border-app-accent/40 bg-white transition-colors rounded-none cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        }
      />

      {/* ── 2. HERO BANNER & ATTACHED STAT BAR GROUP (ZERO GAP) ── */}
      <div className="w-full shadow-sm rounded-none">
        {/* Dark Navy Hero Banner with Styled World Map Background */}
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="road-detail-map-mask" patternId="road-detail-hex-dots" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <AnimatedRoadIcon size={26} className="text-app-light" />
                <h1 className="text-[22px] md:text-[25px] font-mono font-black text-white leading-tight tracking-tight truncate">
                  {road.name}
                </h1>
                <RoadTypeBadge type={road.road_type} roadTypes={roadTypes} />
              </div>

              <div className="flex items-center gap-3 flex-wrap text-[12px]">
                {road.code && (
                  <>
                    <span className="text-app-light font-black uppercase font-mono">
                      {road.code}
                    </span>
                    <span className="text-white/30">•</span>
                  </>
                )}
                <span className={`font-mono font-bold uppercase ${road.is_active ? "text-emerald-400" : "text-amber-400"}`}>
                  STATUS: {road.is_active ? "ACTIVE" : "INACTIVE"}
                </span>
                <span className="text-white/30">•</span>
                <div className="flex items-center gap-1.5 text-white/90 font-bold">
                  <span className="text-white/60">Primary Jurisdiction:</span>
                  <span className="font-extrabold text-white">{road.jurisdiction?.name || "Corridor Network"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Attached Zero-Gap Stat Bar (Pure clean text, NO leading icons, NO colored dots) */}
        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">DISTANCE</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">
              {road.distance_meters !== null && road.distance_meters !== undefined 
                ? (road.distance_meters >= 1000 ? `${(road.distance_meters / 1000).toFixed(2)} km` : `${road.distance_meters} m`) 
                : "—"}
            </p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">DIRECTION</p>
            <p className="text-[12px] font-black leading-tight text-app-dark uppercase">{road.direction || "Bidirectional"}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">JURISDICTIONS SERVED</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{road.served_jurisdictions?.length ?? 0}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">REGISTERED ASSETS</p>
            <p className="text-[12px] font-black leading-tight text-app-accent">{totalAssets}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">PARENT CORRIDOR</p>
            <p className="text-[12px] font-black leading-tight text-app-dark truncate max-w-[200px]">{road.parent_road?.name || "Top-level road"}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">STATUS</p>
            <p className={`text-[12px] font-black leading-tight ${road.is_active ? "text-app-success" : "text-app-muted"}`}>
              {road.is_active ? "Active" : "Inactive"}
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. TRAPEZOID FOLDER TABS BAR ── */}
      <div className="w-full bg-white px-2 pt-1 sticky top-0 z-20 shadow-xs">
        <FolderTabs<"overview" | "served" | "traversed" | "manage" | "activity">
          tabs={[
            { id: "overview", label: "Overview", icon: Route },
            { id: "served", label: "Served Jurisdictions", icon: MapPin },
            { id: "traversed", label: "Traversed Jurisdictions", icon: Building2 },
            {
              id: "manage",
              label: "Road Infrastructure",
              icon: TrafficCone,
              count: totalAssets || undefined,
            },
            { id: "activity", label: "Activity Log", icon: Activity },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* ═══════════════════════════════════════════ TAB CONTENT ═══ */}
      <div className="w-full max-w-full space-y-4 pt-4">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-app-muted/30 shadow-xs rounded-none overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                  <div className="w-[3.5px] h-4 bg-app-dark" />
                  <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">Road Identity & Registry Reference</h3>
                </div>
                <div className="px-6 py-3 space-y-1">
                  <DetailRow icon={Hash} label="System ID" value={<span className="font-mono text-[11px]">#{road.id}</span>} />
                  {road.jurisdiction_public_id && (
                    <DetailRow label="Primary Registry UUID" value={<span className="font-mono text-[11px] text-slate-600">{road.jurisdiction_public_id}</span>} />
                  )}
                  <DetailRow label="Code" value={road.code ? <span className="font-mono font-bold text-app-accent">{road.code}</span> : <span className="text-app-muted">—</span>} />
                  <DetailRow label="Status" value={
                    <span className={`text-[11.5px] font-black ${road.is_active ? "text-app-success" : "text-app-muted"}`}>
                      {road.is_active ? "Active" : "Inactive"}
                    </span>
                  } />
                  <DetailRow label="Parent Road" value={road.parent_road?.name ?? <span className="text-app-muted italic">Top-level road</span>} />
                  <DetailRow label="Primary Jurisdiction" value={road.jurisdiction?.name ?? <span className="text-app-muted">—</span>} />
                  {road.description && (
                    <div className="py-2.5 border-b border-slate-100 flex items-baseline gap-4 min-w-0">
                      <span className="w-48 sm:w-56 shrink-0 text-left text-[11.5px] text-app-muted font-bold uppercase tracking-wide">Description</span>
                      <p className="text-[12.5px] text-app-dark leading-relaxed text-left break-words">{road.description}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <RoadPathOverviewMap
              road={road}
              onEdit={() => navigate("/la/dashboard/roads", { state: { editId: road.id } })}
            />
          </div>
        )}

        {activeTab === "served" && (
          <div className="w-full max-w-full">
            <RoadJurisdictionPanel road={road} onUpdated={refetch} />
          </div>
        )}

        {activeTab === "traversed" && (
          <div className="w-full max-w-full">
            <RoadServedJurisdictionsPanel road={road} onUpdated={refetch} />
          </div>
        )}

        {activeTab === "manage" && (
          <div className="w-full max-w-full">
            <RoadManagePanel road={road} />
          </div>
        )}

        {activeTab === "activity" && (
          <div className="bg-white border border-app-muted/30 shadow-xs p-6 w-full max-w-full rounded-none">
            <h3 className="text-[12px] font-black uppercase tracking-widest text-app-dark mb-4">Recent Activity</h3>
            {auditEntries.length === 0 ? (
              <p className="text-[11px] text-app-muted font-semibold italic">No activity recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {auditEntries.map((log: any) => (
                  <div key={log.id} className="border-b border-slate-100 pb-3 last:border-0">
                    <p className="text-[11.5px] font-bold text-app-dark">{log.event} - {log.user?.name || "System"}</p>
                    <p className="text-[10px] text-app-muted font-mono">{new Date(log.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <DeleteConfirmModal
        open={deleteOpen}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isPending={deleteMut.isPending}
        resourceName={road.name}
        description="Are you sure you want to delete this road? This will disconnect jurisdictions connected to it."
      />

      {signModalOpen && (
        <RoadStreetSignModal
          road={road}
          onClose={() => setSignModalOpen(false)}
        />
      )}
    </div>
  );
}
