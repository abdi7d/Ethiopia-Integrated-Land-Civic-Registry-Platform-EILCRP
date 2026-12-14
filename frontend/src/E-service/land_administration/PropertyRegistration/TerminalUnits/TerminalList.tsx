import * as React from "react";
import {
  Plus, Search, RefreshCcw, Pencil, Trash2,
  Eye, X, Home, Route, MapPin, FolderTree
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { useJurisdictions } from "../../../../hooks/useJurisdictions";
import type { Jurisdiction } from "../../../../api/jurisdictions";
import { TablePagination, ColumnToggleMenu } from "@/E-service/land_administration/shared";
import { RowActionsMenu } from "@/E-service/land_administration/shared/RowActionsMenu";
import type { ColumnToggleItem } from "@/E-service/land_administration/shared/ColumnToggleMenu";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { DEFAULT_PER_PAGE } from "@/api/pagination";

// ── Debounce hook ─────────────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/** Formats the address path cleanly without duplicating the terminal code at the end */
function formatTerminalAddressPath(fullPathCode?: string | null, code?: string | null): string {
  if (!fullPathCode) return code || "—";
  if (!code) return fullPathCode;
  const path = fullPathCode.trim();
  const c = code.trim();
  if (path.endsWith("/" + c) || path.endsWith("-" + c) || path.endsWith(c)) {
    return path;
  }
  return `${path}/${c}`;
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
          <pattern id="terminal-list-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>
          <mask id="terminal-list-world-map-mask">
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
        <rect width="1000" height="400" fill="url(#terminal-list-hex-dots)" mask="url(#terminal-list-world-map-mask)" />
        <circle cx="530" cy="220" r="5" stroke="#C1121F" strokeWidth="2" fill="none" opacity="0.85" />
        <circle cx="530" cy="220" r="1.5" fill="#C1121F" opacity="0.9" />
      </svg>
    </>
  );
}

export default function TerminalList() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = React.useState("");
  const [jurisdictionFilter, setJurisdictionFilter] = React.useState<number | undefined>();
  const [statusFilter, setStatusFilter] = React.useState<"active" | "inactive" | "">("");
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState<number>(DEFAULT_PER_PAGE);
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  const [sortField, setSortField] = React.useState<"created_at" | "name" | "code">("created_at");

  const debouncedSearch = useDebounce(searchInput, 400);
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, jurisdictionFilter, statusFilter, sortField, sortDir]);

  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
  const [visibleColumns, setVisibleColumns] = React.useState<Record<string, boolean>>({
    code: true,
    address: true,
    jurisdiction: true,
    road: true,
    properties: true,
    date: true,
    status: true,
  });

  const columnToggleItems: ColumnToggleItem[] = [
    { id: "code", label: "Code", visible: visibleColumns.code !== false, toggle: () => setVisibleColumns((v) => ({ ...v, code: !v.code })) },
    { id: "address", label: "Address Path", visible: visibleColumns.address !== false, toggle: () => setVisibleColumns((v) => ({ ...v, address: !v.address })) },
    { id: "jurisdiction", label: "Jurisdiction", visible: visibleColumns.jurisdiction !== false, toggle: () => setVisibleColumns((v) => ({ ...v, jurisdiction: !v.jurisdiction })) },
    { id: "road", label: "Road", visible: visibleColumns.road !== false, toggle: () => setVisibleColumns((v) => ({ ...v, road: !v.road })) },
    { id: "properties", label: "Properties", visible: visibleColumns.properties !== false, toggle: () => setVisibleColumns((v) => ({ ...v, properties: !v.properties })) },
    { id: "date", label: "Registered Date", visible: visibleColumns.date !== false, toggle: () => setVisibleColumns((v) => ({ ...v, date: !v.date })) },
    { id: "status", label: "Status", visible: visibleColumns.status !== false, toggle: () => setVisibleColumns((v) => ({ ...v, status: !v.status })) },
  ];

  const result = useJurisdictions({
    search: debouncedSearch || undefined,
    parent_id: jurisdictionFilter,
    is_terminal: true,
    flat: true,
    with: "parent,road",
    status: statusFilter || undefined,
    page,
    per_page: perPage,
    sort: sortField,
    direction: sortDir,
  });

  const { isLoading, isError, isFetching, refetch } = result;
  const terminals = result.data?.data ?? [];
  const meta = result.data?.meta;

  const { data: parentsData } = useJurisdictions({ per_page: 500 });

  const tableColumns: ColumnDef<Jurisdiction>[] = [
    {
      id: "name",
      header: "Terminal Unit Name",
      sortable: true,
      cell: (b) => (
        <p className="text-[12.5px] font-bold truncate max-w-[200px] transition-colors text-app-dark hover:text-app-accent">
          {b.name}
        </p>
      ),
    },
    {
      id: "code",
      header: "Code",
      sortable: true,
      visible: visibleColumns.code !== false,
      cell: (b) => (
        <span className="font-mono text-[11px] font-bold text-app-dark whitespace-nowrap">
          {b.code}
        </span>
      ),
    },
    {
      id: "address",
      header: "Address Path",
      visible: visibleColumns.address !== false,
      cell: (b) => (
        <span className="font-mono text-[10px] font-semibold text-app-muted whitespace-nowrap">
          {formatTerminalAddressPath(b.full_path_code, b.code)}
        </span>
      ),
    },
    {
      id: "jurisdiction",
      header: "Parent Jurisdiction",
      visible: visibleColumns.jurisdiction !== false,
      cell: (b) =>
        b.parent ? (
          <div>
            <p className="text-[12px] font-bold text-app-dark truncate max-w-[150px]">
              {b.parent.name}
            </p>
            <p className="text-[10px] text-app-muted font-medium">
              {b.parent.type?.replace("_", " ").toUpperCase()}
            </p>
          </div>
        ) : (
          <span className="text-[11px] text-app-muted italic">—</span>
        ),
    },
    {
      id: "road",
      header: "Road",
      visible: visibleColumns.road !== false,
      cell: (b) =>
        b.road ? (
          <div className="flex items-center gap-1.5">
            <Route size={12} className="text-app-muted shrink-0" />
            <span className="text-[12px] text-app-dark font-medium truncate max-w-[130px]">
              {b.road.name}
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-app-muted italic">No road</span>
        ),
    },
    {
      id: "properties",
      header: "Properties",
      visible: visibleColumns.properties !== false,
      cell: (b) => (
        <div className="flex items-center gap-1.5">
          <Home size={12} className="text-app-muted shrink-0" />
          <span className="text-[12.5px] font-bold text-app-dark">
            {b.properties_count ?? 0}
          </span>
        </div>
      ),
    },
    {
      id: "date",
      header: "Registered Date",
      sortable: true,
      visible: visibleColumns.date !== false,
      cell: (b) => (
        <span className="text-[11.5px] text-app-dark font-medium whitespace-nowrap">
          {b.created_at
            ? new Date(b.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      visible: visibleColumns.status !== false,
      cell: (b) => (
        <span
          className={`text-[11px] font-extrabold whitespace-nowrap ${
            b.is_active ? "text-app-success" : "text-app-muted"
          }`}
        >
          {b.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      id: "actions",
      header: <span className="text-right block">Actions</span>,
      cell: (b) => {
        const targetId = b.public_id || b.id;
        return (
          <div className="flex justify-end whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
            <RowActionsMenu
              label="Action"
              buttonClassName="px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1 shadow-xs"
              actions={[
                {
                  label: "View Details",
                  icon: Eye,
                  onClick: () => {
                    if (targetId) {
                      navigate(`/la/dashboard/terminals/${targetId}`);
                    }
                  },
                },
                {
                  label: "Propose Rename",
                  icon: Pencil,
                  onClick: () => {
                    if (targetId) {
                      navigate(`/la/dashboard/change-orders/new?change_type=rename&jurisdiction_public_id=${targetId}`);
                    }
                  },
                },
                {
                  label: "Propose Reparent",
                  icon: FolderTree,
                  onClick: () => {
                    if (targetId) {
                      navigate(`/la/dashboard/change-orders/new?change_type=reparent&jurisdiction_public_id=${targetId}`);
                    }
                  },
                },
                {
                  label: "Boundary Revision",
                  icon: MapPin,
                  onClick: () => {
                    if (targetId) {
                      navigate(`/la/dashboard/change-orders/new?change_type=boundary_revision&jurisdiction_public_id=${targetId}`);
                    }
                  },
                },
                {
                  label: "Dissolution / Retire",
                  icon: Trash2,
                  destructive: true,
                  divider: true,
                  onClick: () => {
                    if (targetId) {
                      navigate(`/la/dashboard/change-orders/new?change_type=dissolution&jurisdiction_public_id=${targetId}`);
                    }
                  },
                },
              ]}
            />
          </div>
        );
      },
    },
  ];

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", onClick: () => navigate("/la/dashboard") },
    { label: "Land Administration", onClick: () => navigate("/la/dashboard/jurisdictions") },
    { label: "Terminal Units Directory", isLast: true },
  ];

  const hasFilters = !!debouncedSearch || !!jurisdictionFilter || !!statusFilter;

  return (
    <div className="w-full max-w-full space-y-3 font-sans">
      {/* ── 1. STANDALONE TOP BREADCRUMB & REGISTRATION ACTION (AGENTS.md Rule 7 & 8) ── */}
      <Breadcrumb
        items={breadcrumbs}
        onBack={() => navigate("/la/dashboard")}
        actionButton={
          <button
            onClick={() => navigate("/la/dashboard/jurisdictions")}
            title="Create a new terminal jurisdiction in the administrative hierarchy"
            className="flex items-center gap-1.5 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shadow-xs rounded-none cursor-pointer uppercase tracking-wider"
          >
            <Plus size={12} /> Add Terminal Unit
          </button>
        }
      />

      {/* ── 2. THIN DARK NAVY HERO BANNER WITH DOTTED MATRIX SVG MASK (AGENTS.md Rule 8) ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-xs rounded-none px-6 py-4 overflow-hidden">
        <WorldMapBackgroundSVG />

        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[18px] font-black text-white font-display uppercase tracking-tight">
              Terminal Administrative Units Registry
            </h1>
            <p className="text-[11.5px] text-app-light/90 font-medium mt-0.5">
              Authoritative terminal jurisdictions (is_terminal = true) where cadastral parcels and property numbers are registered.
            </p>
          </div>
          <span className="text-[11.5px] font-mono font-bold text-white shrink-0 bg-white/10 px-3 py-1 border border-white/20">
            {meta?.total ?? terminals.length} Registered Units
          </span>
        </div>
      </div>

      {/* ── 3. UNIFIED FILTER TOOLBAR (AGENTS.md Rule 8) ── */}
      <div className="py-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1 min-w-[160px] max-w-[260px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search terminal units..."
              className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[12px] outline-none focus:border-app-accent rounded-none bg-white font-medium text-app-dark"
            />
          </div>

          <select
            value={jurisdictionFilter ?? ""}
            onChange={(e) => {
              setJurisdictionFilter(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none max-w-[200px]"
          >
            <option value="">All Parent Jurisdictions</option>
            {parentsData?.data?.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name} ({j.type?.replace("_", " ")})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "active" | "inactive" | "");
              setPage(1);
            }}
            className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          {hasFilters && (
            <button
              onClick={() => {
                setSearchInput("");
                setJurisdictionFilter(undefined);
                setStatusFilter("");
                setPage(1);
              }}
              className="flex items-center gap-1 text-[11px] font-bold text-app-accent hover:bg-slate-100 transition-colors px-2 py-1 rounded-none cursor-pointer"
            >
              <X size={12} /> Clear Filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 border-l border-app-muted/30 pl-2">
          <ColumnToggleMenu columns={columnToggleItems} />
          {isFetching && <RefreshCcw size={13} className="animate-spin text-app-muted" />}
        </div>
      </div>

      {/* ── 4. TABLE VIEW ── */}
      <DataTable<Jurisdiction>
        data={terminals}
        columns={tableColumns}
        getRowId={(b) => b.id}
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        selectedIds={selectedIds}
        onToggleSelectId={(id) =>
          setSelectedIds((prev) =>
            prev.includes(Number(id)) ? prev.filter((i) => i !== Number(id)) : [...prev, Number(id)]
          )
        }
        onToggleSelectAll={() => setSelectedIds(terminals.map((b) => b.id))}
        onRowClick={(b) => {
          const targetId = b.public_id || b.id;
          if (targetId) {
            navigate(`/la/dashboard/terminals/${targetId}`);
          }
        }}
        sortDir={sortDir}
        sortColumn={sortField}
        onSortChange={(colId) => {
          if (sortField === colId) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
          } else {
            setSortField(colId as any);
            setSortDir("asc");
          }
          setPage(1);
        }}
        page={page}
        perPage={perPage}
        emptyState={
          <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
            <div className="w-16 h-16 mb-4 flex items-center justify-center bg-slate-50 border border-slate-200">
              <Home size={28} className="text-app-accent" />
            </div>
            <h3 className="text-[15px] font-black text-app-dark uppercase tracking-wide">
              {hasFilters ? "No Matching Terminal Units Found" : "No Terminal Units Registered"}
            </h3>
            <p className="text-[12px] text-app-muted mt-1.5 leading-relaxed font-medium">
              {hasFilters
                ? "No terminal units match your search query or jurisdiction filter. Try adjusting your filters."
                : "Terminal units define operational zoning clusters where property numbers are sequenced. Create your first terminal unit in the administrative hierarchy to enable property registration."}
            </p>
            <div className="mt-5 flex items-center gap-2">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setJurisdictionFilter(undefined);
                    setStatusFilter("");
                    setPage(1);
                  }}
                  className="px-4 py-2 bg-app-accent hover:bg-app-accent-dark text-white font-bold text-xs uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs"
                >
                  Clear All Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/la/dashboard/jurisdictions")}
                  className="px-4 py-2 bg-app-accent hover:bg-app-accent-dark text-white font-bold text-xs uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <Plus size={14} /> Add Terminal Unit
                </button>
              )}
            </div>
          </div>
        }
        pagination={
          meta && (
            <TablePagination
              meta={meta}
              onPageChange={setPage}
              onPerPageChange={(pp) => {
                setPerPage(pp);
                setPage(1);
              }}
            />
          )
        }
      />
    </div>
  );
}