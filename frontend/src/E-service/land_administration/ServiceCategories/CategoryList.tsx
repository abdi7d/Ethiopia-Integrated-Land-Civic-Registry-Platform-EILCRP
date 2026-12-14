import * as React from "react";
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
  ArrowUpDown,
  Layers,
  Plus,
  RefreshCcw,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
  Download,
  Eye,
  Filter,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCategories, useDeleteCategory } from "@/hooks/useServiceCategories";
import type { ServiceCategory } from "@/api/serviceCategories";
import {
  PageHeader,
  StatCard,
  DeleteConfirmModal,
  ColumnToggleMenu,
  RowActionsMenu,
  TablePagination,
} from "../shared";
import { DEFAULT_PER_PAGE } from "@/api/pagination";
import CategoryForm from "./CategoryForm";

function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function CategoryList() {
  const [searchInput, setSearchInput]   = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"" | "active" | "inactive">("");
  const [page, setPage]                 = React.useState(1);
  const [perPage, setPerPage]           = React.useState<number>(DEFAULT_PER_PAGE);
  const debouncedSearch = useDebounce(searchInput, 400);

  React.useEffect(() => setPage(1), [debouncedSearch, statusFilter]);

  const result = useCategories({
    search:   debouncedSearch || undefined,
    status:   statusFilter   || undefined,
    page,
    per_page: perPage,
  });
  const { isLoading, isError, isFetching, refetch } = result;
  const categories = result.data?.data ?? [];
  const meta       = result.data?.meta;

  const deleteMutation = useDeleteCategory();

  const [isFormOpen, setIsFormOpen]           = React.useState(false);
  const [categoryToEdit, setCategoryToEdit]   = React.useState<ServiceCategory | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<number | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen]   = React.useState(false);
  const [bulkDeleting, setBulkDeleting]       = React.useState(false);
  const [rowSelection, setRowSelection]       = React.useState<RowSelectionState>({});

  const deleteTarget = categories.find((c) => c.id === deleteConfirmId);

  const [sorting, setSorting]                   = React.useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});

  const openEdit   = (cat: ServiceCategory) => { setCategoryToEdit(cat); setIsFormOpen(true); };
  const openCreate = () => { setCategoryToEdit(null); setIsFormOpen(true); };
  const closeForm  = () => { setIsFormOpen(false); setCategoryToEdit(null); };

  const handleDeleteConfirm = () => {
    if (deleteConfirmId === null) return;
    deleteMutation.mutate(deleteConfirmId, {
      onSuccess: () => { toast.success("Category deleted"); setDeleteConfirmId(null); },
      onError: (err: any) => toast.error(err.response?.data?.message || "Failed to delete"),
    });
  };

  const handleBulkDelete = async () => {
    const selectedIds = Object.keys(rowSelection)
      .filter((k) => rowSelection[k])
      .map((k) => categories[Number(k)]?.id)
      .filter(Boolean) as number[];

    setBulkDeleting(true);
    let failed = 0;
    for (const id of selectedIds) {
      try { await deleteMutation.mutateAsync(id); }
      catch { failed++; }
    }
    setBulkDeleting(false);
    setBulkDeleteOpen(false);
    setRowSelection({});
    if (failed === 0) {
      toast.success(`${selectedIds.length} categor${selectedIds.length !== 1 ? "ies" : "y"} deleted`);
    } else {
      toast.error(`${failed} deletion${failed !== 1 ? "s" : ""} failed`);
    }
    refetch();
  };

  const columns: ColumnDef<ServiceCategory>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <input type="checkbox" checked={table.getIsAllPageRowsSelected()}
          ref={(el) => { if (el) el.indeterminate = table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected(); }}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          className="w-3.5 h-3.5 accent-[#1a56db] cursor-pointer" aria-label="Select all" />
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
          Category Name <ArrowUpDown size={11} />
        </button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 border border-[#dde3ea] bg-[#f8fafc] flex items-center justify-center shrink-0 overflow-hidden">
            {row.original.icon_url
              ? <img src={row.original.icon_url} alt={row.original.name} className="w-full h-full object-contain" />
              : <Layers size={15} className="text-slate-400" />}
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#0d2137]">{row.getValue("name")}</p>
            <p className="text-[11px] text-slate-400 font-mono">{row.original.slug}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "is_active",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</span>,
      cell: ({ row }) => {
        const active = row.getValue("is_active") as boolean;
        return active ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold border"
            style={{ color: "#14532d", background: "#f0fdf4", borderColor: "#86efac" }}>
            <CheckCircle2 size={11} /> Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold border"
            style={{ color: "#6b7280", background: "#f9fafb", borderColor: "#d1d5db" }}>
            <MinusCircle size={11} /> Inactive
          </span>
        );
      },
      size: 110,
    },
    {
      accessorKey: "created_at",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date Created</span>,
      cell: ({ row }) => {
        const d = new Date(row.getValue("created_at"));
        return <span className="text-[12px] text-slate-500">{d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</span>;
      },
      size: 130,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => {
        const cat = row.original;
        return (
          <RowActionsMenu actions={[
            { label: "Edit Category", icon: Pencil, onClick: () => openEdit(cat) },
            { label: "Copy Slug",     icon: Eye,    onClick: () => { navigator.clipboard.writeText(cat.slug); toast.success("Slug copied"); } },
            { label: "Delete",        icon: Trash2, onClick: () => setDeleteConfirmId(cat.id), destructive: true, divider: true },
          ]} />
        );
      },
      size: 50,
    },
  ];

  const table = useReactTable({
    data: categories,
    columns,
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnVisibility, rowSelection },
  });

  const selectedCount = Object.values(rowSelection).filter(Boolean).length;

  const { data: allCategoriesData } = useCategories({ per_page: 1000 });
  const allCategories  = allCategoriesData?.data ?? [];
  const totalCount     = allCategoriesData?.meta?.total ?? allCategories.length;
  const activeCount    = allCategories.filter((c) => c.is_active).length;
  const inactiveCount  = allCategories.filter((c) => !c.is_active).length;
  const thisMonthCount = allCategories.filter((c) => {
    const d = new Date(c.created_at), now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const toggleCols = table.getAllColumns().filter((col) => col.getCanHide()).map((col) => ({
    id: col.id, label: col.id.replace(/_/g, " "), visible: col.getIsVisible(), toggle: () => col.toggleVisibility(),
  }));

  return (
    <div className="space-y-5 max-w-[1400px]">
      <PageHeader
        title="Service Categories"
        subtitle="Manage top-level categories that classify government services for citizens."
        actions={
          <>
            <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              <RefreshCcw size={13} className={isFetching ? "animate-spin" : ""} /> Refresh
            </button>
            <button className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              <Download size={13} /> Export
            </button>
            <button
              onClick={openCreate}
              disabled={isFetching}
              className="flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Plus size={14} /> Add Category
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Categories" value={totalCount}     />
        <StatCard label="Active"           value={activeCount}    color="#14532d" bg="#f0fdf4" border="#86efac" />
        <StatCard label="Inactive"         value={inactiveCount}  color="#6b7280" bg="#f9fafb" border="#d1d5db" />
        <StatCard label="Added This Month" value={thisMonthCount} color="#1a56db" bg="#eef3fb" border="#c5d6f0" />
      </div>

      <div className="bg-white border border-[#e2e8f0] overflow-visible">
        {selectedCount > 0 && (
          <div className="flex items-center gap-3 px-5 py-2.5 bg-[#0d2137] border-b border-[#1a3a5c]">
            <span className="text-[12px] font-bold text-white">{selectedCount} categor{selectedCount !== 1 ? "ies" : "y"} selected</span>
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
          <div className="flex items-center gap-1.5">
            <Filter size={13} className="text-slate-400 shrink-0" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "" | "active" | "inactive")}
              className="py-2 pl-2 pr-7 text-[12px] font-medium text-slate-600 bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] cursor-pointer">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[11px] text-slate-400">
              {meta ? `${meta.from ?? 0}–${meta.to ?? 0} of ${meta.total}` : `${categories.length}`} record{(meta?.total ?? categories.length) !== 1 ? "s" : ""}
              {(searchInput || statusFilter) && " (filtered)"}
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
                    <p className="text-[13px] font-medium">Loading records...</p>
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
                    className={`group border-b border-[#f8fafc] transition-colors ${row.getIsSelected() ? "bg-[#eef3fb]" : "hover:bg-[#f8fafc]"} ${i === table.getRowModel().rows.length - 1 ? "border-b-0" : ""}`}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-4 py-3.5 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={columns.length} className="h-56 text-center">
                  <div className="flex flex-col items-center justify-center gap-4">
                    <div className="w-14 h-14 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center"><Layers size={24} className="text-[#1a56db]" /></div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#0d2137]">No categories found</p>
                      <p className="text-[12px] text-slate-400 mt-1">{searchInput || statusFilter ? "No results match your search or filter." : "Create your first service category to get started."}</p>
                    </div>
                    {!searchInput && !statusFilter && (
                      <button onClick={openCreate} className="flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#1a56db] hover:bg-[#1648c0] transition-colors">
                        <Plus size={13} /> Add Category
                      </button>
                    )}
                  </div>
                </TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {meta && (
          <TablePagination meta={meta} onPageChange={setPage} onPerPageChange={(pp) => { setPerPage(pp); setPage(1); }} />
        )}
      </div>

      <DeleteConfirmModal open={deleteConfirmId !== null} onCancel={() => setDeleteConfirmId(null)} onConfirm={handleDeleteConfirm}
        isPending={deleteMutation.isPending} resourceName={deleteTarget?.name}
        description="All services belonging to this category will also be deleted. This action cannot be undone." />

      <DeleteConfirmModal open={bulkDeleteOpen} onCancel={() => setBulkDeleteOpen(false)} onConfirm={handleBulkDelete}
        isPending={bulkDeleting} resourceName={`${selectedCount} selected categor${selectedCount !== 1 ? "ies" : "y"}`}
        description="All services belonging to the selected categories will also be deleted. This action cannot be undone." />

      {/* Conditionally mount the Sheet so it fully unmounts when closed.
          This prevents @base-ui portal from intercepting events during background fetches. */}
      {isFormOpen && (
        <CategoryForm
          isOpen={isFormOpen}
          onClose={closeForm}
          categoryToEdit={categoryToEdit}
        />
      )}
    </div>
  );
}
