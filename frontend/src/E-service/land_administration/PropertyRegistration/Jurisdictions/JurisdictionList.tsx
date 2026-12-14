import * as React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Plus, RefreshCcw, Building2, Search, MapPin, Download,
  FileText, FolderOpen, PanelLeftClose, PanelLeftOpen, ChevronLeft, ArrowRight,
  Eye, Edit3, Trash2, ChevronRight, ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  useJurisdictions, useCreateJurisdiction, useUpdateJurisdiction,
  useDeleteJurisdiction, useJurisdictionTree,
} from "@/hooks/useJurisdictions";
import { jurisdictionApi } from "@/api/jurisdictions";
import type { Jurisdiction, JurisdictionType, CreateJurisdictionPayload } from "@/api/jurisdictions";
import { DeleteConfirmModal, TablePagination, ColumnToggleMenu } from "@/E-service/land_administration/shared";
import { RowActionsMenu } from "@/E-service/land_administration/shared/RowActionsMenu";
import type { ColumnToggleItem } from "@/E-service/land_administration/shared/ColumnToggleMenu";
import { DEFAULT_PER_PAGE } from "@/api/pagination";
import { useSystemRoot } from "@/hooks/useSystemSettings";
import { useJurisdictionTypes } from "@/hooks/useJurisdictionTypes";
import { useSidebarStore } from "@/store/useSidebarStore";
import JurisdictionBulkPanel from "./JurisdictionBulkPanel";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import DataTable, { SubDataTable, type ColumnDef } from "@/components/common/DataTable";
import HierarchyTree from "@/components/common/HierarchyTree";
import TypeManager from "@/components/common/TypeManager";
import { BoundaryTypeManager } from "@/components/common/BoundaryTypeManager";
import PdfPreviewModal from "@/components/common/PdfPreviewModal";
import BoundaryImportModal from "./BoundaryImportModal";
import WorldMapBackgroundSVG from "@/components/common/WorldMapBackgroundSVG";

function tryParseJsonObject(str: string): Record<string, any> | null {
  try {
    const parsed = JSON.parse(str);
    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

const TERMINAL_TYPES: JurisdictionType[] = ["blokii", "block"];
export const isTerminalType = (t: string) => TERMINAL_TYPES.includes(t as JurisdictionType);

function formatPopulation(pop?: number | string | null): string {
  if (pop == null) return "—";
  const num = typeof pop === "string" ? Number(pop) : pop;
  if (isNaN(num)) return "—";
  return num.toLocaleString();
}

function useDebounce<T>(value: T, delay = 400): T {
  const [d, setD] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

// ── Dynamic Cached Child Rows Component ───────────────────────────────────────
function JurisdictionChildRows({
  parent,
  navigate,
  getTypeConfig,
  formatPopulation,
}: {
  parent: Jurisdiction;
  navigate: (path: string) => void;
  getTypeConfig: (type: string) => { combined: string };
  formatPopulation: (pop?: number | string | null) => string;
}) {
  const { data: children = [], isLoading } = useQuery({
    queryKey: ["jurisdictions", "children", parent.id],
    queryFn: () => jurisdictionApi.getChildren(parent.id),
    staleTime: 1000 * 60 * 2,
    enabled: Boolean(parent.id),
  });

  if (isLoading) {
    return (
      <div className="py-2 px-3 pl-7 bg-slate-50 border-t border-b border-app-muted/30 text-[11px] font-semibold text-app-muted flex items-center gap-2">
        <RefreshCcw size={12} className="animate-spin text-app-accent" />
        <span>Loading sub-units...</span>
      </div>
    );
  }

  const childColumns: ColumnDef<Jurisdiction>[] = [
    {
      id: "name",
      header: "Name",
      cell: (c) => <span className="font-bold text-app-dark text-[12px]">{c.name}</span>,
    },
    {
      id: "code",
      header: "Code",
      cell: (c) => <span className="font-mono text-[10.5px] font-semibold text-app-muted">{c.code}</span>,
    },
    {
      id: "type",
      header: "Type → Level",
      cell: (c) => <span className="font-semibold text-app-dark">{getTypeConfig(c.type).combined}</span>,
    },
    {
      id: "population",
      header: "Population",
      cell: (c) => <span className="text-app-dark">{formatPopulation(c.profile?.population)}</span>,
    },
    {
      id: "status",
      header: "Status",
      cell: (c) => (
        <span className={`font-extrabold ${c.is_active ? "text-app-success" : "text-app-muted"}`}>
          {c.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      id: "action",
      header: <span className="text-right block">Action</span>,
      className: "text-right",
      cell: (c) => (
        <button
          type="button"
          onClick={() => navigate(`/la/dashboard/jurisdictions/${c.id}`)}
          className="px-2.5 py-1 text-[10px] font-bold text-white bg-app-dark hover:bg-app-accent transition-colors rounded-none cursor-pointer"
        >
          View Details
        </button>
      ),
    },
  ];

  return (
    <SubDataTable<Jurisdiction>
      data={children}
      columns={childColumns}
      getRowId={(c) => c.id}
      isLoading={isLoading}
      expandable={(c) => !isTerminalType(c.type)}
      renderSubRow={(c) => (
        <JurisdictionChildRows
          parent={c}
          navigate={navigate}
          getTypeConfig={getTypeConfig}
          formatPopulation={formatPopulation}
        />
      )}
      emptyMessage={`No sub-units found under ${parent.name}.`}
    />
  );
}

export default function JurisdictionList() {
  const navigate = useNavigate();
  const location = useLocation();
  const { types: dynamicTypes, getTypeConfig, isTerminalType: isTerminalTypeHook } = useJurisdictionTypes();
  const checkTerminal = React.useCallback(
    (t: string) => isTerminalTypeHook(t) || isTerminalType(t),
    [isTerminalTypeHook]
  );

  const [searchInput, setSearchInput]   = React.useState("");
  const [typeFilter, setTypeFilter]     = React.useState<JurisdictionType | "">("");
  const [statusFilter, setStatusFilter] = React.useState<"active" | "inactive" | "">("");
  const [parentFilter, setParentFilter] = React.useState<number | null>(null);
  const [parentName, setParentName]     = React.useState<string | null>(null);
  const [page, setPage]                 = React.useState(1);
  const [perPage, setPerPage]           = React.useState<number>(DEFAULT_PER_PAGE);
  const [activeTreeId, setActiveTreeId] = React.useState<number | null>(null);
  const [selectedJurisdiction, setSelectedJurisdiction] = React.useState<Jurisdiction | null>(null);
  const [slideOpen, setSlideOpen]       = React.useState(false);
  const [editTarget, setEditTarget]     = React.useState<Jurisdiction | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Jurisdiction | null>(null);
  const [sortDir, setSortDir]           = React.useState<"asc" | "desc">("asc");
  const [activeFormType, setActiveFormType] = React.useState("");
  const [activeFormParent, setActiveFormParent] = React.useState<Jurisdiction | null>(null);
  const [allowedFormTypes, setAllowedFormTypes] = React.useState<string[]>([]);
  const [isFormLoading, setIsFormLoading]     = React.useState(false);
  const [showBulkPanel, setShowBulkPanel]     = React.useState(false);
  const [isTypeManagerOpen, setIsTypeManagerOpen]         = React.useState(false);
  const [isBoundaryTypeManagerOpen, setIsBoundaryTypeManagerOpen] = React.useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen]           = React.useState(false);
  const [isImportModalOpen, setIsImportModalOpen]         = React.useState(false);
  const [showTreePanel, setShowTreePanel]     = React.useState(false);
  const { setCollapsed } = useSidebarStore();

  const toggleTreePanel = React.useCallback((open: boolean) => {
    setShowTreePanel(open);
    if (open) {
      setCollapsed(true);
    }
  }, [setCollapsed]);
  const [selectedIds, setSelectedIds]         = React.useState<number[]>([]);

  const [visibleColumns, setVisibleColumns] = React.useState<Record<string, boolean>>({
    code: true,
    type: true,
    parent: true,
    population: true,
    boundary: true,
    status: true,
  });

  const isCompact = showTreePanel;

  const columnToggleItems: ColumnToggleItem[] = [
    { id: "code", label: "Code", visible: visibleColumns.code !== false, toggle: () => setVisibleColumns((v) => ({ ...v, code: !v.code })) },
    { id: "type", label: "Type → Level", visible: visibleColumns.type !== false, toggle: () => setVisibleColumns((v) => ({ ...v, type: !v.type })) },
    { id: "parent", label: "Parent Unit", visible: visibleColumns.parent !== false, toggle: () => setVisibleColumns((v) => ({ ...v, parent: !v.parent })) },
    { id: "population", label: "Population", visible: visibleColumns.population !== false && !isCompact, toggle: () => setVisibleColumns((v) => ({ ...v, population: !v.population })) },
    { id: "boundary", label: "Boundary", visible: visibleColumns.boundary !== false && !isCompact, toggle: () => setVisibleColumns((v) => ({ ...v, boundary: !v.boundary })) },
    { id: "status", label: "Status", visible: visibleColumns.status !== false, toggle: () => setVisibleColumns((v) => ({ ...v, status: !v.status })) },
  ];

  const debouncedSearch = useDebounce(searchInput, 400);
  React.useEffect(() => setPage(1), [debouncedSearch, typeFilter, statusFilter, parentFilter]);

  const { data: systemRoot, isLoading: systemRootLoading } = useSystemRoot();
  const activeParentId = parentFilter !== null ? parentFilter : undefined;

  const { data: allJurisResp } = useJurisdictions({ all: true, per_page: 500 });
  const allJurisdictions = allJurisResp?.data ?? [];

  const result = useJurisdictions({
    search:    debouncedSearch || undefined,
    type:      typeFilter      || undefined,
    status:    statusFilter    || undefined,
    parent_id: activeParentId,
    page,
    per_page:  perPage,
    with:      "parent,profile",
    sort:      "level",
    direction: sortDir,
  });
  const { isLoading, isError, isFetching, refetch } = result;
  const jurisdictions = result.data?.data ?? [];
  const meta          = result.data?.meta;

  const { data: treeData, isLoading: treeLoading, isFetching: treeFetching } = useJurisdictionTree(systemRoot?.id, showTreePanel);

  const createMut = useCreateJurisdiction();
  const updateMut = useUpdateJurisdiction();
  const deleteMut = useDeleteJurisdiction();

  const openCreate = () => { 
    const parentId = selectedJurisdiction?.id || systemRoot?.id;
    if (parentId) {
      navigate(`/la/dashboard/jurisdictions/new?parent_id=${parentId}`);
    } else {
      navigate("/la/dashboard/jurisdictions/new");
    }
  };
  const openEdit = (j: Jurisdiction) => { 
    navigate(`/la/dashboard/jurisdictions/${j.id}/edit`);
  };

  const isInitialSet = React.useRef(false);

  React.useEffect(() => {
    const state = location.state as { editId?: number; parentFilter?: number; parentName?: string } | null;
    if (state?.editId) {
      window.history.replaceState({}, "");
      jurisdictionApi.getById(state.editId).then((j) => {
        setEditTarget(j);
        setSlideOpen(true);
      }).catch(() => {});
    }
    if (state?.parentFilter) {
      isInitialSet.current = true;
      setParentFilter(state.parentFilter);
      setParentName(state.parentName ?? null);
      setActiveTreeId(state.parentFilter);
      return;
    }

    if (!isInitialSet.current && systemRoot) {
      isInitialSet.current = true;
      setParentFilter(systemRoot.id);
      setParentName(systemRoot.name);
      setActiveTreeId(systemRoot.id);
      setSelectedJurisdiction(systemRoot);
    }
  }, [location.state, systemRoot]);

  const handleTreeSelect = React.useCallback((j: Jurisdiction) => {
    setActiveTreeId(j.id);
    setSelectedJurisdiction(j);
    setParentFilter(j.id);
    setParentName(j.name);
    setPage(1);
  }, []);

  const clearParentFilter = React.useCallback(() => {
    if (systemRoot) {
      setParentFilter(systemRoot.id);
      setParentName(systemRoot.name);
      setActiveTreeId(systemRoot.id);
      setSelectedJurisdiction(systemRoot);
    } else {
      setParentFilter(null);
      setParentName(null);
      setActiveTreeId(null);
      setSelectedJurisdiction(null);
    }
    setPage(1);
  }, [systemRoot]);

  const clearAllFilters = React.useCallback(() => {
    setSearchInput("");
    setTypeFilter("");
    setStatusFilter("");
    if (systemRoot) {
      setParentFilter(systemRoot.id);
      setParentName(systemRoot.name);
      setActiveTreeId(systemRoot.id);
      setSelectedJurisdiction(systemRoot);
    } else {
      setParentFilter(null);
      setParentName(null);
      setActiveTreeId(null);
      setSelectedJurisdiction(null);
    }
    setPage(1);
  }, [systemRoot]);

  const hasActiveFilters = Boolean(searchInput || typeFilter || statusFilter || parentFilter !== null);

  const stats = React.useMemo(() => {
    const list = allJurisdictions.length > 0 ? allJurisdictions : jurisdictions;
    const total = meta?.total ?? list.length;
    const activeCount = list.filter((j) => j.is_active).length;
    const inactiveCount = list.filter((j) => !j.is_active).length;
    const boundaryMapped = list.filter((j) => Boolean(j.has_boundary || j.boundary_geojson)).length;
    const terminalCount = list.filter((j) => checkTerminal(j.type)).length;
    const totalPop = list.reduce((sum, j) => sum + (j.profile?.population ? Number(j.profile.population) : 0), 0);

    return {
      total,
      activeCount,
      inactiveCount,
      boundaryMapped,
      terminalCount,
      totalPop,
    };
  }, [allJurisdictions, jurisdictions, meta, checkTerminal]);



  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Jurisdiction deleted");
      if (selectedJurisdiction?.id === deleteTarget.id) setSelectedJurisdiction(null);
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete jurisdiction");
    }
  };

  const handleExportSelectedCSV = () => {
    const targets = selectedIds.length > 0
      ? jurisdictions.filter(j => selectedIds.includes(j.id))
      : jurisdictions;

    if (targets.length === 0) {
      toast.error("No jurisdictions selected to export");
      return;
    }

    const headers = ["ID", "Name", "Code", "Type", "Parent", "Population", "Status"];
    const rows = targets.map(j => [
      j.id,
      `"${j.name.replace(/"/g, '""')}"`,
      j.code,
      j.type,
      `"${(j.parent?.name || 'Root').replace(/"/g, '""')}"`,
      j.profile?.population || '',
      j.is_active ? 'Active' : 'Inactive',
    ].join(","));

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Jurisdictions_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${targets.length} records to CSV`);
  };

  React.useEffect(() => {
    setIsTypeManagerOpen(location.search.includes("configure_types=true"));
    setIsBoundaryTypeManagerOpen(location.search.includes("configure_boundary_types=true"));

    const handleCloseDrawers = () => {
      setSlideOpen(false);
      setEditTarget(null);
    };

    window.addEventListener("close-drawers", handleCloseDrawers);
    return () => window.removeEventListener("close-drawers", handleCloseDrawers);
  }, [location.pathname, location.search, location.key]);

  const scopePathSegments = React.useMemo(() => {
    if (selectedJurisdiction) {
      const names = selectedJurisdiction.full_path
        ? selectedJurisdiction.full_path.split(/[/→>]/).map((s: string) => s.trim()).filter(Boolean)
        : [selectedJurisdiction.name];
      const codes = selectedJurisdiction.full_path_code
        ? selectedJurisdiction.full_path_code.split(/[/→>-]/).map((s: string) => s.trim()).filter(Boolean)
        : [selectedJurisdiction.code];

      const fullSegments = names.map((name: string, idx: number) => ({
        name,
        code: codes[idx] || "",
        isLast: idx === names.length - 1,
      }));

      if (systemRoot) {
        const rootIndex = fullSegments.findIndex(
          (seg: { name: string; code: string }) => seg.name.toLowerCase() === systemRoot.name.toLowerCase() || (systemRoot.code && seg.code === systemRoot.code)
        );
        if (rootIndex !== -1) {
          return fullSegments.slice(rootIndex);
        }
      }

      return fullSegments;
    }

    return [
      { name: systemRoot?.name || "System Root", code: systemRoot?.code || "ROOT", isLast: false },
      { name: "All Jurisdictions", code: "ALL", isLast: true },
    ];
  }, [selectedJurisdiction, systemRoot]);

  const breadcrumbItems: BreadcrumbItem[] = React.useMemo(() => {
    return scopePathSegments.map((seg: { name: string; code: string; isLast?: boolean }) => ({
      label: seg.name,
      code: seg.code,
      isLast: seg.isLast,
    }));
  }, [scopePathSegments]);

  const handleNavigateUp = React.useCallback(() => {
    if (!selectedJurisdiction) return;
    if (selectedJurisdiction.parent) {
      handleTreeSelect(selectedJurisdiction.parent);
    } else if (selectedJurisdiction.parent_id) {
      jurisdictionApi.getById(selectedJurisdiction.parent_id).then((p) => {
        handleTreeSelect(p);
      }).catch(() => {
        clearParentFilter();
      });
    } else {
      clearParentFilter();
    }
  }, [selectedJurisdiction, handleTreeSelect, clearParentFilter]);

  const renderEmptyState = React.useMemo(() => {
    if (hasActiveFilters && (searchInput || typeFilter || statusFilter)) {
      return (
        <div className="py-8 px-4 flex flex-col items-center justify-center gap-2 text-center max-w-md mx-auto">
          <FolderOpen size={32} className="text-app-muted/60" />
          <p className="text-[13px] font-bold text-app-dark">No matching jurisdictions found</p>
          <p className="text-[11px] text-app-muted">
            No administrative units matched your search or filter criteria. Try adjusting your query or clear filters.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-1 px-3 py-1.5 text-[11.5px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 border border-app-muted/40 rounded-none cursor-pointer transition-colors"
          >
            Clear Filters
          </button>
        </div>
      );
    }

    if (selectedJurisdiction) {
      const isTerminal = checkTerminal(selectedJurisdiction.type);
      if (isTerminal) {
        return (
          <div className="py-8 px-4 flex flex-col items-center justify-center gap-2 text-center">
            <div className="w-10 h-10 bg-app-accent/10 text-app-accent flex items-center justify-center border border-app-accent/30 rounded-none">
              <Building2 size={20} />
            </div>
            <div>
              <h3 className="text-[13px] font-black text-app-dark uppercase tracking-tight">
                Terminal Jurisdiction Unit ({selectedJurisdiction.name})
              </h3>
              <p className="text-[11.5px] text-app-muted max-w-[420px] mt-0.5">
                This unit ({selectedJurisdiction.type ? selectedJurisdiction.type.toUpperCase() : "BLOCK"}) is a terminal node. Register properties and houses directly under this block.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/la/dashboard/properties/new?jurisdiction_id=${selectedJurisdiction.id}`)}
              className="mt-1 flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer"
            >
              <Building2 size={14} /> Add Property to {selectedJurisdiction.name}
            </button>
          </div>
        );
      }

      return (
        <div className="py-8 px-4 flex flex-col items-center justify-center gap-2 text-center">
          <div className="w-10 h-10 bg-slate-100 text-app-dark flex items-center justify-center border border-app-muted/30 rounded-none">
            <FolderOpen size={20} />
          </div>
          <div>
            <h3 className="text-[13px] font-black text-app-dark uppercase tracking-tight">
              No Child Sub-Units Found
            </h3>
            <p className="text-[11.5px] text-app-muted max-w-[420px] mt-0.5">
              There are no sub-jurisdiction units registered under {selectedJurisdiction.name} yet.
            </p>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <button
              type="button"
              onClick={openCreate}
              className="flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer"
            >
              <Plus size={14} /> Add Sub-Unit to {selectedJurisdiction.name}
            </button>
            <button
              type="button"
              onClick={clearParentFilter}
              className="px-3 py-2 text-[11.5px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 border border-app-muted/30 rounded-none cursor-pointer transition-colors"
            >
              View All Jurisdictions
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="py-10 px-4 flex flex-col items-center justify-center gap-2 text-center">
        <div className="w-10 h-10 bg-slate-100 text-app-dark flex items-center justify-center border border-app-muted/30 rounded-none">
          <FolderOpen size={20} />
        </div>
        <div>
          <h3 className="text-[13px] font-black text-app-dark uppercase tracking-tight">
            No Jurisdictions Found
          </h3>
          <p className="text-[11.5px] text-app-muted max-w-[420px] mt-0.5">
            There are currently no administrative jurisdiction records registered in the system ledger.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="mt-1 flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs cursor-pointer"
        >
          <Plus size={14} /> Add First Jurisdiction
        </button>
      </div>
    );
  }, [hasActiveFilters, searchInput, typeFilter, statusFilter, selectedJurisdiction, checkTerminal, navigate, openCreate, clearAllFilters, clearParentFilter]);

  // ── Table Column Definitions ──
  const tableColumns: ColumnDef<Jurisdiction>[] = [
    {
      id: "name",
      header: "Name",
      sortable: true,
      cell: (j) => {
        const isTerminal = checkTerminal(j.type);
        return (
          <div className="flex items-start gap-1.5 min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-[12px] xl:text-[12.5px] truncate max-w-[120px] sm:max-w-[150px] xl:max-w-[220px] text-app-dark" title={j.name}>
                  {j.name}
                </span>
                {!isTerminal && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTreeSelect(j);
                    }}
                    title={`Explore sub-levels under ${j.name}`}
                    className="text-[9.5px] font-bold text-app-accent hover:bg-app-accent hover:text-white px-1.5 py-0.5 border border-app-accent/40 transition-colors shrink-0 flex items-center gap-0.5 rounded-none cursor-pointer"
                  >
                    <span>Sub-levels</span>
                    <ArrowRight size={9} />
                  </button>
                )}
              </div>
              <p className="font-mono text-[9px] text-app-muted truncate max-w-[120px] xl:max-w-[200px]" title={j.full_path_code || j.code}>
                {j.full_path_code || j.code}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      id: "code",
      header: "Code",
      visible: visibleColumns.code !== false,
      cell: (j) => (
        <span className="font-mono text-[11px] font-bold text-app-dark whitespace-nowrap">
          {j.code}
        </span>
      ),
    },
    {
      id: "type",
      header: "Type → Level",
      visible: visibleColumns.type !== false,
      cell: (j) => {
        const cfg = getTypeConfig(j.type);
        return (
          <div className="whitespace-nowrap">
            <span className="font-bold text-app-dark text-[11.5px]">{cfg.combined}</span>
            <p className="text-[9.5px] text-app-muted">Rank #{j.level}</p>
          </div>
        );
      },
    },
    {
      id: "parent",
      header: "Parent Unit",
      visible: visibleColumns.parent !== false,
      cell: (j) =>
        j.parent ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/la/dashboard/jurisdictions/${j.parent!.id}`);
            }}
            className="text-app-dark hover:text-app-accent hover:underline truncate max-w-[100px] xl:max-w-[150px] block font-medium cursor-pointer whitespace-nowrap"
          >
            {j.parent.name}
          </button>
        ) : (
          <span className="text-app-muted italic whitespace-nowrap">Root</span>
        ),
    },
    {
      id: "population",
      header: "Population",
      visible: visibleColumns.population !== false,
      cell: (j) => <span className="text-app-dark font-medium whitespace-nowrap">{formatPopulation(j.profile?.population)}</span>,
    },
    {
      id: "boundary",
      header: "Boundary",
      visible: visibleColumns.boundary !== false,
      cell: (j) => {
        const hasBoundary = !!(j.has_boundary || j.boundary_geojson);
        const hasCoords = !!j.latitude && !!j.longitude;
        if (hasBoundary) {
          return <span className="text-[11px] font-semibold text-app-success whitespace-nowrap">GeoJSON</span>;
        }
        if (hasCoords) {
          return <span className="text-[11px] font-semibold text-amber-600 whitespace-nowrap">Coords</span>;
        }
        return <span className="text-[11px] text-app-muted whitespace-nowrap">None</span>;
      },
    },
    {
      id: "status",
      header: "Status",
      visible: visibleColumns.status !== false,
      cell: (j) => (
        <span className={`text-[11px] font-extrabold whitespace-nowrap ${j.is_active ? "text-app-success" : "text-app-muted"}`}>
          {j.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      id: "actions",
      header: <span className="text-right block">Actions</span>,
      cell: (j) => {
        const isTerminal = checkTerminal(j.type);
        return (
          <div className="flex justify-end whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
            <RowActionsMenu
              label="Action"
              buttonClassName="px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer flex items-center gap-1 shadow-xs"
              actions={[
                {
                  label: "View Details",
                  icon: Eye,
                  onClick: () => navigate(`/la/dashboard/jurisdictions/${j.id}`),
                },
                ...(!isTerminal
                  ? [
                      {
                        label: "Explore Sub-levels",
                        icon: ArrowRight,
                        onClick: () => handleTreeSelect(j),
                      },
                    ]
                  : []),
                {
                  label: "Edit Unit",
                  icon: Edit3,
                  onClick: () => openEdit(j),
                },
                {
                  label: "Delete Unit",
                  icon: Trash2,
                  destructive: true,
                  divider: true,
                  onClick: () => setDeleteTarget(j),
                },
              ]}
            />
          </div>
        );
      },
    },
  ];

  if (isTypeManagerOpen) {
    return (
      <TypeManager
        isOpen={true}
        isStandalone={true}
        onClose={() => {
          setIsTypeManagerOpen(false);
          if (location.search.includes("configure_types=true")) {
            navigate("/la/dashboard/jurisdictions", { replace: true });
          }
        }}
      />
    );
  }

  return (
    <div className="w-full max-w-full space-y-0">
      {showBulkPanel && (
        <JurisdictionBulkPanel
          jurisdictions={jurisdictions}
          onClose={() => setShowBulkPanel(false)}
        />
      )}

      {/* 1. Reusable Breadcrumb */}
      <Breadcrumb
        items={breadcrumbItems}
        onBack={handleNavigateUp}
        canBack={Boolean(selectedJurisdiction)}
        actionButton={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 border border-app-muted/40 transition-colors shadow-xs rounded-none cursor-pointer"
              title="Import official administrative boundaries from National GIS Catalog or custom files"
            >
              <Download size={12} className="rotate-180 text-app-accent" />
              <span>Import GIS</span>
            </button>
            {selectedJurisdiction && checkTerminal(selectedJurisdiction.type) ? (
              <button
                type="button"
                onClick={() => navigate(`/la/dashboard/properties/new?jurisdiction_id=${selectedJurisdiction.id}`)}
                className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shadow-xs rounded-none cursor-pointer"
              >
                <Building2 size={12} /> Add Property
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreate}
                className="flex items-center gap-1 px-3 py-1 text-[11.5px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors shadow-xs rounded-none cursor-pointer"
              >
                <Plus size={12} /> Add Jurisdiction
              </button>
            )}
          </div>
        }
      />

      {/* 2. HERO BANNER & ATTACHED STAT BAR GROUP (ZERO GAP) */}
      <div className="w-full shadow-sm rounded-none">
        {/* Dark Navy Hero Banner with Dotted Matrix World Map Background */}
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="jurisdiction-list-map-mask" patternId="jurisdiction-list-hex-dots" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                <FolderOpen size={24} className="text-app-light" />
                <span>National Administrative Jurisdictions Ledger</span>
              </h1>
              <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">
                Master multi-tier territorial ledger for administrative hierarchies, official boundary polygons, and cadastre governance.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-white px-2.5 py-1 border border-white/20 bg-black/20 shrink-0">
                {stats.total} Administrative Units
              </span>
            </div>
          </div>
        </div>

        {/* Attached Zero-Gap Stat Bar */}
        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TOTAL JURISDICTIONS</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{stats.total}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">ACTIVE UNITS</p>
            <p className="text-[12px] font-black leading-tight text-app-success">{stats.activeCount}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">INACTIVE / PLANNED</p>
            <p className="text-[12px] font-black leading-tight text-app-muted">{stats.inactiveCount}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">BOUNDARIES MAPPED</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{stats.boundaryMapped}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TERMINAL BLOCKS</p>
            <p className="text-[12px] font-black leading-tight text-app-accent">{stats.terminalCount}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">TOTAL POPULATION</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{stats.totalPop > 0 ? stats.totalPop.toLocaleString() : "—"}</p>
          </div>
        </div>
      </div>

      {/* Main 2-Column Section */}
      <div className="flex gap-3 items-start relative pt-3">
        {showTreePanel ? (
          <div className="w-[250px] shrink-0 bg-white border border-app-muted/30 flex flex-col sticky top-6 shadow-xs rounded-none">
            <div className="px-3 py-2.5 border-b-2 border-app-accent bg-app-dark text-white shrink-0 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen size={14} className="text-app-accent shrink-0" />
                <h2 className="text-[11px] font-bold text-white uppercase tracking-wider truncate">Hierarchy Tree</h2>
              </div>
              <button
                type="button"
                onClick={() => toggleTreePanel(false)}
                className="p-1 text-app-muted hover:text-app-accent hover:bg-white/10 transition-colors cursor-pointer"
              >
                <PanelLeftClose size={14} />
              </button>
            </div>
            <HierarchyTree<Jurisdiction>
              data={treeData}
              isLoading={treeLoading || systemRootLoading}
              activeId={activeTreeId}
              getItemId={(j) => j.id}
              getItemName={(j) => j.name}
              getItemCode={(j) => j.code}
              getChildren={(j) => j.children}
              getChildrenCount={(j) => j.children_count}
              getItemDotColor={(j) => getTypeConfig(j.type).dot}
              getItemTitle={(j) => `${j.name} (${getTypeConfig(j.type).combined})`}
              onSelect={handleTreeSelect}
              onClearFilter={clearParentFilter}
              rootLabel={systemRoot?.name || "Root"}
              selectedItemName={selectedJurisdiction?.name ?? parentName}
            />
          </div>
        ) : (
          <div
            onClick={() => toggleTreePanel(true)}
            className="w-10 shrink-0 bg-app-dark text-white border-r-2 border-app-accent hover:bg-app-dark/90 flex flex-col items-center justify-center py-6 gap-4 sticky top-6 shadow-md transition-all duration-150 cursor-pointer group self-stretch min-h-[320px] rounded-none"
            title="Click to Expand Hierarchy Tree Sidebar"
          >
            <PanelLeftOpen size={18} className="text-app-accent group-hover:scale-125 transition-transform shrink-0" />
            <span className="text-[11px] font-bold text-white group-hover:text-app-light [writing-mode:vertical-lr] rotate-180 uppercase tracking-widest whitespace-nowrap">
              Hierarchy Tree
            </span>
          </div>
        )}

        {/* Center Main Table Area */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Filters Bar */}
          <div className="py-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
              {selectedJurisdiction && (
                <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-100 border border-app-muted/40 shrink-0">
                  <span className="text-[10px] font-bold text-app-muted uppercase">Scoped:</span>
                  <span className="text-[11.5px] font-black text-app-dark truncate max-w-[160px]">
                    {selectedJurisdiction.name}
                  </span>
                  <button
                    type="button"
                    onClick={clearParentFilter}
                    className="ml-1 text-app-muted hover:text-app-accent cursor-pointer font-bold"
                    title="Clear filter and view all jurisdictions"
                  >
                    ✕
                  </button>
                </div>
              )}
              <div className="relative flex-1 min-w-[140px] max-w-[240px]">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search jurisdictions..."
                  className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[12px] outline-none focus:border-app-accent rounded-none bg-white font-medium text-app-dark"
                />
              </div>

              {/* Type Filter Dropdown */}
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as JurisdictionType | "");
                  setPage(1);
                }}
                className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none text-app-dark cursor-pointer"
              >
                <option value="">All Types</option>
                {dynamicTypes.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.name} (L{t.level})
                  </option>
                ))}
              </select>

              {/* Status Filter Dropdown */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "active" | "inactive" | "");
                  setPage(1);
                }}
                className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none text-app-dark cursor-pointer"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              {/* Clear Filters Button */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-2.5 py-1 text-[11px] font-bold text-app-accent border border-app-accent/30 hover:bg-app-accent/10 rounded-none cursor-pointer shrink-0 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 border-l border-app-muted/30 pl-2">
              <button
                type="button"
                onClick={() => setShowBulkPanel(true)}
                className="px-3 py-1.5 text-[11px] font-bold text-app-dark bg-white border border-app-muted/30 hover:bg-slate-100 rounded-none cursor-pointer"
              >
                Import / Export
              </button>
              <ColumnToggleMenu columns={columnToggleItems} />
              {isFetching && <RefreshCcw size={13} className="animate-spin text-app-muted ml-1" />}
            </div>
          </div>

          <DataTable<Jurisdiction>
            data={jurisdictions}
            columns={tableColumns}
            getRowId={(j) => j.id}
            isLoading={isLoading}
            isError={isError}
            onRetry={refetch}
            emptyState={renderEmptyState}
            selectedRowId={selectedJurisdiction?.id}
            selectedIds={selectedIds}
            onToggleSelectId={(id) => setSelectedIds((prev) => prev.includes(Number(id)) ? prev.filter(i => i !== Number(id)) : [...prev, Number(id)])}
            onToggleSelectAll={() => setSelectedIds(jurisdictions.map(j => j.id))}
            onRowClick={(j) => setSelectedJurisdiction(j)}
            onRowDoubleClick={(j) => !checkTerminal(j.type) && handleTreeSelect(j)}
            sortDir={sortDir}
            onSortChange={() => setSortDir(d => d === "asc" ? "desc" : "asc")}
            page={page}
            perPage={perPage}
            showRowNumber={true}
            expandable={(j) => !checkTerminal(j.type)}
            renderSubRow={(j) => (
              <JurisdictionChildRows
                parent={j}
                navigate={navigate}
                getTypeConfig={getTypeConfig}
                formatPopulation={formatPopulation}
              />
            )}
            pagination={
              meta ? (
                <TablePagination
                  meta={meta}
                  onPageChange={setPage}
                  onPerPageChange={(pp) => { setPerPage(pp); setPage(1); }}
                />
              ) : undefined
            }
          />
        </div>
      </div>

      <DeleteConfirmModal
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isPending={deleteMut.isPending}
        resourceName={deleteTarget?.name}
        description="All child jurisdictions, blocks, roads, and houses under this jurisdiction will be affected. This action cannot be undone."
      />

      <TypeManager
        isOpen={isTypeManagerOpen}
        onClose={() => {
          setIsTypeManagerOpen(false);
          if (location.search.includes("configure_types=true")) {
            navigate("/la/dashboard/jurisdictions", { replace: true });
          }
        }}
      />

      <BoundaryTypeManager
        isOpen={isBoundaryTypeManagerOpen}
        onClose={() => setIsBoundaryTypeManagerOpen(false)}
      />

      <PdfPreviewModal
        isOpen={isPdfPreviewOpen}
        onClose={() => setIsPdfPreviewOpen(false)}
        selectedJurisdictions={
          selectedIds.length > 0
            ? jurisdictions.filter((j) => selectedIds.includes(j.id))
            : jurisdictions
        }
        allCount={jurisdictions.length}
      />

      <BoundaryImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        existingJurisdictions={allJurisdictions}
        preselectedParentId={parentFilter}
        onSuccess={() => {
          refetch();
        }}
      />
    </div>
  );
}

function CrosshairIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
    </svg>
  );
}
