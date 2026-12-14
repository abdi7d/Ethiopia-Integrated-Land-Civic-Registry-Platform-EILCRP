import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, ChevronLeft, MapPin, ChevronRight, Building2, Route, Users,
  Globe, Calendar, Clock, Database, Network, Hash,
  TrendingUp, Pencil, Trash2, RefreshCcw, Plus, Home,
  AlertTriangle, Activity, Info, FileText, Eye, EyeOff,
  Compass, Shield, Megaphone, ExternalLink, History, FileStack, CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useQuery } from "@tanstack/react-query";
import { useJurisdiction, useDeleteJurisdiction, useJurisdictionHierarchyHistory } from "../../../../hooks/useJurisdictions";
import { useJurisdictionBoundary } from "@/hooks/useJurisdictionBoundary";
import { useAuditLogs } from "../../../../hooks/useAuditLogs";
import { DeleteConfirmModal } from "../../shared";
import { Map, MapPolygon, MapFitBounds, OSM_RASTER_STYLE } from "@/components/ui/map";
import { MapFullscreenButton, MapFullscreenFrame, useMapFullscreen } from "@/components/ui/MapFullscreenButton";
import { jurisdictionApi, type Jurisdiction, type JurisdictionType, type JurisdictionHierarchyVersion } from "../../../../api/jurisdictions";
import PdfPreviewModal from "@/components/common/PdfPreviewModal";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { DetailSkeleton } from "@/components/common/PageSkeleton";
import DataTable, { SubDataTable, type ColumnDef } from "@/components/common/DataTable";
import JurisdictionRoadsOverviewPanel from "./JurisdictionRoadsOverviewPanel";
import JurisdictionMapPanel from "./JurisdictionMapPanel";

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_OM_LABELS: Partial<Record<JurisdictionType, string>> = {
  woreda:      "Aanaa",
  sector_zone: "Sectoral-Zonii",
  kebele:      "Ganda",
  got:         "Armi / Gotii",
  garee:       "Garee Xiqqaa",
  blokii:      "Blokii",
  block:       "Block",
};

const CHILD_TYPE_LABELS: Partial<Record<JurisdictionType, string>> = {
  country:        "Regions",
  region:         "Zones",
  zone:           "Woredas",
  city:           "Sub-Cities",
  chartered_city: "Sub-Cities",
  sub_city:       "Woredas",
  woreda:         "Sector Zones / Kebeles",
  sector_zone:    "Gots",
  kebele:         "Gots",
  got:            "Garees",
  garee:          "Blokiis",
};

const TYPE_PROFILE_LABELS: Partial<Record<JurisdictionType, string>> = {
  country:        "National Portal",
  chartered_city: "City Administration Portal",
  region:         "Regional State Portal",
  zone:           "Zonal Administration Portal",
  city:           "City Portal",
  sub_city:       "Sub-City Portal",
  woreda:         "District Portal",
  sector_zone:    "Sector Zone Portal",
  kebele:         "Kebele Portal",
  got:            "Got Portal",
  garee:          "Garee Portal",
  blokii:         "Block Portal",
  block:          "Block Portal",
};

const TYPE_TAGLINES: Partial<Record<JurisdictionType, string>> = {
  country:        "Federal Democratic Republic of Ethiopia — Central Land Administration",
  chartered_city: "Self-Governing Chartered City Land & Property Registry",
  region:         "Regional State Land Bureau & Property Administration",
  zone:           "Zonal Administration Land Sector",
  city:           "City Administration Property Registry & Urban Cadastre",
  sub_city:       "Sub-City Urban Development & Property Services",
  woreda:         "Woreda Administration Services & Land Office",
  sector_zone:    "Sector Zone Property Management Division",
  kebele:         "Kebele Primary Land & Resident Services Office",
};

const TERMINAL_TYPES = ["blokii", "block"];

function fmtPop(n: number | null | undefined): string {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M+`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K+`;
  return `${n.toLocaleString()}+`;
}

function buildDescription(j: Jurisdiction): string {
  const parts: string[] = [];
  const parentName = j.parent?.name;
  const om = TYPE_OM_LABELS[j.type];
  const typeLabel = om ? `${j.type.replace(/_/g, " ")} (${om})` : j.type.replace(/_/g, " ");

  if (parentName) {
    parts.push(`${j.name} is an administrative ${typeLabel} located within ${parentName}.`);
  } else {
    parts.push(`${j.name} is a top-level administrative ${typeLabel}.`);
  }

  if (j.profile?.population) {
    const yearStr = j.profile.population_year ? ` (${j.profile.population_year} census)` : "";
    parts.push(`Home to an estimated population of ${j.profile.population.toLocaleString()}${yearStr}.`);
  }
  if (j.profile?.area_km2) {
    parts.push(`Covering a total area of ${parseFloat(j.profile.area_km2).toLocaleString()} km².`);
  }
  if (j.profile?.established_year) {
    parts.push(`Established in ${j.profile.established_year}.`);
  }
  return parts.join(" ");
}

function TypeBadge({ type }: { type: JurisdictionType }) {
  const omLabel = TYPE_OM_LABELS[type];

  return (
    <span className="text-[12px] font-bold text-app-dark uppercase tracking-wider">
      {type?.replace(/_/g, " ")}
      {omLabel && <span className="font-normal text-[11px] text-app-muted ml-1">({omLabel})</span>}
    </span>
  );
}

function HeroStat({ label, value }: { icon?: React.ElementType; label: string; value: React.ReactNode }) {
  return (
    <div className="px-5 py-2 shrink-0">
      <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">{label}</p>
      <p className="text-[12px] font-black text-app-dark leading-tight">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode; icon?: React.ElementType }) {
  return (
    <div className="py-2.5 border-b border-slate-100 last:border-0 flex items-baseline gap-4 min-w-0">
      <span className="w-48 sm:w-56 shrink-0 text-[10.5px] text-app-muted font-bold uppercase tracking-wider text-left">
        {label}
      </span>
      <span className="flex-1 text-[12px] text-app-dark font-semibold text-left break-words">{value}</span>
    </div>
  );
}

function GeoStatBlock({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="px-6 py-3 flex items-baseline gap-4 min-w-0 border-b border-[#edf2f4] last:border-0">
      <div className="w-40 shrink-0">
        <p className="text-[10.5px] text-app-muted font-black uppercase tracking-wider text-left">{label}</p>
        {sub && <p className="text-[10.5px] text-app-muted font-medium text-left">{sub}</p>}
      </div>
      <div className="flex-1 text-left min-w-0">
        <p className="text-[12px] font-bold text-app-dark">{value}</p>
      </div>
    </div>
  );
}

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
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[700px] h-[220px] opacity-45 pointer-events-none text-app-light overflow-visible"
        viewBox="0 0 1000 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="jurisdiction-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>
          <mask id="jurisdiction-world-map-mask">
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
        <rect width="1000" height="400" fill="url(#jurisdiction-hex-dots)" mask="url(#jurisdiction-world-map-mask)" />
        <circle cx="530" cy="220" r="6" stroke="#C1121F" strokeWidth="2" fill="none" opacity="0.85" />
        <circle cx="530" cy="220" r="1.5" fill="#C1121F" opacity="0.9" />
      </svg>
    </>
  );
}

function BoundaryMatrix({ segments, jurisdictionName }: { segments: any[]; jurisdictionName: string }) {
  if (!segments || segments.length === 0) return null;
  return (
    <div className="bg-white shadow-xs rounded-none overflow-hidden">
      <div className="px-6 py-4 border-b border-[#edf2f4] flex items-center gap-3">
        <div className="w-[3.5px] h-4 bg-app-accent" />
        <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
          Boundary Matrix ({segments.length} Directions)
        </h3>
      </div>
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-3">
        {segments.map((seg, idx) => (
          <div key={idx} className="p-3 bg-slate-50 border border-app-muted/20 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-app-accent uppercase tracking-wider">{seg.cardinal_direction}</span>
              <span className="text-[10.5px] font-bold text-app-muted">{seg.boundary_type}</span>
            </div>
            <p className="text-[12px] font-bold text-app-dark">{seg.neighbor_name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function CinematicTypewriter({ text, speed = 20 }: { text: string; speed?: number }) {
  const [displayedText, setDisplayedText] = React.useState("");
  const [isTyping, setIsTyping] = React.useState(true);

  React.useEffect(() => {
    setDisplayedText("");
    setIsTyping(true);
    let i = 0;
    const timer = setInterval(() => {
      if (i < text.length) {
        setDisplayedText(text.slice(0, i + 1));
        i++;
      } else {
        setIsTyping(false);
        clearInterval(timer);
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <div className="bg-app-dark/90 border-l-2 border-app-accent p-4 text-white shadow-md rounded-none relative overflow-hidden">
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-white/10">
        <span className="text-[10px] font-black text-app-accent uppercase tracking-widest flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 bg-app-accent animate-ping" />
          Administrative Summary
        </span>
        <span className="text-[9.5px] font-mono text-white/40 uppercase tracking-wider">
          {isTyping ? "Typing..." : "Complete"}
        </span>
      </div>
      <p className="text-[12px] text-app-light leading-relaxed font-mono font-medium tracking-tight min-h-[55px]">
        {displayedText}
        {isTyping && (
          <span className="inline-block w-2 h-3.5 bg-app-accent ml-1 animate-pulse align-middle" />
        )}
      </p>
    </div>
  );
}

// ── Sub-Jurisdictions Table Row Helper ─────────────────────────────────────────
function JurisdictionChildTableRows({ parent, navigate }: { parent: Jurisdiction; navigate: ReturnType<typeof useNavigate> }) {
  const { data: rawChildren, isLoading } = useQuery({
    queryKey: ["jurisdictions", "children", parent.id],
    queryFn: async () => {
      const res = await jurisdictionApi.getChildren(parent.id);
      return res;
    },
    staleTime: 1000 * 60 * 2,
  });

  const children: Jurisdiction[] = React.useMemo(() => {
    if (!rawChildren) return [];
    if (Array.isArray(rawChildren)) return rawChildren;
    return (rawChildren as any).data ?? [];
  }, [rawChildren]);

  const columns: ColumnDef<Jurisdiction>[] = [
    {
      id: "name",
      header: "Name",
      accessorKey: "name",
      cell: (row) => (
        <span className="font-bold text-app-dark">{row.name}</span>
      ),
    },
    {
      id: "code",
      header: "Code",
      accessorKey: "code",
      cell: (row) => <span className="font-mono text-[11px] text-app-muted">{row.code}</span>,
    },
    {
      id: "type",
      header: "Type → Level",
      cell: (row) => <TypeBadge type={row.type} />,
    },
    {
      id: "population",
      header: "Population",
      cell: (row) => <span className="text-app-dark font-semibold">{fmtPop(row.profile?.population)}</span>,
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => (
        <span className={`font-extrabold text-[11px] ${row.is_active ? "text-app-success" : "text-app-muted"}`}>
          {row.is_active ? "● Active" : "○ Inactive"}
        </span>
      ),
    },
    {
      id: "action",
      header: <span className="text-right block">Action</span>,
      className: "text-right",
      cell: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/la/dashboard/jurisdictions/${row.id}`)}
          className="px-2.5 py-1 text-[10px] font-bold text-white bg-app-dark hover:bg-app-accent transition-colors rounded-none cursor-pointer"
        >
          View Details →
        </button>
      ),
    },
  ];

  return (
    <SubDataTable<Jurisdiction>
      data={children}
      columns={columns}
      getRowId={(c) => c.id}
      isLoading={isLoading}
      expandable={(c) => !TERMINAL_TYPES.includes(c.type)}
      renderSubRow={(c) => <JurisdictionChildTableRows parent={c} navigate={navigate} />}
      emptyMessage={`No child sub-units found under ${parent.name}.`}
    />
  );
}

function JurisdictionDetailSkeleton() {
  return <DetailSkeleton />;
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function JurisdictionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const jurisdictionId = id ? Number(id) : undefined;

  const { data: systemRoot } = useSystemRoot();
  const { data: j, isLoading, isError, refetch } = useJurisdiction(jurisdictionId);
  const { boundary } = useJurisdictionBoundary(jurisdictionId);
  const { data: hierarchyHistoryData } = useJurisdictionHierarchyHistory(jurisdictionId);
  const deleteMut = useDeleteJurisdiction();
  const [activeTab, setActiveTab] = React.useState<"overview" | "children" | "history" | "activity">("overview");
  const { data: auditData } = useAuditLogs(
    { model_type: "Jurisdiction", model_id: jurisdictionId, per_page: 10 },
    { enabled: activeTab === "activity" }
  );
  const [deleteOpen, setDeleteOpen]       = React.useState(false);
  const [isPdfPreviewOpen, setPdfOpen]    = React.useState(false);
  const [showMap, setShowMap]             = React.useState(false); // hidden by default
  const [isPortalEditOpen, setPortalEditOpen] = React.useState(false);
  const { isFullscreen, toggleFullscreen } = useMapFullscreen();

  const historyVersions: JurisdictionHierarchyVersion[] = hierarchyHistoryData || [];

  const handleDelete = async () => {
    if (!j) return;
    try {
      await deleteMut.mutateAsync(j.id);
      toast.success("Jurisdiction deleted");
      navigate("/la/dashboard/jurisdictions");
    } catch {
      toast.error("Failed to delete jurisdiction");
    }
  };

  // Build breadcrumb path segments
  const pathSegments: BreadcrumbItem[] = React.useMemo(() => {
    if (!j) return [];
    let names = j.full_path
      ? j.full_path.split(/[/→>]/).map((s) => s.trim()).filter(Boolean)
      : [j.name];
    let codes = j.full_path_code
      ? j.full_path_code.split(/[/→>-]/).map((s) => s.trim()).filter(Boolean)
      : [j.code];
    if (systemRoot?.name) {
      const rootIdx = names.findIndex((n) =>
        n.trim().toLowerCase() === systemRoot.name.trim().toLowerCase()
      );
      if (rootIdx !== -1) { names = names.slice(rootIdx); codes = codes.slice(rootIdx); }
    }
    return names.map((name, i) => ({ label: name, code: codes[i], isLast: i === names.length - 1 }));
  }, [j, systemRoot]);

  if (isLoading) return <JurisdictionDetailSkeleton />;
  if (isError || !j) {
    return (
      <div className="w-full max-w-full bg-white border border-app-border p-10 text-center rounded-none">
        <AlertTriangle size={28} className="text-app-accent mx-auto mb-3" />
        <p className="text-[14px] text-app-dark font-bold mb-3">Failed to load jurisdiction.</p>
        <button onClick={() => refetch()} className="text-[13px] text-app-accent font-bold hover:underline">Retry</button>
      </div>
    );
  }

  // Derived display values
  const popFmt     = fmtPop(j.profile?.population);
  const areaFmt    = j.profile?.area_km2 ? `${parseFloat(j.profile.area_km2).toLocaleString()} km²` : null;
  const childCount = j.children?.length ?? j.children_count ?? 0;
  const childLabel = CHILD_TYPE_LABELS[j.type] ?? "Sub-units";
  const canHaveInfra = ["woreda", "kebele"].includes(j.type);
  const isTerminal   = TERMINAL_TYPES.includes(j.type);
  const auditEntries = auditData?.data ?? [];

  // Hero content
  const heroTopLine   = j.parent ? `${j.parent.name} · ${TYPE_PROFILE_LABELS[j.type] ?? "Administrative Profile"}` : (TYPE_PROFILE_LABELS[j.type] ?? "Administrative Profile");
  const heroTagline   = j.profile?.portal_tagline || j.name_om || TYPE_TAGLINES[j.type] || "Administrative Jurisdiction";
  const heroDesc      = j.profile?.portal_description || buildDescription(j);

  return (
    <div className="w-full max-w-full space-y-0">
      
      {/* ── 1. STANDALONE TOP BREADCRUMB & ACTIONS BAR ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/la/dashboard/jurisdictions")}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-app-success hover:bg-app-success-hover border border-app-success transition-colors shrink-0 rounded-none cursor-pointer uppercase tracking-wider"
          >
            <ChevronLeft size={13} /> Back
          </button>
          <Breadcrumb items={pathSegments} />
        </div>

        {/* Action buttons on the right side of the breadcrumb line */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowMap((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold transition-colors rounded-none cursor-pointer ${
              showMap
                ? "bg-app-dark text-white"
                : "bg-white text-app-dark border border-app-muted/40 hover:bg-app-bg"
            }`}
          >
            {showMap ? <EyeOff size={12} /> : <Eye size={12} />}
            {showMap ? "Hide Spatial Map" : "Show Spatial Map"}
          </button>
          <button
            onClick={() => setPdfOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-app-dark bg-app-bg border border-app-muted/40 hover:bg-slate-200 rounded-none cursor-pointer shadow-xs transition-colors"
          >
            <FileText size={12} className="text-app-accent" /> PDF Report
          </button>
          <button
            onClick={() => navigate(`/la/dashboard/change-orders/new?jurisdiction_id=${j.id}`)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-dark hover:bg-app-accent transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <FileStack size={12} /> + Change Order
          </button>
          <button
            onClick={() => navigate(`/la/dashboard/jurisdictions/${j.id}/edit`)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <Pencil size={12} /> Edit Unit
          </button>
          <button
            onClick={() => setDeleteOpen(true)}
            title="Delete jurisdiction"
            className="flex items-center px-2.5 py-1.5 text-app-accent bg-red-50 hover:bg-red-100 transition-colors rounded-none cursor-pointer"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* ── 2. HERO BANNER & ATTACHED STAT BAR GROUP (ZERO GAP) ── */}
      <div className="w-full shadow-sm rounded-none">
        {/* Dark Navy Hero Banner with Dotted Matrix World Map Background */}
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden">
          <WorldMapBackgroundSVG />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left side: Name, Profile, Tagline */}
            <div className="lg:col-span-6 space-y-1.5">
              <div className="flex items-center gap-3 flex-wrap">
                <p className="text-[10.5px] font-black text-white/70 uppercase tracking-[0.18em]">
                  {heroTopLine}
                </p>
                <span className="font-mono text-[10.5px] font-bold text-app-light">
                  Rev #{j.revision ?? 1}
                </span>
                <span className="text-[10.5px] font-bold uppercase text-app-light">
                  {j.lifecycle_status || "published"}
                </span>
              </div>
              <h1 className="text-[28px] sm:text-[36px] font-black text-white leading-tight tracking-tight">
                {j.name}
              </h1>
              <p className="text-[13px] font-bold text-app-light tracking-wide">
                {heroTagline}
              </p>
            </div>

            {/* Right side: Cinematic Typing Summary */}
            {heroDesc && (
              <div className="lg:col-span-6">
                <CinematicTypewriter text={heroDesc} speed={20} />
              </div>
            )}
          </div>
        </div>

        {/* ── 3. LIGHT GRAY STAT BAR ATTACHED DIRECTLY UNDER HERO (ZERO GAP & NO ICONS) ── */}
        <div className="w-full bg-app-bg text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar">
          {j.profile?.population && (
            <HeroStat label="Population" value={popFmt} />
          )}
          {areaFmt && (
            <HeroStat label="Area" value={areaFmt} />
          )}
          {!isTerminal && (
            <HeroStat label={childLabel} value={childCount} />
          )}
          {canHaveInfra && (
            <HeroStat label="Properties" value={j.properties_count ?? 0} />
          )}
          {canHaveInfra && (
            <HeroStat label="Roads" value={j.roads_count ?? 0} />
          )}
          {j.profile?.elevation_m && (
            <HeroStat label="Elevation" value={`${j.profile.elevation_m.toLocaleString()} m`} />
          )}
          {j.profile?.established_year && (
            <HeroStat label="Established" value={j.profile.established_year} />
          )}
        </div>
      </div>

      {/* ── 4. NAVIGATION TABS BAR (100% CONTAINER ALIGNED, UNBORDERED) ── */}
      <div className="w-full bg-white px-4 py-0.5 sticky top-0 z-20 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {(["overview", "children", "history", "activity"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-black border-b-[2.5px] transition-all cursor-pointer rounded-none whitespace-nowrap ${
                  activeTab === tab
                    ? "border-app-accent text-app-dark"
                    : "border-transparent text-app-muted hover:text-app-dark hover:bg-slate-50"
                }`}
              >
                {tab === "overview"  && <Info size={11} />}
                {tab === "children" && <MapPin size={11} />}
                {tab === "history"  && <History size={11} />}
                {tab === "activity" && <Activity size={11} />}
                {tab === "overview"
                  ? "Overview"
                  : tab === "children"
                  ? `Sub-Jurisdictions (${childCount})`
                  : tab === "history"
                  ? `Hierarchy History (${historyVersions.length})`
                  : "Activity Log"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════ MAP ═══ (collapsed by default) */}
      {showMap && (
        <div className="py-2">
          <JurisdictionMapPanel
            jurisdiction={j}
            onChildSelect={(child) => navigate(`/la/dashboard/jurisdictions/${child.id}`)}
          />
        </div>
      )}

      {/* ═══════════════════════════════════════════ OVERVIEW & PORTAL TAB ═══ */}
      {activeTab === "overview" && (
        <div className="py-6 space-y-6">

          {/* ── LANDING PAGE MAIN 2-COLUMN SECTION ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* LEFT SIDE (2 cols): Identity, Directory, Path */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Identity & Registry Details */}
              <div className="bg-white shadow-xs rounded-none overflow-hidden">
                <div className="px-6 py-4 border-b border-[#edf2f4] flex items-center gap-3">
                  <div className="w-[3.5px] h-4 bg-app-dark" />
                  <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">Administrative Identity</h3>
                </div>
                <div className="px-6 py-3 grid grid-cols-1 md:grid-cols-2 gap-x-8">
                  <DetailRow label="System ID" value={<span className="font-mono text-[11px]">#{j.id}</span>} />
                  <DetailRow label="Type" value={<TypeBadge type={j.type} />} />
                  <DetailRow label="Code" value={<span className="font-mono font-bold text-app-dark">{j.code}</span>} />
                  <DetailRow label="Hierarchy Level" value={<span className="font-bold text-app-dark">Level {j.level}</span>} />
                  <DetailRow label="Revision" value={<span className="font-mono font-bold text-app-dark">Rev #{j.revision ?? 1}</span>} />
                  <DetailRow label="Lifecycle" value={
                    <span className="text-[11.5px] font-bold text-app-dark uppercase tracking-wider">
                      {j.lifecycle_status || "published"}
                    </span>
                  } />
                  {j.parent && (
                    <DetailRow label="Parent Jurisdiction" value={
                      <Link to={`/la/dashboard/jurisdictions/${j.parent.id}`} className="text-app-accent hover:underline font-bold">
                        {j.parent.name}
                      </Link>
                    } />
                  )}
                  <DetailRow label="Status" value={
                    <span className={`text-[11.5px] font-bold ${j.is_active ? "text-app-success" : "text-app-muted"}`}>
                      {j.is_active ? "Active" : "Inactive"}
                    </span>
                  } />
                  {j.public_id && (
                    <div className="md:col-span-2">
                      <DetailRow label="Public ID (UUIDv7)" value={
                        <span className="font-mono text-[11px] text-app-dark">{j.public_id}</span>
                      } />
                    </div>
                  )}
                  {j.full_path && (
                    <div className="md:col-span-2">
                      <DetailRow label="Administrative Path" value={
                        <span className="text-[11px] text-app-muted font-medium">{j.full_path}</span>
                      } />
                    </div>
                  )}
                  {j.full_path_code && (
                    <div className="md:col-span-2">
                      <DetailRow label="Full Path Code" value={
                        <span className="font-mono text-[10.5px] text-app-muted">{j.full_path_code}</span>
                      } />
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <DetailRow icon={Calendar} label="Registration Date" value={
                      new Date(j.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                    } />
                  </div>
                </div>
              </div>

              {/* Multi-Segment Boundary Matrix */}
              <BoundaryMatrix segments={j.profile?.boundary_segments ?? []} jurisdictionName={j.name} />

            </div>

            {/* RIGHT SIDE (1 col): Directory Profile */}
            <div className="lg:col-span-1 space-y-6">
              
              <div className="bg-white shadow-xs rounded-none overflow-hidden">
                <div className="px-6 py-4 border-b border-[#edf2f4] flex items-center gap-3">
                  <div className="w-[3.5px] h-4 bg-app-dark" />
                  <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">Directory Profile</h3>
                </div>
                <div className="divide-y divide-[#edf2f4]">
                  {j.profile?.population ? (
                    <GeoStatBlock label="Population" value={j.profile.population.toLocaleString()} sub={j.profile.population_year ? `Census ${j.profile.population_year}` : undefined} />
                  ) : null}
                  {j.profile?.area_km2 ? (
                    <GeoStatBlock label="Area" value={`${parseFloat(j.profile.area_km2).toLocaleString()} km²`} />
                  ) : null}
                  {j.profile?.elevation_m ? (
                    <GeoStatBlock label="Elevation" value={`${j.profile.elevation_m.toLocaleString()} m`} />
                  ) : null}
                  {j.latitude && j.longitude ? (
                    <GeoStatBlock label="Coordinates" value={<span className="font-mono text-[13px]">{j.latitude}</span>} sub={j.longitude} />
                  ) : null}
                  {j.profile?.timezone ? (
                    <GeoStatBlock label="Timezone" value={j.profile.timezone} />
                  ) : null}

                  {j.profile?.office_address && (
                    <div className="px-6 py-3.5">
                      <p className="flex items-center gap-1.5 text-[10.5px] text-app-muted font-black uppercase tracking-wider mb-1"><Building2 size={11} /> Office Address</p>
                      <p className="text-[12.5px] font-semibold text-app-dark">{j.profile.office_address}</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>

          <JurisdictionRoadsOverviewPanel jurisdictionId={j.id} jurisdictionName={j.name} />
        </div>
      )}

      {/* ═══════════════════════════════════════════ SUB-JURISDICTIONS TAB (RECURSIVE SUB-DATA-TABLE) ═══ */}
      {activeTab === "children" && (
        <div className="py-6 space-y-4">
          <div className="bg-white p-6 space-y-4 rounded-none shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                  Direct Sub-Jurisdictions under {j.name}
                </h3>
                <p className="text-[11.5px] text-app-muted">
                  Expand sub-levels to recursively navigate deeper administrative units.
                </p>
              </div>

              {!isTerminal && (
                <button
                  type="button"
                  onClick={() => navigate(`/la/dashboard/jurisdictions/new?parent_id=${j.id}`)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer uppercase tracking-wider"
                >
                  <Plus size={13} /> Add Sub-Jurisdiction
                </button>
              )}
            </div>

            {/* Render full SubDataTable with multi-level recursive expansion */}
            <JurisdictionChildTableRows parent={j} navigate={navigate} />
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════ HIERARCHY HISTORY / TIMELINE TAB ═══ */}
      {activeTab === "history" && (
        <div className="py-6 space-y-4">
          <div className="bg-white p-6 space-y-4 rounded-none shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
                  Temporal Hierarchy Evolution & Change History
                </h3>
                <p className="text-[11.5px] text-app-muted">
                  Immutable historical snapshots created by published administrative change orders.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/la/dashboard/change-orders/new?jurisdiction_id=${j.id}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer uppercase tracking-wider"
              >
                <Plus size={13} /> + Create Change Order
              </button>
            </div>

            {historyVersions.length > 0 ? (
              <div className="border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-slate-300 text-app-dark border-b border-app-muted font-black text-[11px] uppercase tracking-wider">
                      <th className="py-2.5 px-4">Effective Range</th>
                      <th className="py-2.5 px-4">Name Snapshot</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Parent Jurisdiction</th>
                      <th className="py-2.5 px-4">Administrative Path</th>
                      <th className="py-2.5 px-4">Change Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-app-dark bg-white">
                    {historyVersions.map((ver, idx) => (
                      <tr key={ver.id || idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-4 font-mono text-[11px] whitespace-nowrap">
                          <span className="font-bold text-app-dark">{ver.effective_from}</span>
                          <span className="text-app-muted"> → </span>
                          <span className={ver.effective_to ? "text-app-muted" : "text-emerald-700 font-bold"}>
                            {ver.effective_to || "Present (Live)"}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-bold">{ver.name_snapshot}</td>
                        <td className="py-2.5 px-4">
                          <span className="inline-flex px-1.5 py-0.5 text-[10px] font-bold bg-slate-100 border border-slate-300 rounded-none uppercase">
                            {ver.type_snapshot}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-app-muted">
                          {ver.parent?.name ? (
                            <Link to={`/la/dashboard/jurisdictions/${ver.parent.id}`} className="text-app-accent hover:underline font-bold">
                              {ver.parent.name}
                            </Link>
                          ) : (
                            <span className="italic">None (Root)</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-app-muted font-sans">
                          {ver.full_path_snapshot || "—"}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {ver.change_order ? (
                            <Link
                              to={`/la/dashboard/change-orders/${ver.change_order.id}`}
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-app-accent hover:underline"
                            >
                              <FileStack size={11} />
                              {ver.change_order.order_number}
                            </Link>
                          ) : (
                            <span className="text-[10.5px] text-app-muted">Initial Registry Baseline</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10 border border-dashed border-slate-200 space-y-2">
                <History size={24} className="text-app-muted mx-auto" />
                <p className="text-[12px] text-app-muted font-bold">No historical hierarchy version records generated yet.</p>
                <p className="text-[11px] text-app-muted max-w-sm mx-auto">
                  Hierarchy versions are permanently recorded whenever a change order is published for this jurisdiction.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════ ACTIVITY TAB ═══ */}
      {activeTab === "activity" && (
        <div className="py-6 space-y-4">
          <div className="bg-white p-6 space-y-4 rounded-none shadow-xs">
            <h3 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
              System Audit Log Activity
            </h3>
            {auditEntries.length > 0 ? (
              <div className="divide-y divide-[#edf2f4]">
                {auditEntries.map((log: any) => (
                  <div key={log.id} className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-app-dark uppercase">{log.action || "Mutation"}</span>
                      <span className="text-app-muted font-mono">{log.created_at}</span>
                    </div>
                    <p className="text-[11.5px] text-app-muted">{log.description || "System record modified"}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-app-muted font-bold text-center py-8 border border-dashed border-app-muted/30">
                No audit entries recorded for this jurisdiction.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════ MODALS ═══ */}
      <DeleteConfirmModal
        open={deleteOpen}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isPending={deleteMut.isPending}
        resourceName={j.name}
        description="All child jurisdictions, blocks, roads, and houses under this jurisdiction will be affected. This action cannot be undone."
      />
      <PdfPreviewModal
        isOpen={isPdfPreviewOpen}
        onClose={() => setPdfOpen(false)}
        selectedJurisdictions={[j]}
        allCount={1}
      />
    </div>
  );
}
