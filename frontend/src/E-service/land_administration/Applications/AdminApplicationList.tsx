import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  RefreshCcw, Filter, Eye, ClipboardList,
  AlertTriangle, Clock, X,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, StatCard, RowActionsMenu, TablePagination } from "../shared";
import { StatusBadge } from "../shared/StatusBadge";
import { useAdminApplicationList } from "../../../hooks/useAdminApplications";
import { useAdminUsers } from "../../../hooks/useAdminUsers";
import { useServicesData } from "../../../hooks/useServices";
import type { AdminApplicationListItem, AdminApplicationFilters } from "../../../api/adminApplications";
import { DEFAULT_PER_PAGE } from "@/api/pagination";

// ─── Status config matching the existing StatusBadge variants ─────────────────

const STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  draft:            { bg: "#f8fafc", color: "#475569", border: "#cbd5e1" },
  submitted:        { bg: "#eff6ff", color: "#1e40af", border: "#93c5fd" },
  in_progress:      { bg: "#fffbeb", color: "#92400e", border: "#fcd34d" },
  awaiting_citizen: { bg: "#fff7ed", color: "#9a3412", border: "#fdba74" },
  under_review:     { bg: "#f5f3ff", color: "#4c1d95", border: "#c4b5fd" },
  approved:         { bg: "#f0fdf4", color: "#14532d", border: "#86efac" },
  rejected:         { bg: "#fef2f2", color: "#7f1d1d", border: "#fca5a5" },
  cancelled:        { bg: "#f9fafb", color: "#6b7280", border: "#d1d5db" },
  closed:           { bg: "#f9fafb", color: "#6b7280", border: "#d1d5db" },
};

const STATUS_OPTIONS = [
  { value: "submitted",        label: "Submitted" },
  { value: "in_progress",      label: "In Progress" },
  { value: "awaiting_citizen", label: "Awaiting Citizen" },
  { value: "under_review",     label: "Under Review" },
  { value: "approved",         label: "Approved" },
  { value: "rejected",         label: "Rejected" },
  { value: "cancelled",        label: "Cancelled" },
  { value: "closed",           label: "Closed" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminApplicationList() {
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter]   = React.useState<string[]>([]);
  const [searchInput, setSearchInput]     = React.useState('');
  const [overdueFilter, setOverdueFilter] = React.useState(false);
  const [unassignedFilter, setUnassignedFilter] = React.useState(false);
  const [dateFrom, setDateFrom]           = React.useState("");
  const [dateTo, setDateTo]               = React.useState("");
  const [serviceFilter, setServiceFilter] = React.useState<number | undefined>(undefined);
  const [officerFilter, setOfficerFilter] = React.useState<number | undefined>(undefined);
  const [page, setPage]                   = React.useState(1);
  const [perPage, setPerPage]             = React.useState<import('@/api/pagination').PerPageOption>(DEFAULT_PER_PAGE);
  const [showFilters, setShowFilters]     = React.useState(false);

  // Reset to page 1 when filters change
  React.useEffect(() => setPage(1), [statusFilter, overdueFilter, unassignedFilter, dateFrom, dateTo, searchInput, serviceFilter, officerFilter]);

  const filters: AdminApplicationFilters = {
    status:      statusFilter.length ? statusFilter : undefined,
    search:      searchInput || undefined,
    date_from:   dateFrom || undefined,
    date_to:     dateTo   || undefined,
    overdue:     overdueFilter   || undefined,
    unassigned:  unassignedFilter || undefined,
    service_id:  serviceFilter,
    assigned_to: officerFilter,
    page,
    per_page: perPage,
  };

  // Load services and officers for filter dropdowns
  const { data: servicesData } = useServicesData({ per_page: 100 });
  const officers = useAdminUsers('superadmin');

  const { data, isLoading, isError, isFetching, refetch } = useAdminApplicationList(filters);
  const applications = data?.data ?? [];
  const meta         = data?.meta;

  const hasActiveFilters = !!(statusFilter.length || overdueFilter || unassignedFilter || dateFrom || dateTo || searchInput || serviceFilter || officerFilter);

  const clearFilters = () => {
    setStatusFilter([]);
    setSearchInput('');
    setOverdueFilter(false);
    setUnassignedFilter(false);
    setDateFrom("");
    setDateTo("");
    setServiceFilter(undefined);
    setOfficerFilter(undefined);
  };

  const toggleStatus = (val: string) => {
    setStatusFilter((prev) =>
      prev.includes(val) ? prev.filter((s) => s !== val) : [...prev, val]
    );
  };

  // ── Stat counts from current data ─────────────────────────────────────────
  const totalCount    = meta?.total ?? 0;
  const pendingCount  = applications.filter((a) => ["submitted", "in_progress", "awaiting_citizen", "under_review"].includes(a.status.value)).length;
  const overdueCount  = applications.filter((a) => a.is_overdue).length;
  const resolvedCount = applications.filter((a) => ["approved", "rejected", "closed"].includes(a.status.value)).length;

  // ── Table columns ──────────────────────────────────────────────────────────
  const columns: ColumnDef<AdminApplicationListItem>[] = [
    {
      accessorKey: "reference_no",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Reference</span>,
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-[#0d2137]">
          {row.original.reference_no}
        </span>
      ),
      size: 160,
    },
    {
      id: "citizen",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Citizen</span>,
      cell: ({ row }) => (
        <div>
          <p className="text-[13px] font-semibold text-[#0d2137]">{row.original.citizen.name}</p>
          <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{row.original.citizen.email}</p>
        </div>
      ),
    },
    {
      id: "service",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Service</span>,
      cell: ({ row }) => (
        <p className="text-[12.5px] text-slate-700 font-medium truncate max-w-[180px]">
          {row.original.service.name}
        </p>
      ),
    },
    {
      id: "current_step",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Current Step</span>,
      cell: ({ row }) => {
        const step = (row.original as AdminApplicationListItem & { current_step?: string }).current_step;
        return step
          ? <span className="text-[12.5px] text-slate-600">{step}</span>
          : <span className="text-[11px] text-slate-300 italic">—</span>;
      },
      size: 160,
    },
    {
      id: "status",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</span>,
      cell: ({ row }) => {
        const s = row.original.status;
        const style = STATUS_STYLE[s.value] ?? STATUS_STYLE.draft;
        return (
          <span
            className="inline-flex items-center px-2.5 py-0.5 text-[10px] font-bold border"
            style={{ background: style.bg, color: style.color, borderColor: style.border }}
            aria-label={`Status: ${s.label}`}
          >
            {s.label}
          </span>
        );
      },
      size: 140,
    },
    {
      id: "assigned_officer",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Assigned To</span>,
      cell: ({ row }) => row.original.assigned_officer
        ? <span className="text-[12.5px] text-slate-700">{row.original.assigned_officer.name}</span>
        : <span className="text-[11px] text-slate-300 italic">Unassigned</span>,
      size: 140,
    },
    {
      id: "submitted_at",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Submitted</span>,
      cell: ({ row }) => row.original.submitted_at
        ? (
          <span className="flex items-center gap-1 text-[12px] text-slate-500">
            <Clock size={11} className="text-slate-400" />
            {new Date(row.original.submitted_at).toLocaleDateString()}
          </span>
        )
        : <span className="text-slate-300">—</span>,
      size: 120,
    },
    {
      id: "due_at",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Due</span>,
      cell: ({ row }) => {
        const { due_at, is_overdue } = row.original;
        if (!due_at) return <span className="text-slate-300">—</span>;
        return (
          <span className={`text-[12px] font-semibold flex items-center gap-1 ${is_overdue ? "text-red-600" : "text-slate-500"}`}>
            {is_overdue && <AlertTriangle size={11} />}
            {new Date(due_at).toLocaleDateString()}
          </span>
        );
      },
      size: 110,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => (
        <RowActionsMenu actions={[
          {
            label: "View Details",
            icon: Eye,
            onClick: () => navigate(`/la/dashboard/applications/${row.original.id}`),
          },
        ]} />
      ),
      size: 50,
    },
  ];

  const table = useReactTable({
    data: applications,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-5 max-w-[1400px]">
      <PageHeader
        title="Applications"
        subtitle="Review and manage all citizen service applications."
        actions={
          <>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors"
            >
              <RefreshCcw size={13} className={isFetching ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold border transition-colors ${
                showFilters || hasActiveFilters
                  ? "bg-[#1a56db] text-white border-[#1648c0]"
                  : "bg-white text-slate-600 border-[#e2e8f0] hover:bg-slate-50"
              }`}
            >
              <Filter size={13} />
              Filters
              {hasActiveFilters && (
                <span className="bg-white text-[#1a56db] rounded-full w-4 h-4 flex items-center justify-center text-[9px] font-black">!</span>
              )}
            </button>
          </>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Applications" value={totalCount} />
        <StatCard label="Pending"            value={pendingCount}  color="#92400e" bg="#fffbeb" border="#fcd34d" />
        <StatCard label="Overdue"            value={overdueCount}  color="#7f1d1d" bg="#fef2f2" border="#fca5a5" />
        <StatCard label="Resolved"           value={resolvedCount} color="#14532d" bg="#f0fdf4" border="#86efac" />
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="bg-white border border-[#e2e8f0] p-4 space-y-4">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Status</p>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const isActive = statusFilter.includes(opt.value);
                const style = STATUS_STYLE[opt.value] ?? STATUS_STYLE.draft;
                return (
                  <button
                    key={opt.value}
                    onClick={() => toggleStatus(opt.value)}
                    className="px-3 py-1 text-[11px] font-bold border transition-colors"
                    style={isActive
                      ? { background: style.bg, color: style.color, borderColor: style.border }
                      : { background: "#f8fafc", color: "#64748b", borderColor: "#e2e8f0" }
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Service</label>
              <select
                value={serviceFilter ?? ''}
                onChange={(e) => setServiceFilter(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full px-3 py-2 text-[12px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db]"
              >
                <option value="">All Services</option>
                {servicesData.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Assigned Officer</label>
              <select
                value={officerFilter ?? ''}
                onChange={(e) => setOfficerFilter(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full px-3 py-2 text-[12px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db]"
              >
                <option value="">All Officers</option>
                {(officers.data ?? []).map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 text-[12px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db]"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 text-[12px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db]"
              />
            </div>
          </div>

          <div className="flex items-center gap-5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={overdueFilter}
                onChange={(e) => setOverdueFilter(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#1a56db]"
              />
              <span className="text-[12px] font-semibold text-slate-600">Overdue only</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={unassignedFilter}
                onChange={(e) => setUnassignedFilter(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#1a56db]"
              />
              <span className="text-[12px] font-semibold text-slate-600">Unassigned only</span>
            </label>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-[12px] font-semibold text-red-500 hover:text-red-600 transition-colors ml-auto"
              >
                <X size={12} /> Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#e2e8f0] overflow-visible">
        {/* Toolbar */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
          <div className="relative flex-1 max-w-xs">
            <RefreshCcw size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isFetching ? 'animate-spin text-[#1a56db]' : 'text-slate-400'}`} />
            <input
              type="text"
              placeholder="Search by reference or citizen name..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-[12.5px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] transition-all placeholder:text-slate-400"
            />
          </div>
          <span className="text-[11px] text-slate-400 ml-auto">
            {meta
              ? `${meta.from ?? 0}–${meta.to ?? 0} of ${meta.total} record${meta.total !== 1 ? "s" : ""}`
              : `${applications.length} record${applications.length !== 1 ? "s" : ""}`
            }
            {hasActiveFilters && " (filtered)"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id} className="bg-[#f8fafc] border-b border-[#e2e8f0] hover:bg-[#f8fafc]">
                  {hg.headers.map((header) => (
                    <TableHead key={header.id} className="h-10 px-4 text-left align-middle" style={{ width: header.column.columnDef.size }}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center gap-3 text-slate-400">
                      <RefreshCcw size={22} className="animate-spin text-[#1a56db]" />
                      <p className="text-[13px] font-medium">Loading applications...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-10 h-10 bg-red-50 border border-red-200 flex items-center justify-center">
                        <AlertTriangle size={18} className="text-red-500" />
                      </div>
                      <p className="text-[13px] font-semibold text-slate-700">Failed to load applications</p>
                      <button
                        onClick={() => refetch()}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#1a56db] border border-[#c5d6f0] hover:bg-[#eef3fb] transition-colors"
                      >
                        <RefreshCcw size={12} /> Retry
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row, i) => (
                  <TableRow
                    key={row.id}
                    className={`group border-b border-[#f8fafc] transition-colors cursor-pointer hover:bg-[#f8fafc] ${
                      i === table.getRowModel().rows.length - 1 ? "border-b-0" : ""
                    } ${row.original.is_overdue ? "bg-red-50/30" : ""}`}
                    onClick={() => navigate(`/la/dashboard/applications/${row.original.id}`)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className="px-4 py-3.5 align-middle"
                        onClick={(e) => cell.column.id === "actions" && e.stopPropagation()}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-56 text-center">
                    <div className="flex flex-col items-center justify-center gap-4">
                      <div className="w-14 h-14 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center">
                        <ClipboardList size={24} className="text-[#1a56db]" />
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold text-[#0d2137]">No applications found</p>
                        <p className="text-[12px] text-slate-400 mt-1">
                          {hasActiveFilters ? "No results match your filters." : "No applications have been submitted yet."}
                        </p>
                      </div>
                      {hasActiveFilters && (
                        <button
                          onClick={clearFilters}
                          className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold text-[#1a56db] border border-[#c5d6f0] hover:bg-[#eef3fb] transition-colors"
                        >
                          <X size={12} /> Clear filters
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {meta && (
          <TablePagination
            meta={meta}
            onPageChange={setPage}
            onPerPageChange={(pp) => { setPerPage(pp as import('@/api/pagination').PerPageOption); setPage(1); }}
          />
        )}
      </div>
    </div>
  );
}
