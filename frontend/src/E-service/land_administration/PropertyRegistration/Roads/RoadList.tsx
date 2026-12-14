import * as React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  RefreshCcw,
  Route,
  ChevronDown,
  X,
  Pencil,
  Trash2,
  Eye,
  ArrowUpDown,
  CheckCircle2,
  MinusCircle, ChevronUp,
  MapPin,
  Navigation2,
  Check,
  RotateCcw,
  MousePointer2,
  Waypoints,
  Info,
  Network,
  Layers,
  Settings2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Map, MapMarker, MapRoute, MapPolygon, MapFitBounds } from "@/components/ui/map";
import {
  useRoads,
  useNetworkMapRoads,
  useCreateRoad,
  useUpdateRoad,
  useDeleteRoad,
  useParentRoadCandidates,
} from "../../../../hooks/useRoads";
import { useJurisdictions, useJurisdiction } from "../../../../hooks/useJurisdictions";
import { useJurisdictionBoundary } from "../../../../hooks/useJurisdictionBoundary";
import { useJurisdictionContextBoundaries } from "../../../../hooks/useJurisdictionContextBoundaries";
import { useSystemRoot } from "../../../../hooks/useSystemSettings";
import api from "../../../../api";
import { jurisdictionApi } from "../../../../api/jurisdictions";
import type { Jurisdiction } from "../../../../api/jurisdictions";
import type { Road, RoadType } from "../../../../api/roads";
import { roadApi } from "../../../../api/roads";

import {
  DeleteConfirmModal,
  TablePagination,
  ColumnToggleMenu,
} from "@/E-service/land_administration/shared";
import { RowActionsMenu } from "@/E-service/land_administration/shared/RowActionsMenu";
import type { ColumnToggleItem } from "@/E-service/land_administration/shared/ColumnToggleMenu";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import { DEFAULT_PER_PAGE } from "@/api/pagination";

import RoadNetworkMapPanel from "./RoadNetworkMapPanel";
import RoadStreetSignModal from "./RoadStreetSignModal";
import { useRoadTypes, useRoadTypeConfig } from "../../../../hooks/useRoadTypes";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import WorldMapBackgroundSVG from "@/components/common/WorldMapBackgroundSVG";
import AnimatedRoadIcon from "@/components/common/AnimatedRoadIcon";

// ── Debounce hook ─────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// Vivid jurisdiction overlay colors — easy to spot on the road drawing map
const JURISDICTION_OVERLAY = {
  fill: "#22d3ee",
  stroke: "#0e7490",
  fillOpacity: 0.22,
  strokeWidth: 4,
  pin: "#06b6d4",
} as const;

const NEIGHBOR_OVERLAY = {
  sibling: { fill: "#a78bfa", stroke: "#7c3aed", fillOpacity: 0.1, strokeWidth: 2 },
  parent: { fill: "#94a3b8", stroke: "#475569", fillOpacity: 0.06, strokeWidth: 2 },
} as const;

// ── Road type badge — color driven by RoadTypeDefinition ─────────────────────
function RoadTypeBadge({ type, roadTypes }: { type: RoadType; roadTypes: import("../../../../api/roadTypes").RoadTypeDefinition[] }) {
  const { getConfig } = useRoadTypeConfig(roadTypes);
  const c = getConfig(type);
  const color = c.color;
  return (
    <span
      className="text-[12px] font-bold uppercase tracking-wide whitespace-nowrap"
      style={{ color }}
    >
      {c.label}
    </span>
  );
}

// ── Form ──────────────────────────────────────────────────────────────────────
interface FormValues {
  name: string;
  code: string;
  road_type: RoadType | "";
  jurisdiction_id: string;
  parent_road_id: string;
  description: string;
  is_active: boolean;
  start_latitude?: number | null;
  start_longitude?: number | null;
  end_latitude?: number | null;
  end_longitude?: number | null;
  distance_meters?: number | null;
  direction?: string | null;
  geometry_wkt?: string | null;
}

function FormField({
  label,
  required,
  error,
  children,
  hint,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
        {label} {required && <span className="text-red-500 normal-case">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
      {error && (
        <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
          ⚠ {error}
        </p>
      )}
    </div>
  );
}

const labelCls = "block text-[11px] font-bold text-app-dark mb-1.5 uppercase tracking-wider";
const inputCls =
  "w-full border border-app-muted/40 px-3 py-2 text-[12.5px] outline-none focus:border-app-accent transition-colors bg-white disabled:bg-slate-50 disabled:text-slate-500 rounded-none";
const errorCls = "text-[10px] text-app-accent mt-1 font-semibold";

// ── Geography Utilities ───────────────────────────────────────────────────────
async function calculateOSRMNearest(lat: number, lng: number) {
  const url = `https://router.project-osrm.org/nearest/v1/driving/${lng},${lat}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === "Ok" && data.waypoints?.length > 0) {
      return data.waypoints[0].location as [number, number]; // [lng, lat]
    }
  } catch (e) {
    console.error("OSRM Nearest failed", e);
  }
  return null;
}

async function calculateOSRMRoute(sLat: number, sLng: number, eLat: number, eLng: number) {
  const url = `https://router.project-osrm.org/route/v1/driving/${sLng},${sLat};${eLng},${eLat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.code !== "Ok") throw new Error("OSRM routing failed");
  
  const route = data.routes[0];
  return {
    distance: route.distance, // meters
    geometry: route.geometry.coordinates as [number, number][], // [[lng, lat], ...]
  };
}

function calculateCardinalDirection(lat1: number, lng1: number, lat2: number, lng2: number): string {
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const y = Math.sin(dLng) * Math.cos(lat2 * (Math.PI / 180));
  const x = Math.cos(lat1 * (Math.PI / 180)) * Math.sin(lat2 * (Math.PI / 180)) -
            Math.sin(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.cos(dLng);
  let brng = Math.atan2(y, x) * (180 / Math.PI);
  brng = (brng + 360) % 360;

  const directions = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
  return directions[Math.round(brng / 45) % 8];
}

function buildRoadPathFromRecord(road: Pick<Road, "geometry_wkt" | "start_latitude" | "start_longitude" | "end_latitude" | "end_longitude">): [number, number][] {
  const fromWkt = parseWKTLineString(road.geometry_wkt);
  if (fromWkt.length >= 2) return fromWkt;

  const { start_latitude, start_longitude, end_latitude, end_longitude } = road;
  if (
    start_latitude != null && start_longitude != null &&
    end_latitude != null && end_longitude != null
  ) {
    return [
      [start_longitude, start_latitude],
      [end_longitude, end_latitude],
    ];
  }

  return [];
}

function parseWKTLineString(wkt: string | null | undefined): [number, number][] {
  if (!wkt) return [];
  const match = wkt.match(/^LINESTRING\s*\((.*)\)$/i);
  if (!match) return [];
  try {
    const coordsStr = match[1];
    return coordsStr.split(',').map(pair => {
      const [lng, lat] = pair.trim().split(/\s+/).map(Number);
      return [lng, lat];
    });
  } catch {
    return [];
  }
}

function getClosestPointOnSegment(p: [number, number], a: [number, number], b: [number, number]): [number, number] {
  const atob = { x: b[0] - a[0], y: b[1] - a[1] };
  const atop = { x: p[0] - a[0], y: p[1] - a[1] };
  const len = atob.x * atob.x + atob.y * atob.y;
  if (len === 0) return a;
  const dot = atop.x * atob.x + atop.y * atob.y;
  const t = Math.min( 1, Math.max( 0, dot / len ) );
  return [a[0] + atob.x * t, a[1] + atob.y * t];
}

function getDistanceSquared(p1: [number, number], p2: [number, number]) {
  const dx = p1[0] - p2[0];
  const dy = p1[1] - p2[1];
  return dx * dx + dy * dy; 
}

function snapToPolyline(point: [number, number], polyline: [number, number][]): [number, number] {
  if (polyline.length === 0) return point;
  if (polyline.length === 1) return polyline[0];
  
  let minDistance = Infinity;
  let closestPoint = point;

  for (let i = 0; i < polyline.length - 1; i++) {
    const pt = getClosestPointOnSegment(point, polyline[i], polyline[i+1]);
    const dist = getDistanceSquared(point, pt);
    if (dist < minDistance) {
      minDistance = dist;
      closestPoint = pt;
    }
  }
  return closestPoint;
}

// ── Detail Panel (right side) ─────────────────────────────────────────────────


// ── Jurisdiction Hierarchy Tree Selector Modal ───────────────────────────────
function JurisdictionTreeModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (jurisdictionId: number, name: string, fullPath?: string) => void;
}) {
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 400);
  const isTyping = search !== debounced;
  const { data, isLoading, isFetching } = useJurisdictions({
    search: debounced || undefined,
    per_page: 300,
  });
  const showSpinner = isTyping || isLoading || isFetching;

  const jurisdictions = data?.data ?? [];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs"
            onClick={onClose}
          />
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="w-full max-w-xl bg-white border border-slate-200 shadow-2xl pointer-events-auto flex flex-col max-h-[80vh] rounded-sm overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 bg-gradient-to-r from-[#2b2d42] via-[#3a3d5a] to-[#555877] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Network size={18} className="text-app-muted" />
                  <div>
                    <h3 className="text-[14px] font-bold text-white leading-tight">Select Location from Hierarchy Tree</h3>
                    <p className="text-[11px] text-app-muted">Click any unit to assign as road location</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-1.5 text-app-muted hover:text-white hover:bg-white/10 rounded-full transition-colors">
                  <X size={16} />
                </button>
              </div>

              {/* Search */}
              <div className="p-3 bg-slate-50 border-b border-slate-200">
                <div className="relative">
                  {showSpinner ? (
                    <RefreshCcw size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-accent animate-spin" />
                  ) : (
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  )}
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, code (e.g. BLK6), or path…"
                    className="w-full pl-8 pr-8 py-2 border border-slate-300 text-[12.5px] outline-none focus:border-app-accent bg-white rounded-none"
                    autoFocus
                  />
                  {search && (
                    <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>

              {/* List / Tree */}
              <div className="flex-1 overflow-y-auto p-3 space-y-1.5 min-h-[260px]">
                {isLoading ? (
                  <div className="p-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                    <RefreshCcw size={14} className="animate-spin text-app-accent" /> Loading jurisdiction units...
                  </div>
                ) : jurisdictions.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">No jurisdiction units found matching "{search}"</div>
                ) : (
                  jurisdictions.map((j) => (
                    <div
                      key={j.id}
                      onClick={() => {
                        onSelect(j.id, j.name, j.full_path ?? undefined);
                        onClose();
                      }}
                      className="flex items-center justify-between px-3.5 py-2.5 border border-app-muted/20 hover:border-app-accent/50 hover:bg-slate-100 transition-colors cursor-pointer rounded-none group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MapPin size={14} className="text-slate-400 group-hover:text-app-accent shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-[13px] font-bold text-app-dark truncate">{j.name}</p>
                            {j.code && (
                              <span className="font-mono text-[10.5px] font-bold text-app-accent bg-transparent px-1.5 py-0.2 border border-app-accent/40 shrink-0">
                                {j.code}
                              </span>
                            )}
                          </div>
                          {j.full_path_code ? (
                            <p className="text-[10px] font-mono text-slate-400 truncate">{j.full_path_code}</p>
                          ) : j.full_path ? (
                            <p className="text-[10.5px] text-slate-400 truncate">{j.full_path}</p>
                          ) : null}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 border bg-slate-50 border-app-muted/20 text-slate-600 group-hover:bg-app-accent group-hover:text-white group-hover:border-app-accent transition-colors shrink-0">
                        {j.type.replace('_', ' ')}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button onClick={onClose} className="px-4 py-1.5 border border-slate-300 text-[12px] font-semibold text-slate-600 hover:bg-slate-100 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}


function buildLineStringWkt(path: [number, number][]): string | null {
  if (path.length < 2) return null;
  return `LINESTRING(${path.map((p) => `${p[0]} ${p[1]}`).join(", ")})`;
}

interface RoadStats {
  total: number;
  total_km: number;
  type_counts: Record<string, number>;
  jurisdictions_served: number;
  active_count: number;
  inactive_count: number;
}

type FlattenedRoad = Road & {
  isChild?: boolean;
  depth?: number;
  hasChildren?: boolean;
  isExpanded?: boolean;
};

export default function RoadList() {
  const location = useLocation();
  const searchParams = React.useMemo(() => new URLSearchParams(location.search), [location.search]);
  const urlJurisdictionId = searchParams.get("jurisdiction_id");
  const urlAction = searchParams.get("action");

  const [searchInput, setSearchInput]     = React.useState("");
  const [typeFilter, setTypeFilter]       = React.useState<RoadType | "">("");
  const [statusFilter, setStatusFilter]   = React.useState<"active" | "inactive" | "">("");
  const [jurisdictionFilter, setJurisdictionFilter] = React.useState<number | undefined>(
    urlJurisdictionId ? Number(urlJurisdictionId) : undefined
  );
  const [page, setPage]                   = React.useState(1);
  const [perPage, setPerPage]             = React.useState<number>(DEFAULT_PER_PAGE);
  const [sortField, setSortField]         = React.useState<"name" | "road_type" | "created_at">("created_at");
  const [sortDir, setSortDir]             = React.useState<"asc" | "desc">("desc");

  const [deleteTarget, setDeleteTarget]   = React.useState<Road | null>(null);

  // ── Road type definitions — dynamic, admin-managed ──
  const { data: roadTypes = [] } = useRoadTypes();
  const { getConfig: getRoadTypeConfig } = useRoadTypeConfig(roadTypes);
  const { data: systemRoot } = useSystemRoot();
  const { data: filterJurisdiction } = useJurisdiction(jurisdictionFilter);

  const navigate = useNavigate();

  const breadcrumbItems: BreadcrumbItem[] = React.useMemo(() => {
    const activeUnit = filterJurisdiction || systemRoot;
    if (!activeUnit) {
      return [{ label: "Roads", isLast: true }];
    }

    const names = activeUnit.full_path
      ? activeUnit.full_path.split(/\s*→\s*|\s*\/\s*/).map((s: string) => s.trim()).filter(Boolean)
      : [activeUnit.name];
    const codes = activeUnit.full_path_code
      ? activeUnit.full_path_code.split(/[-/]/).filter(Boolean)
      : [activeUnit.code ?? ""];

    let segments = names.map((name: string, idx: number) => ({
      name,
      code: codes[idx] || "",
    }));

    if (systemRoot) {
      const rootIndex = segments.findIndex(
        (seg: { name: string; code: string }) =>
          seg.name.toLowerCase() === systemRoot.name.toLowerCase() ||
          (systemRoot.code && seg.code === systemRoot.code)
      );
      if (rootIndex !== -1) {
        segments = segments.slice(rootIndex);
      }
    }

    const items: BreadcrumbItem[] = segments.map((seg: { name: string; code: string }) => ({
      label: seg.name,
      code: seg.code,
      isLast: false,
    }));

    items.push({ label: "Roads", isLast: true });
    return items;
  }, [filterJurisdiction, systemRoot]);

  const handleBreadcrumbBack = React.useCallback(() => {
    if (!jurisdictionFilter) return;
    setJurisdictionFilter(undefined);
    setPage(1);
    navigate("/la/dashboard/roads", { replace: true });
  }, [jurisdictionFilter, navigate]);

  React.useEffect(() => {
    if (urlJurisdictionId) {
      setJurisdictionFilter(Number(urlJurisdictionId));
    }
    if (urlAction === "create") {
      navigate("/la/dashboard/roads/new");
    }
  }, [urlJurisdictionId, urlAction, navigate]);



  const handleSortClick = (field: "name" | "road_type" | "created_at") => {
    if (sortField === field) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir(field === "created_at" ? "desc" : "asc");
    }
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setTypeFilter("");
    setStatusFilter("");
    setJurisdictionFilter(undefined);
    setPage(1);
  };
  const hasActiveFilters = !!(searchInput || typeFilter || statusFilter || jurisdictionFilter);

  const debouncedSearch = useDebounce(searchInput, 400);
  React.useEffect(() => setPage(1), [debouncedSearch, typeFilter, statusFilter, jurisdictionFilter]);

  // ── Data ──
  const result = useRoads({
    search:          debouncedSearch || undefined,
    road_type:       typeFilter      || undefined,
    status:          statusFilter    || undefined,
    jurisdiction_id: jurisdictionFilter,
    page,
    per_page:        perPage,
    sort:            sortField,
    direction:       sortDir,
  });
  const { isLoading, isError, isFetching, refetch } = result;
  const roads = result.data?.data ?? [];
  const meta  = result.data?.meta;

  const [expandedRows, setExpandedRows] = React.useState<number[]>([]);
  const toggleRow = (id: number) => {
    setExpandedRows(prev => prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]);
  };

  const hierarchicalRoads = React.useMemo(() => {
    if (debouncedSearch || typeFilter || jurisdictionFilter || statusFilter) {
      return roads.map(r => ({ road: r, children: [] as Road[], depth: 0 }));
    }
    const byId: Record<number, Road> = {};
    roads.forEach(r => { byId[r.id] = r; });
    const childrenOf: Record<number, Road[]> = {};
    roads.forEach(r => {
      if (r.parent_road_id && byId[r.parent_road_id]) {
        if (!childrenOf[r.parent_road_id]) childrenOf[r.parent_road_id] = [];
        childrenOf[r.parent_road_id].push(r);
      }
    });
    const topLevel = roads.filter(r => !r.parent_road_id || !byId[r.parent_road_id]);
    const result: { road: Road; children: Road[]; depth: number }[] = [];
    const assigned = new Set<number>();
    const flattenTree = (road: Road, depth: number) => {
      const ch = childrenOf[road.id] ?? [];
      ch.forEach(c => assigned.add(c.id));
      result.push({ road, children: ch, depth });
      ch.forEach(child => flattenTree(child, depth + 1));
    };
    topLevel.forEach(r => { assigned.add(r.id); flattenTree(r, 0); });
    roads.forEach(r => {
      if (!assigned.has(r.id)) result.push({ road: r, children: childrenOf[r.id] ?? [], depth: 0 });
    });
    return result;
  }, [roads, debouncedSearch, typeFilter, jurisdictionFilter, statusFilter]);

  const flattenedRoads = React.useMemo(() => {
    const list: (Road & { isChild?: boolean; depth?: number; hasChildren?: boolean; isExpanded?: boolean })[] = [];
    // Build a set of expanded ancestor IDs to control child visibility
    const expandedSet = new Set(expandedRows);
    hierarchicalRoads.forEach(({ road, children, depth }) => {
      // Only show this row if all ancestors are expanded
      // For depth 0 always show; for depth N check parent is in expandedSet
      let show = true;
      if (depth > 0 && road.parent_road_id) {
        // Walk up: every ancestor must be expanded
        let parentId: number | null = road.parent_road_id;
        while (parentId !== null) {
          if (!expandedSet.has(parentId)) { show = false; break; }
          const parentRow = hierarchicalRoads.find(r => r.road.id === parentId);
          parentId = parentRow?.road.parent_road_id ?? null;
        }
      }
      if (show) {
        list.push({
          ...road,
          isChild: depth > 0,
          depth,
          hasChildren: children.length > 0,
          isExpanded: expandedSet.has(road.id),
        });
      }
    });
    return list;
  }, [hierarchicalRoads, expandedRows]);

  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
  const [visibleColumns, setVisibleColumns] = React.useState<Record<string, boolean>>({
    code: true,
    type: true,
    jurisdiction: true,
    parent_road: true,
    jurisdictions: true,
    status: true,
    date: true,
  });

  const columnToggleItems: ColumnToggleItem[] = [
    { id: "code", label: "Code", visible: visibleColumns.code !== false, toggle: () => setVisibleColumns((v) => ({ ...v, code: !v.code })) },
    { id: "type", label: "Type", visible: visibleColumns.type !== false, toggle: () => setVisibleColumns((v) => ({ ...v, type: !v.type })) },
    { id: "jurisdiction", label: "Jurisdiction", visible: visibleColumns.jurisdiction !== false, toggle: () => setVisibleColumns((v) => ({ ...v, jurisdiction: !v.jurisdiction })) },
    { id: "parent_road", label: "Parent Road", visible: visibleColumns.parent_road !== false, toggle: () => setVisibleColumns((v) => ({ ...v, parent_road: !v.parent_road })) },
    { id: "jurisdictions", label: "Jurisdictions", visible: visibleColumns.jurisdictions !== false, toggle: () => setVisibleColumns((v) => ({ ...v, jurisdictions: !v.jurisdictions })) },
    { id: "status", label: "Status", visible: visibleColumns.status !== false, toggle: () => setVisibleColumns((v) => ({ ...v, status: !v.status })) },
    { id: "date", label: "Added Date", visible: visibleColumns.date !== false, toggle: () => setVisibleColumns((v) => ({ ...v, date: !v.date })) },
  ];

  const tableColumns: ColumnDef<FlattenedRoad>[] = [
    {
      id: "name",
      header: "Road Name",
      sortable: true,
      cell: (r) => (
        <div
          className="flex items-center gap-2 cursor-pointer w-full group/cell py-1.5"
          onClick={(e) => {
            e.stopPropagation();
            if (r.hasChildren) toggleRow(r.id);
          }}
        >
          {/* Indentation — depth-based, 16px per level */}
          {(r.depth ?? 0) > 0 && (
            <div className="flex items-center shrink-0" style={{ width: `${(r.depth ?? 1) * 16}px` }}>
              <div className="w-3 h-4 border-b-2 border-l-2 border-app-muted rounded-bl-sm ml-auto mr-1 opacity-40"></div>
            </div>
          )}
          {r.hasChildren ? (
            <div className="w-5 h-5 flex items-center justify-center bg-white border border-app-muted/30 group-hover/cell:border-app-muted group-hover/cell:bg-slate-100 transition-colors shrink-0">
              {r.isExpanded ? <ChevronDown size={14} className="text-app-dark" /> : <ChevronDown size={14} className="-rotate-90 text-app-muted" />}
            </div>
          ) : (
            <div className="w-5 h-5 flex items-center justify-center shrink-0">
              <Route size={13} className="text-app-muted opacity-50" />
            </div>
          )}
          <p className="text-[12px] font-bold truncate max-w-[240px] text-app-dark">
            {r.name}
          </p>
        </div>
      ),
    },
    {
      id: "code",
      header: "Code",
      sortable: true,
      visible: visibleColumns.code !== false,
      cell: (r) => r.code ? (
        <span className="font-mono text-[12px] font-bold text-app-accent whitespace-nowrap">
          {r.code}
        </span>
      ) : <span className="text-[11px] text-slate-300">—</span>,
    },
    {
      id: "road_type",
      header: "Type",
      sortable: true,
      visible: visibleColumns.type !== false,
      cell: (r) => <RoadTypeBadge type={r.road_type} roadTypes={roadTypes} />,
    },
    {
      id: "jurisdiction",
      header: "Jurisdiction",
      visible: visibleColumns.jurisdiction !== false,
      cell: (r) => (
        <span className="text-[12.5px] font-semibold text-app-dark">
          {r.jurisdiction?.name ?? "—"}
        </span>
      ),
    },
    {
      id: "parent_road",
      header: "Parent Road",
      visible: visibleColumns.parent_road !== false,
      cell: (r) => r.parent_road ? (
        <span className="text-[12px] text-app-dark font-medium truncate max-w-[150px]">
          {r.parent_road.name}
        </span>
      ) : <span className="text-[11px] text-slate-300 italic">Top-level</span>,
    },
    {
      id: "jurisdictions",
      header: "Jurisdictions",
      visible: visibleColumns.jurisdictions !== false,
      cell: (r) => (
        <span className="text-[12.5px] font-semibold text-slate-600">
          {r.served_jurisdictions?.length ?? 0}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      visible: visibleColumns.status !== false,
      cell: (r) => (
        <span className={`text-[12px] font-bold uppercase tracking-wider whitespace-nowrap ${
          r.is_active ? "text-app-success" : "text-slate-400"
        }`}>
          {r.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      id: "created_at",
      header: "Added",
      sortable: true,
      visible: visibleColumns.date !== false,
      cell: (r) => (
        <span className="text-[11px] text-slate-400 whitespace-nowrap">
          {r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
        </span>
      ),
    },
    {
      id: "actions",
      header: <span className="text-right block">Actions</span>,
      cell: (r) => (
        <div className={`flex justify-end whitespace-nowrap ${r.isChild ? 'opacity-40 group-hover:opacity-100 transition-opacity' : ''}`} onClick={(e) => e.stopPropagation()}>
          <RowActionsMenu
            label="Action"
            buttonClassName="px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1 shadow-xs"
            actions={[
              {
                label: "Street Sign",
                icon: Navigation2,
                onClick: () => setSignRoad(r),
              },
              {
                label: "View Details",
                icon: Eye,
                onClick: () => navigate(`/la/dashboard/roads/${r.id}`),
              },
              {
                label: "Edit Road",
                icon: Pencil,
                onClick: () => openEdit(r),
              },
              {
                label: "Delete Road",
                icon: Trash2,
                destructive: true,
                divider: true,
                onClick: () => setDeleteTarget(r),
              },
            ]}
          />
        </div>
      ),
    },
  ];



  const { data: jurisdictionsData } = useJurisdictions({ per_page: 200 });

  const openCreate = () => navigate("/la/dashboard/roads/new");
  const openEdit   = (r: Road) => navigate(`/la/dashboard/roads/${r.id}/edit`);

  const deleteMut = useDeleteRoad();
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Road deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete road");
    }
  };

  // ── Road stats derived from loaded roads ─────────────────────────────────────
  const roadStats = React.useMemo((): RoadStats => {
    const allRoads = roads;
    const totalDistMeters = allRoads.reduce((s, r) => s + (r.distance_meters ?? 0), 0);
    const typeCounts: Record<string, number> = {};
    allRoads.forEach(r => { typeCounts[r.road_type] = (typeCounts[r.road_type] ?? 0) + 1; });
    return {
      total: meta?.total ?? allRoads.length,
      total_km: Math.round((totalDistMeters / 1000) * 10) / 10,
      type_counts: typeCounts,
      jurisdictions_served: allRoads.reduce((s, r) => s + (r.served_jurisdictions?.length ?? 0), 0),
      active_count: allRoads.filter(r => r.is_active).length,
      inactive_count: allRoads.filter(r => !r.is_active).length,
    };
  }, [roads, meta]);

  const [networkMapOpen, setNetworkMapOpen] = React.useState(false);

  const { roads: networkMapRoads, isLoading: networkMapLoading } = useNetworkMapRoads(
    {
      search: debouncedSearch || undefined,
      road_type: typeFilter || undefined,
      status: statusFilter || undefined,
      jurisdiction_id: jurisdictionFilter,
      sort: sortField,
      direction: sortDir,
    },
    networkMapOpen
  );
  const [signRoad, setSignRoad] = React.useState<Road | null>(null);

  return (
    <div className="w-full max-w-full space-y-0">
      <Breadcrumb
        items={breadcrumbItems}
        onBack={handleBreadcrumbBack}
        canBack={Boolean(jurisdictionFilter)}
        actionButton={
          <>
            <button
              onClick={() => setNetworkMapOpen(v => !v)}
              className={`flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold transition-colors rounded-none shadow-xs cursor-pointer ${
                networkMapOpen
                  ? 'bg-app-dark text-white border border-app-dark'
                  : 'bg-white text-app-dark border border-app-muted/30 hover:bg-slate-100'
              }`}
              title="Toggle network overview map"
            >
              <Layers size={12} />
              {networkMapOpen ? 'Hide Map' : 'Network Map'}
            </button>
            <button
              onClick={() => navigate("/la/dashboard/road-types")}
              className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 transition-colors rounded-none shadow-xs cursor-pointer"
              title="Manage road type definitions"
            >
              <Settings2 size={12} /> Manage Types
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer"
            >
              <Plus size={12} /> Add Road
            </button>
          </>
        }
      />

      {/* ── 2. HERO BANNER & ATTACHED STAT BAR GROUP (ZERO GAP) ── */}
      <div className="w-full shadow-sm rounded-none">
        {/* Dark Navy Hero Banner with Styled World Map Background */}
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="road-list-map-mask" patternId="road-list-hex-dots" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                <AnimatedRoadIcon size={24} className="text-app-light" />
                <span>Road & Transportation Network Ledger</span>
              </h1>
              <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">
                Master arterial cadastre ledger for road corridors, jurisdiction traversal routing, and infrastructure assets.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-white px-2.5 py-1 border border-white/20 bg-black/20 shrink-0">
                {roadStats.total} Corridors
              </span>
            </div>
          </div>
        </div>

        {/* Attached Zero-Gap Stat Bar */}
        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TOTAL CORRIDORS</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{roadStats.total}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TOTAL NETWORK</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{roadStats.total_km} km</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">JURISDICTIONS SERVED</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{roadStats.jurisdictions_served}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">ACTIVE CORRIDORS</p>
            <p className="text-[12px] font-black leading-tight text-app-success">{roadStats.active_count}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">INACTIVE / PLANNED</p>
            <p className="text-[12px] font-black leading-tight text-app-muted">{roadStats.inactive_count}</p>
          </div>
        </div>
      </div>

      {/* ── Network Map Panel ── */}
      <RoadNetworkMapPanel
        roads={networkMapRoads}
        isOpen={networkMapOpen}
        isLoading={networkMapLoading}
        onClose={() => setNetworkMapOpen(false)}
      />

      {/* ── Main Layout ── */}
      <div className="flex gap-3 items-start relative pt-3">
        <div className="flex-1 min-w-0 space-y-2">
          {/* Filters Bar */}
          <div className="py-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
              <div className="relative flex-1 min-w-[140px] max-w-[240px]">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
                  placeholder="Search roads..."
                  className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[12px] outline-none focus:border-app-accent rounded-none"
                />
              </div>

              <select
                value={jurisdictionFilter ?? ""}
                onChange={(e) => {
                  setJurisdictionFilter(e.target.value ? Number(e.target.value) : undefined);
                  setPage(1);
                }}
                className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none max-w-[150px]"
              >
                <option value="">All Jurisdictions</option>
                {jurisdictionsData?.data.map((j: Jurisdiction) => (
                  <option key={j.id} value={j.id}>{j.name}</option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as RoadType | ""); setPage(1); }}
                className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none max-w-[120px]"
              >
                <option value="">All Types</option>
                {roadTypes.map((t) => (
                  <option key={t.code} value={t.code}>{t.label}</option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as "active" | "inactive" | ""); setPage(1); }}
                className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-2.5 py-1.5 text-[11px] font-bold text-app-accent hover:bg-slate-100 transition-colors rounded-none cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 border-l border-app-muted/30 pl-2">
              <ColumnToggleMenu columns={columnToggleItems} />
              <button
                onClick={() => refetch()}
                className="p-1.5 text-app-muted hover:text-app-accent hover:bg-slate-100 transition-colors cursor-pointer rounded-none"
                title="Refresh Data"
              >
                <RefreshCcw size={13} className={isFetching ? "animate-spin text-app-accent" : ""} />
              </button>
            </div>
          </div>

          {/* Table */}
          <DataTable<Road & { isChild?: boolean; hasChildren?: boolean; isExpanded?: boolean }>
            data={flattenedRoads}
            columns={tableColumns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            isError={isError}
            onRetry={refetch}
            selectedIds={selectedIds}
            onToggleSelectId={(id) => setSelectedIds((prev) => prev.includes(Number(id)) ? prev.filter(i => i !== Number(id)) : [...prev, Number(id)])}
            onToggleSelectAll={() => setSelectedIds(flattenedRoads.map(r => r.id))}
            onRowClick={(r) => {
              if (r.hasChildren) toggleRow(r.id);
              navigate(`/la/dashboard/roads/${r.id}`);
            }}
            sortDir={sortDir}
            sortColumn={sortField}
            onSortChange={(colId) => {
              const sf = colId === "road_type" ? "road_type" : colId === "created_at" ? "created_at" : "name";
              handleSortClick(sf);
            }}
            page={page}
            perPage={perPage}
            rowClassName={(r, isSelected) => {
              if (r.isChild) {
                return `bg-white hover:bg-slate-100 border-b border-app-muted/20 group ${isSelected ? "bg-slate-100 border-l-[3.5px] border-app-muted text-app-dark font-bold" : "border-l-[3.5px] border-transparent"}`;
              }
              return `group border-b border-app-muted/20 transition-colors ${
                r.isExpanded ? "bg-slate-50" : "bg-white hover:bg-slate-100"
              } ${isSelected ? "bg-slate-100 border-l-[3.5px] border-app-muted text-app-dark font-bold" : "border-l-[3.5px] border-transparent"}`;
            }}
            pagination={
              meta && (
                <TablePagination
                  meta={meta}
                  onPageChange={setPage}
                  onPerPageChange={(pp) => { setPerPage(pp); setPage(1); }}
                />
              )
            }
          />
        </div>
      </div>



      {/* ── Delete confirmation ── */}
      <DeleteConfirmModal
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isPending={deleteMut.isPending}
        resourceName={deleteTarget?.name}
        description="All properties and jurisdictions associated with this road will lose their road reference. This action cannot be undone."
      />

      {/* ── Street Sign Generator Modal ── */}
      <RoadStreetSignModal road={signRoad} onClose={() => setSignRoad(null)} />
    </div>
  );
}
