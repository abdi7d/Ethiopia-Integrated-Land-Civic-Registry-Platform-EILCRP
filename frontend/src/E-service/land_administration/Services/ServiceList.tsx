import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
  type VisibilityState,
  type RowSelectionState,
} from "@tanstack/react-table";
import {
  ArrowUpDown, Blocks, Plus, RefreshCcw, Pencil, Trash2,
  AlertTriangle, CheckCircle2, MinusCircle, Filter, Download,
  Eye, Layers, ListChecks, DollarSign, Clock, X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useServices, useDeleteService } from "@/hooks/useServices";
import { useCategories } from "@/hooks/useServiceCategories";
import type { Service } from "@/api/services";
import { PageHeader, StatCard, DeleteConfirmModal, ColumnToggleMenu, RowActionsMenu, TablePagination } from "../shared";
import { DEFAULT_PER_PAGE } from "@/api/pagination";

function useDebounce<T>(value: T, delay = 400): T {
  const [d, setD] = React.useState(value);
  React.useEffect(() => { const t = setTimeout(() => setD(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return d;
}

export default function ServiceList() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput]       = React.useState("");
  const [statusFilter, setStatusFilter]     = React.useState<"" | "active" | "inactive">("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("");
  const [page, setPage]                     = React.useState(1);
  const [perPage, setPerPage]               = React.useState<number>(DEFAULT_PER_PAGE);
  const debouncedSearch                     = useDebounce(searchInput, 400);

  React.useEffect(() => setPage(1), [debouncedSearch, statusFilter, categoryFilter]);

  const result = useServices({
    search:      debouncedSearch || undefined,
    status:      statusFilter    || undefined,
    category_id: categoryFilter  ? Number(categoryFilter) : undefined,
    with:        "category",
    page,
    per_page:    perPage,
  });
  const { isLoading, isError, isFetching, refetch } = result;
  const services = result.data?.data ?? [];
  const meta     = result.data?.meta;

  const { data: categoriesData } = useCategories({ per_page: 1000 });
  const categories = categoriesData?.data ?? [];

  const deleteMutation = useDeleteService();

  const [rowSelection, setRowSelection]         = React.useState<RowSelectionState>({});
  const [deleteConfirmId, setDeleteConfirmId]   = React.useState<number | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen]     = React.useState(false);
  const [bulkDeleting, setBulkDeleting]         = React.useState(false);
  const deleteTarget = services.find((s) => s.id === deleteConfirmId);

  const [sorting, setSorting]                   = React.useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});

  const handleDeleteConfirm = () => {
    if (deleteConfirmId === null) return;
    deleteMutation.mutate(deleteConfirmId, {
      onSuccess: () => { toast.success("Service deleted"); setDeleteConfirmId(null); },
      onError: (e: any) => toast.error(e.response?.data?.message || "Failed to delete"),
    });
  };

  const handleBulkDelete = async () => {
    const selectedIds = Object.keys(rowSelection).filter((k) => rowSelection[k]).map((k) => services[Number(k)]?.id).filter(Boolean) as number[];
    setBulkDeleting(true);
    let failed = 0;
    for (const id of selectedIds) { try { await deleteMutation.mutateAsync(id); } catch { failed++; } }
    setBulkDeleting(false); setBulkDeleteOpen(false); setRowSelection({});
    if (failed === 0) toast.success(`${selectedIds.length} service${selectedIds.length !== 1 ? "s" : ""} deleted`);
    else toast.error(`${failed} deletion${failed !== 1 ? "s" : ""} failed`);
    refetch();
  };

  const columns: ColumnDef<Service>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <input type="checkbox" checked={table.getIsAllPageRowsSelected()}
          ref={(el) => { if (el) el.indeterminate = table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected(); }}
          onChange={table.getToggleAllPageRowsSelectedHandler()} className="w-3.5 h-3.5 accent-[#1a56db] cursor-pointer" aria-label="Select all" />
      ),
      cell: ({ row }) => (
        <input type="checkbox" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()}
          onClick={(e) => e.stopPropagation()} className="w-3.5 h-3.5 accent-[#1a56db] cursor-pointer" aria-label="Select row" />
      ),
      size: 40, enableHiding: false, enableSorting: false,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider hover:text-[#1a56db] transition-colors">
          Service Name <ArrowUpDown size={11} />
        </button>
      ),
      cell: ({ row }) => (
        <div>
          <p className="text-[13px] font-semibold text-[#0d2137]">{row.getValue("name")}</p>
          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{row.original.slug}</p>
          {row.original.summary && <p className="text-[11px] text-slate-400 mt-0.5 max-w-[280px] truncate">{row.original.summary}</p>}
        </div>
      ),
    },
    {
      id: "category",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Category</span>,
      cell: ({ row }) => {
        const cat = row.original.category;
        return cat ? (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
              {cat.icon_url ? <img src={cat.icon_url} alt={cat.name} className="w-full h-full object-contain" /> : <Layers size={11} className="text-[#1a56db]" />}
            </div>
            <span className="text-[12.5px] text-slate-700 font-medium">{cat.name}</span>
          </div>
        ) : <span className="text-slate-300 italic text-[11px]">—</span>;
      },
    },
    {
      id: "steps_count",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Steps</span>,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <ListChecks size={13} className="text-slate-400" />
          <span className="text-[12.5px] font-semibold text-slate-700">{row.original.steps_count ?? 0}</span>
        </div>
      ),
      size: 80,
    },
    {
      id: "fee_days",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Fee / Days</span>,
      cell: ({ row }) => {
        const { fee, days_min, days_max } = row.original;
        return (
          <div className="space-y-0.5">
            {fee ? (
              <div className="flex items-center gap-1 text-[12px] text-slate-700"><DollarSign size={11} className="text-slate-400" />{Number(fee).toLocaleString()} ETB</div>
            ) : <span className="text-[11px] text-slate-300 italic">Free</span>}
            {(days_min || days_max) && (
              <div className="flex items-center gap-1 text-[11px] text-slate-400"><Clock size={10} /> {days_min ?? "?"} – {days_max ?? "?"} days</div>
            )}
          </div>
        );
      },
      size: 130,
    },
    {
      accessorKey: "version",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ver.</span>,
      cell: ({ row }) => (
        <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">v{row.getValue("version")}</span>
      ),
      size: 60,
    },
    {
      accessorKey: "is_active",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</span>,
      cell: ({ row }) => {
        const active = row.getValue("is_active") as boolean;
        return active ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold border" style={{ color: "#14532d", background: "#f0fdf4", borderColor: "#86efac" }}>
            <CheckCircle2 size={11} /> Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold border" style={{ color: "#6b7280", background: "#f9fafb", borderColor: "#d1d5db" }}>
            <MinusCircle size={11} /> Inactive
          </span>
        );
      },
      size: 110,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => {
        const svc = row.original;
        return (
          <RowActionsMenu actions={[
            { label: "View Details", icon: Eye,    onClick: () => navigate(`/la/dashboard/services/${svc.id}/view`) },
            { label: "Edit Service", icon: Pencil, onClick: () => navigate(`/la/dashboard/services/${svc.id}/edit`) },
            { label: "Delete",       icon: Trash2, onClick: () => setDeleteConfirmId(svc.id), destructive: true, divider: true },
          ]} />
        );
      },
      size: 50,
    },
  ];

  const table = useReactTable({
    data: services, columns,
    enableRowSelection: true, onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnVisibility, rowSelection },
  });

  const selectedCount = Object.values(rowSelection).filter(Boolean).length;

  const { data: allServicesData } = useServices({ with: "category", per_page: 1000 });
  const allServices    = allServicesData?.data ?? [];
  const totalCount     = allServicesData?.meta?.total ?? allServices.length;
  const activeCount    = allServices.filter((s) => s.is_active).length;
  const inactiveCount  = allServices.filter((s) => !s.is_active).length;
  const thisMonthCount = allServices.filter((s) => {
    const d = new Date(s.created_at), now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const toggleCols = table.getAllColumns().filter((c) => c.getCanHide()).map((c) => ({
    id: c.id, label: c.id.replace(/_/g, " "), visible: c.getIsVisible(), toggle: () => c.toggleVisibility(),
  }));

  return (
    <div className="space-y-5 max-w-[1400px]">
      <PageHeader
        title="Services"
        subtitle="Manage all government e-services. Each service has steps and required documents."
        actions={
          <>
            <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              <RefreshCcw size={13} className={isFetching ? "animate-spin" : ""} /> Refresh
            </button>
            <button className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              <Download size={13} /> Export
            </button>
            <button onClick={() => navigate("/la/dashboard/services/new")} disabled={isFetching}
              className="flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed">
              <Plus size={14} /> Add Service
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Services"   value={totalCount}     />
        <StatCard label="Active"           value={activeCount}    color="#14532d" bg="#f0fdf4" border="#86efac" />
        <StatCard label="Inactive / Draft" value={inactiveCount}  color="#6b7280" bg="#f9fafb" border="#d1d5db" />
        <StatCard label="Added This Month" value={thisMonthCount} color="#1a56db" bg="#eef3fb" border="#c5d6f0" />
      </div>

      <div className="bg-white border border-[#e2e8f0] overflow-visible">
        {selectedCount > 0 && (
          <div className="flex items-center gap-3 px-5 py-2.5 bg-[#0d2137] border-b border-[#1a3a5c]">
            <span className="text-[12px] font-bold text-white">{selectedCount} service{selectedCount !== 1 ? "s" : ""} selected</span>
            <button onClick={() => setBulkDeleteOpen(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-red-600 border border-red-700 hover:bg-red-700 transition-colors ml-2">
              <Trash2 size={12} /> Delete Selected
            </button>
            <button onClick={() => setRowSelection({})} className="flex items-center gap-1 ml-auto text-[11px] text-slate-400 hover:text-white transition-colors">
              <X size={12} /> Clear
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
          <div className="relative flex-1 max-w-xs">
            <RefreshCcw size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isFetching ? "animate-spin text-[#1a56db]" : "text-slate-400"}`} />
            <input type="text" placeholder="Search by name..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-[12.5px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 transition-all placeholder:text-slate-400" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Filter size={13} className="text-slate-400 shrink-0" />
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
                className="py-2 pl-2 pr-7 text-[12px] font-medium text-slate-600 bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] cursor-pointer">
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "" | "active" | "inactive")}
              className="py-2 pl-2 pr-7 text-[12px] font-medium text-slate-600 bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] cursor-pointer">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[11px] text-slate-400">
              {meta ? `${meta.from ?? 0}–${meta.to ?? 0} of ${meta.total}` : `${services.length}`} record{(meta?.total ?? services.length) !== 1 ? "s" : ""}
              {(searchInput || statusFilter || categoryFilter) && " (filtered)"}
            </span>
            <ColumnToggleMenu columns={toggleCols} />
          </div>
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
                <TableRow><TableCell colSpan={columns.length} className="h-48 text-center">
                  <div className="flex flex-col items-center justify-center gap-3 text-slate-400">
                    <RefreshCcw size={22} className="animate-spin text-[#1a56db]" />
                    <p className="text-[13px] font-medium">Loading services...</p>
                  </div>
                </TableCell></TableRow>
              ) : isError ? (
                <TableRow><TableCell colSpan={columns.length} className="h-48 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="w-10 h-10 bg-red-50 border border-red-200 flex items-center justify-center"><AlertTriangle size={18} className="text-red-500" /></div>
                    <p className="text-[13px] font-semibold text-slate-700">Failed to load data</p>
                    <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#1a56db] border border-[#c5d6f0] hover:bg-[#eef3fb] transition-colors">
                      <RefreshCcw size={12} /> Retry
                    </button>
                  </div>
                </TableCell></TableRow>
              ) : table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row, i) => (
                  <TableRow key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                    className={`group border-b border-[#f8fafc] transition-colors cursor-pointer ${row.getIsSelected() ? "bg-[#eef3fb]" : "hover:bg-[#f8fafc]"} ${i === table.getRowModel().rows.length - 1 ? "border-b-0" : ""}`}
                    onClick={() => navigate(`/la/dashboard/services/${row.original.id}/view`)}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-4 py-3.5 align-middle"
                        onClick={(e) => (cell.column.id === "actions" || cell.column.id === "select") && e.stopPropagation()}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={columns.length} className="h-56 text-center">
                  <div className="flex flex-col items-center justify-center gap-4">
                    <div className="w-14 h-14 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center"><Blocks size={24} className="text-[#1a56db]" /></div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#0d2137]">No services found</p>
                      <p className="text-[12px] text-slate-400 mt-1">{searchInput || statusFilter || categoryFilter ? "No results match your filters." : "Create your first service to get started."}</p>
                    </div>
                    {!searchInput && !statusFilter && !categoryFilter && (
                      <button onClick={() => navigate("/la/dashboard/services/new")}
                        className="flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#1a56db] hover:bg-[#1648c0] transition-colors">
                        <Plus size={13} /> Add Service
                      </button>
                    )}
                  </div>
                </TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {meta && <TablePagination meta={meta} onPageChange={setPage} onPerPageChange={(pp) => { setPerPage(pp); setPage(1); }} />}
      </div>

      <DeleteConfirmModal open={deleteConfirmId !== null} onCancel={() => setDeleteConfirmId(null)} onConfirm={handleDeleteConfirm}
        isPending={deleteMutation.isPending} resourceName={deleteTarget?.name}
        description="All steps and document attachments for this service will also be deleted. This action cannot be undone." />

      <DeleteConfirmModal open={bulkDeleteOpen} onCancel={() => setBulkDeleteOpen(false)} onConfirm={handleBulkDelete}
        isPending={bulkDeleting} resourceName={`${selectedCount} selected service${selectedCount !== 1 ? "s" : ""}`}
        description="All steps and document attachments for the selected services will also be permanently deleted." />
    </div>
  );
}
