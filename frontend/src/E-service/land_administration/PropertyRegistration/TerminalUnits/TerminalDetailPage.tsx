import * as React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft, Building2, MapPin, Hash, CheckCircle2,
  AlertTriangle, Pencil, Home, Activity, Route, FileText,
  FolderTree, Trash2
} from "lucide-react";
import toast from "react-hot-toast";

import { jurisdictionApi, type Jurisdiction } from "@/api/jurisdictions";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { DetailSkeleton } from "@/components/common/PageSkeleton";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import TerminalRoadsPanel from "./TerminalRoadsPanel";
import TerminalPolygonDrawer from "./TerminalPolygonDrawer";
import TerminalPropertiesPanel from "./TerminalPropertiesPanel";

/** Formats the address path cleanly using arrows per AGENTS.md Rule 6 */
function formatTerminalAddressPath(fullPathCode?: string | null, code?: string | null): string {
  if (!fullPathCode) return code || "—";
  let path = fullPathCode.trim();
  const c = code?.trim();
  if (c && !path.endsWith(c) && !path.endsWith("/" + c) && !path.endsWith("-" + c)) {
    path = `${path}/${c}`;
  }
  return path.split("/").filter(Boolean).join(" → ");
}

/** Left-to-Right field alignment per AGENTS.md Section 6 */
function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-2.5 border-b border-slate-100 last:border-0 flex items-baseline gap-4 min-w-0">
      <span className="w-48 sm:w-56 shrink-0 text-[10.5px] text-app-muted font-bold uppercase tracking-wider text-left">
        {label}
      </span>
      <span className="flex-1 text-[12px] text-app-dark font-semibold text-left break-words">{value}</span>
    </div>
  );
}

/** Stat bar item with pure clean text — NO leading icons or colored dot indicators per AGENTS.md Rule 8 */
function HeroStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="px-5 py-2.5 shrink-0">
      <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{label}</p>
      <p className="text-[12.5px] font-black text-app-dark leading-tight">{value}</p>
    </div>
  );
}

/** Thin dotted matrix world map background mask */
function WorldMapBackgroundSVG() {
  return (
    <>
      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[650px] h-[200px] opacity-40 pointer-events-none text-app-light overflow-visible"
        viewBox="0 0 1000 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="terminal-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>
          <mask id="terminal-world-map-mask">
            <g fill="#ffffff">
              <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
              <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
              <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
              <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
              <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
              <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
            </g>
          </mask>
        </defs>
        <rect width="1000" height="400" fill="url(#terminal-hex-dots)" mask="url(#terminal-world-map-mask)" />
        <circle cx="530" cy="220" r="5" stroke="#C1121F" strokeWidth="2" fill="none" opacity="0.85" />
        <circle cx="530" cy="220" r="1.5" fill="#C1121F" opacity="0.9" />
      </svg>
    </>
  );
}

export default function TerminalDetailPage() {
  const { publicId } = useParams<{ publicId?: string }>();
  const navigate = useNavigate();

  const { data: systemRoot } = useSystemRoot();

  // Query jurisdiction strictly by public UUIDv7
  const { data: terminal, isLoading, isError, refetch } = useQuery({
    queryKey: ["jurisdiction-terminal-detail", publicId],
    queryFn: async (): Promise<Jurisdiction> => {
      if (!publicId) throw new Error("No terminal public_id provided");
      return jurisdictionApi.getByPublicId(publicId);
    },
    enabled: !!publicId,
  });

  const [activeTab, setActiveTab] = React.useState<"overview" | "properties" | "roads" | "boundary" | "activity">("overview");
  const { data: auditData } = useAuditLogs(
    { model_type: "Jurisdiction", model_id: terminal?.id, per_page: 10 },
    { enabled: activeTab === "activity" && !!terminal?.id }
  );

  const pathSegments: BreadcrumbItem[] = React.useMemo(() => {
    if (!terminal) return [{ label: "Terminal Unit", isLast: true }];
    let names = terminal.full_path ? terminal.full_path.split(" / ").join(" → ").split(" → ") : [terminal.name];
    let codes = terminal.full_path_code ? terminal.full_path_code.split("/") : [terminal.code];
    if (systemRoot?.name) {
      const rootIdx = names.findIndex((n) => n.trim().toLowerCase() === systemRoot.name.trim().toLowerCase());
      if (rootIdx !== -1) {
        names = names.slice(rootIdx);
        codes = codes.slice(rootIdx);
      }
    }
    const mapped = names.map((name, i) => ({ label: name, code: codes[i], isLast: false }));
    if (!mapped.some((m) => m.label === terminal.name)) {
      mapped.push({ label: terminal.name, code: terminal.code, isLast: true });
    } else {
      mapped[mapped.length - 1].isLast = true;
    }
    return mapped;
  }, [terminal, systemRoot]);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !terminal) {
    return (
      <div className="w-full max-w-full bg-white border border-app-muted/30 p-10 text-center rounded-none">
        <AlertTriangle size={28} className="text-app-accent mx-auto mb-3" />
        <p className="text-[14px] text-app-dark font-bold mb-3">Failed to load terminal jurisdiction.</p>
        <button onClick={() => refetch()} className="text-[13px] text-app-accent font-bold hover:underline cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const auditEntries = auditData?.data ?? [];
  const propertiesCount = terminal.properties_count ?? 0;

  return (
    <div className="w-full max-w-full space-y-3 font-sans">
      {/* ── 1. STANDALONE TOP BREADCRUMB & ACTIONS BAR (AGENTS.md Rule 7 & 8) ── */}
      <Breadcrumb
        items={pathSegments}
        onBack={() => navigate("/la/dashboard/terminals")}
        actionButton={
          <button
            onClick={() => {
              if (terminal.public_id) {
                navigate(`/la/dashboard/change-orders/new?jurisdiction_public_id=${terminal.public_id}`);
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-1 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <Pencil size={11} /> Propose Change Order
          </button>
        }
      />

      {/* ── 2. HERO BANNER & ATTACHED STAT BAR GROUP (ZERO GAP, AGENTS.md Rule 8) ── */}
      <div className="w-full shadow-sm rounded-none">
        {/* Dark Navy Hero Banner with Dotted Matrix World Map Background */}
        <div className="relative w-full bg-app-dark text-white px-6 py-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left side: Terminal Identity & Hierarchy Path */}
            <div className="lg:col-span-7 space-y-3">
              {/* Hierarchy & Governance Status Ribbon */}
              <div className="flex items-center gap-2 flex-wrap text-[11px]">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  {terminal.parent?.name && (
                    <>
                      <span className="text-white/60">{terminal.parent.name}</span>
                      <span className="text-app-accent font-bold">→</span>
                    </>
                  )}
                  <span className="text-app-light font-extrabold">{terminal.name}</span>
                </div>
                <span className="text-white/20">|</span>
                <span className="font-mono text-[10.5px] font-bold text-app-light bg-white/10 px-2 py-0.5 border border-white/15">
                  REV #{terminal.revision ?? 1}
                </span>
                <span className={`px-2 py-0.5 text-[10.5px] font-black uppercase border ${
                  terminal.is_active
                    ? "bg-app-success/20 text-white border-app-success/50"
                    : "bg-slate-700 text-slate-300 border-slate-600"
                }`}>
                  {terminal.is_active ? "Active" : "Inactive"}
                </span>
                <span className="px-2 py-0.5 text-[10.5px] font-bold uppercase text-app-light/90 bg-white/5 border border-white/10">
                  {terminal.lifecycle_status || "published"}
                </span>
              </div>

              {/* Main Title Header & Badges */}
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[26px] sm:text-[32px] lg:text-[36px] font-black text-white font-display leading-tight tracking-tight uppercase">
                  {terminal.name}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 bg-white/10 text-app-light border border-white/20 font-mono text-[12px] font-bold tracking-wider">
                    {terminal.code}
                  </span>
                  <span className="px-2.5 py-1 bg-app-accent text-white font-sans text-[10.5px] font-black uppercase tracking-wider shadow-xs">
                    {terminal.type?.replace(/_/g, " ") || "Terminal"} Cadastre Unit
                  </span>
                </div>
              </div>

              {/* Technical Path and Spatial Parameters */}
              <div className="flex items-center gap-x-5 gap-y-2 flex-wrap text-[11.5px] pt-0.5">
                {terminal.full_path_code && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-white/50 uppercase tracking-wider text-[10px] font-bold">Cadastral Path:</span>
                    <span className="font-mono text-white/95 font-semibold">
                      {formatTerminalAddressPath(terminal.full_path_code, terminal.code)}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span className="text-white/50 uppercase tracking-wider text-[10px] font-bold">Registry Level:</span>
                  <span className="font-mono text-app-light font-bold">Level {terminal.level ?? "—"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-white/50 uppercase tracking-wider text-[10px] font-bold">Cadastral Role:</span>
                  <span className="text-white/80 font-bold">Leaf Anchor (Direct Parcel Host)</span>
                </div>
              </div>
            </div>

            {/* Right side: Cadastral Summary Block */}
            <div className="lg:col-span-5 flex lg:justify-end items-center">
              <div className="w-full lg:max-w-md bg-white/5 border border-white/10 p-4 space-y-2.5 backdrop-blur-xs">
                <div className="flex items-center justify-between text-[11px] pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-app-accent" />
                    <span className="text-white font-black uppercase tracking-wider">
                      CADASTRAL JURISDICTION
                    </span>
                  </div>
                  <span className="font-mono text-app-light font-bold text-[11px]">
                    ID #{terminal.id}
                  </span>
                </div>
                <p className="text-[11.5px] text-white/80 leading-relaxed font-sans">
                  Authoritative terminal land registration partition. Property parcels and address numbers register directly under this unit.
                </p>
                <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-white/50 block text-[9.5px] uppercase font-bold">Primary Road</span>
                    <span className="font-semibold text-white truncate block">{terminal.road?.name || "None Linked"}</span>
                  </div>
                  <div>
                    <span className="text-white/50 block text-[9.5px] uppercase font-bold">Hosted Properties</span>
                    <span className="font-mono font-bold text-app-light">{propertiesCount} Registered</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Attached Zero-Gap Stat Bar with Pure Clean Text (NO icons per AGENTS.md Rule 8) */}
        <div className="w-full bg-slate-100 border-x border-b border-app-muted/30 flex flex-wrap divide-x divide-app-muted/30">
          <HeroStat label="PROPERTIES" value={propertiesCount} />
          <HeroStat label="PRIMARY ROAD" value={terminal.road?.name ?? "—"} />
          <HeroStat label="CONFIGURED TIER" value={terminal.type?.replace(/_/g, " ").toUpperCase()} />
          <HeroStat label="REGISTRY STATUS" value={terminal.is_active ? "Active" : "Inactive"} />
          <HeroStat label="LIFECYCLE" value={terminal.lifecycle_status ?? "published"} />
        </div>
      </div>

      {/* ── 3. ACTION BAR / TABS ── */}
      <div className="bg-white border-b border-app-muted/25 sticky top-0 z-20 shadow-xs">
        <div className="flex items-center justify-between px-2 pr-4">
          <div className="flex items-center overflow-x-auto no-scrollbar">
            {(["overview", "properties", "roads", "boundary", "activity"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-1.5 px-5 py-3 text-[12px] font-black border-b-[3px] transition-all cursor-pointer rounded-none whitespace-nowrap ${
                  activeTab === tab
                    ? "border-app-accent text-app-dark"
                    : "border-transparent text-app-muted hover:text-app-dark hover:bg-slate-50"
                }`}
              >
                {tab === "overview" && <Building2 size={12} />}
                {tab === "properties" && <Home size={12} />}
                {tab === "roads" && <Route size={12} />}
                {tab === "boundary" && <MapPin size={12} />}
                {tab === "activity" && <Activity size={12} />}
                {tab === "overview" && "Overview"}
                {tab === "properties" && `Properties (${propertiesCount})`}
                {tab === "roads" && "Roads"}
                {tab === "boundary" && "Map & Boundary"}
                {tab === "activity" && "Activity Log"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0 py-2">
            <button
              onClick={() => {
                if (terminal.public_id) {
                  navigate(`/la/dashboard/change-orders/new?jurisdiction_public_id=${terminal.public_id}`);
                }
              }}
              title="Initiate legal rename or tier reclassification"
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
            >
              <Pencil size={11} /> Propose Change Order
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. TAB CONTENT ── */}
      <div className="py-3">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Left Column: Terminal Identity & Registry Metadata */}
            <div className="bg-white border border-app-muted/30 shadow-xs rounded-none overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className="w-[3.5px] h-4 bg-app-dark" />
                <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
                  Terminal Identity &amp; Registry Metadata
                </h3>
              </div>
              <div className="px-6 py-3 divide-y divide-slate-100">
                <DetailRow label="Registry ID" value={<span className="font-mono text-[11px]">#{terminal.id}</span>} />
                <DetailRow label="Public UUID" value={<span className="font-mono text-[10.5px] text-slate-600">{terminal.public_id || "—"}</span>} />
                <DetailRow label="Configured Tier" value={<span className="font-bold text-app-dark capitalize">{terminal.type?.replace(/_/g, " ")}</span>} />
                <DetailRow label="Code" value={<span className="font-mono font-bold text-app-dark">{terminal.code}</span>} />
                <DetailRow
                  label="Status"
                  value={
                    <span className={`text-[11.5px] font-bold ${terminal.is_active ? "text-app-success" : "text-app-muted"}`}>
                      {terminal.is_active ? "Active" : "Inactive"}
                    </span>
                  }
                />
                <DetailRow label="Lifecycle" value={<span className="font-bold capitalize">{terminal.lifecycle_status ?? "published"}</span>} />
                <DetailRow
                  label="Full Path Code"
                  value={
                    <span className="font-mono text-[11px] font-semibold text-app-accent">
                      {formatTerminalAddressPath(terminal.full_path_code, terminal.code)}
                    </span>
                  }
                />
                <DetailRow label="Parent Jurisdiction" value={terminal.parent?.name ?? "—"} />
                <DetailRow label="Primary Road" value={terminal.road?.name ?? "—"} />
                <DetailRow label="Properties Count" value={<span className="font-bold text-app-dark">{propertiesCount}</span>} />
              </div>
            </div>

            {/* Right Column: Registry Change Order Governance (Clean layout, NO heavy background container) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-app-muted/20">
                <FileText size={15} className="text-app-accent" />
                <h4 className="text-[12px] font-black uppercase tracking-wider text-app-dark">
                  Registry Change Order Governance
                </h4>
              </div>
              <p className="text-[12px] text-app-muted leading-relaxed">
                Terminal units are first-class Jurisdictions. Direct database mutation of structural fields (Name, Code, Type, Parent, Boundary, and Retirement) is strictly governed by named Jurisdiction Registry Change Orders with immutable versioning.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => {
                    if (terminal.public_id) {
                      navigate(`/la/dashboard/change-orders/new?change_type=rename&jurisdiction_public_id=${terminal.public_id}`);
                    }
                  }}
                  className="p-3 bg-white border border-slate-200 hover:border-app-accent transition-colors cursor-pointer text-left group rounded-none shadow-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Pencil size={13} className="text-app-accent" />
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent">Propose Rename</p>
                  </div>
                  <p className="text-[10.5px] text-app-muted">Update legal name or terminal code</p>
                </button>

                <button
                  onClick={() => {
                    if (terminal.public_id) {
                      navigate(`/la/dashboard/change-orders/new?change_type=reparent&jurisdiction_public_id=${terminal.public_id}`);
                    }
                  }}
                  className="p-3 bg-white border border-slate-200 hover:border-app-accent transition-colors cursor-pointer text-left group rounded-none shadow-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FolderTree size={13} className="text-app-accent" />
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent">Propose Reparent</p>
                  </div>
                  <p className="text-[10.5px] text-app-muted">Move unit to new parent kebele</p>
                </button>

                <button
                  onClick={() => {
                    if (terminal.public_id) {
                      navigate(`/la/dashboard/change-orders/new?change_type=boundary_revision&jurisdiction_public_id=${terminal.public_id}`);
                    }
                  }}
                  className="p-3 bg-white border border-slate-200 hover:border-app-accent transition-colors cursor-pointer text-left group rounded-none shadow-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin size={13} className="text-app-accent" />
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-app-accent">Boundary Revision</p>
                  </div>
                  <p className="text-[10.5px] text-app-muted">Demarcate perimeter polygon</p>
                </button>

                <button
                  onClick={() => {
                    if (terminal.public_id) {
                      navigate(`/la/dashboard/change-orders/new?change_type=dissolution&jurisdiction_public_id=${terminal.public_id}`);
                    }
                  }}
                  className="p-3 bg-white border border-slate-200 hover:border-red-500 transition-colors cursor-pointer text-left group rounded-none shadow-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Trash2 size={13} className="text-red-600" />
                    <p className="text-[11.5px] font-bold text-app-dark group-hover:text-red-600">Dissolution / Retire</p>
                  </div>
                  <p className="text-[10.5px] text-app-muted">Legally decommission this unit</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "properties" && (
          <div className="bg-white border border-app-muted/30 p-6 shadow-xs rounded-none">
            <div className="mb-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-black uppercase tracking-wider text-app-dark">
                  Properties Registered in {terminal.name}
                </h3>
                <p className="text-[11px] text-app-muted mt-0.5">
                  Authoritative registry parcels and houses partitioned under this terminal jurisdiction unit.
                </p>
              </div>
            </div>
            <TerminalPropertiesPanel terminal={terminal} />
          </div>
        )}

        {activeTab === "roads" && (
          <div className="max-w-4xl">
            <TerminalRoadsPanel terminal={terminal} onUpdated={refetch} />
          </div>
        )}

        {activeTab === "boundary" && (
          <div className="max-w-4xl bg-white border border-app-muted/30 p-4 shadow-xs">
            <TerminalPolygonDrawer terminal={terminal} onSaved={refetch} />
          </div>
        )}

        {activeTab === "activity" && (
          <div className="bg-white border border-app-muted/30 shadow-xs p-6 max-w-4xl">
            <h3 className="text-[12px] font-black uppercase tracking-widest text-app-dark mb-4">Recent Activity</h3>
            {auditEntries.length === 0 ? (
              <p className="text-[11px] text-app-muted font-semibold italic">No activity recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {auditEntries.map((log: any) => (
                  <div key={log.id} className="border-b border-slate-100 pb-3 last:border-0">
                    <p className="text-[11.5px] font-bold text-app-dark">
                      {log.event} - {log.user?.name || "System"}
                    </p>
                    <p className="text-[10px] text-app-muted">{new Date(log.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
