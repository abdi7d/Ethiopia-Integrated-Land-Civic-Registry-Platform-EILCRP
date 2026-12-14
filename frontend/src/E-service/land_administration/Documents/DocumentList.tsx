import * as React from "react";
import {
  type ColumnDef, flexRender, getCoreRowModel, getSortedRowModel,
  type SortingState, useReactTable, type VisibilityState, type RowSelectionState,
} from "@tanstack/react-table";
import {
  ArrowUpDown, FileStack, Plus, RefreshCcw, Pencil, Trash2,
  AlertTriangle, CheckCircle2, MinusCircle, Upload, Ban, Filter, Download, X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDocuments, useDeleteDocument } from "@/hooks/useDocuments";
import type { Document } from "@/api/documents";
import { PageHeader, StatCard, DeleteConfirmModal, ColumnToggleMenu, RowActionsMenu, TablePagination } from "../shared";
import { DEFAULT_PER_PAGE } from "@/api/pagination";
import DocumentForm from "./DocumentForm";

function useDebounce<T>(value: T, delay = 400): T {
  const [d, setD] = React.useState(value);
  React.useEffect(() => { const t = setTimeout(() => setD(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return d;
}

export default function DocumentList() {
  const [searchInput, setSearchInput]   = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"" | "active" | "inactive">("");
  const [page, setPage]                 = React.useState(1);
  const [perPage, setPerPage]           = React.useState<number>(DEFAULT_PER_PAGE);
  const debouncedSearch                 = useDebounce(searchInput, 400);

  React.useEffect(() => setPage(1), [debouncedSearch, statusFilter]);

  const result = useDocuments({ search: debouncedSearch || undefined, status: statusFilter || undefined, page, per_page: perPage });
  const { isLoading, isError, isFetching, refetch } = result;
  const documents = result.data?.data ?? [];
  const meta      = result.data?.meta;

  const deleteMutation = useDeleteDocument();

  const [isFormOpen, setIsFormOpen]           = React.useState(false);
  const [docToEdit, setDocToEdit]             = React.useState<Document | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<number | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen]   = React.useState(false);
  const [bulkDeleting, setBulkDeleting]       = React.useState(false);
  const [rowSelection, setRowSelection]       = React.useState<RowSelectionState>({});
  const deleteTarget = documents.find((d) => d.id === deleteConfirmId);

  const [sorting, setSorting]                   = React.useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});

  const openEdit   = (doc: Document) => { setDocToEdit(doc); setIsFormOpen(true); };
  const openCreate = () => { setDocToEdit(null); setIsFormOpen(true); };
  const closeForm  = () => { setIsFormOpen(false); setDocToEdit(null); };

  const handleDeleteConfirm = () => {
    if (deleteConfirmId === null) return;
    deleteMutation.mutate(deleteConfirmId, {
      onSuccess: () => { toast.success("Document deleted"); setDeleteConfirmId(null); },
      onError: (e: any) => toast.error(e.response?.data?.message || "Cannot delete — document may be in use"),
    });
  };

  const handleBulkDelete = async () => {
    const selectedIds = Object.keys(rowSelection).filter((k) => rowSelection[k]).map((k) => documents[Number(k)]?.id).filter(Boolean) as number[];
    setBulkDeleting(true);
    let failed = 0;
    for (const id of selectedIds) { try { await deleteMutation.mutateAsync(id); } catch { failed++; } }
    setBulkDeleting(false); setBulkDeleteOpen(false); setRowSelection({});
    if (failed === 0) toast.success(`${selectedIds.length} document${selectedIds.length !== 1 ? "s" : ""} deleted`);
    else toast.error(`${failed} deletion${failed !== 1 ? "s" : ""} failed — some may be in use`);
    refetch();
  };

  const columns: ColumnDef<Document>[] = [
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
          Document Name <ArrowUpDown size={11} />
        </button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
            <FileStack size={13} className="text-[#1a56db]" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#0d2137]">{row.getValue("name")}</p>
            <p className="text-[10px] text-slate-400 font-mono">{row.original.code}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "issuing_authority",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Issuing Authority</span>,
      cell: ({ row }) => <span className="text-[12.5px] text-slate-600">{row.getValue("issuing_authority") || <span className="text-slate-300 italic">—</span>}</span>,
    },
    {
      accessorKey: "is_uploadable",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Upload</span>,
      cell: ({ row }) => {
        const uploadable = row.getValue("is_uploadable") as boolean;
        return uploadable ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold border" style={{ color: "#1e40af", background: "#eff6ff", borderColor: "#93c5fd" }}>
            <Upload size={10} /> Allowed
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold border" style={{ color: "#6b7280", background: "#f9fafb", borderColor: "#d1d5db" }}>
            <Ban size={10} /> Physical
          </span>
        );
      },
      size: 110,
    },
    {
      accessorKey: "allowed_file_types",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">File Types</span>,
      cell: ({ row }) => {
        const types = row.getValue("allowed_file_types") as string[];
        if (!types?.length) return <span className="text-slate-300 text-[11px] italic">Any</span>;
        const visible = types.slice(0, 3);
        const overflow = types.length - 3;
        return (
          <div className="flex items-center gap-1 flex-nowrap">
            {visible.map((t) => (
              <span key={t} className="px-1.5 py-0.5 text-[9px] font-bold bg-[#eef3fb] text-[#1a56db] border border-[#c5d6f0] uppercase tracking-wide whitespace-nowrap">{t}</span>
            ))}
            {overflow > 0 && <span className="px-1.5 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">+{overflow}</span>}
          </div>
        );
      },
    },
    {
      accessorKey: "max_file_size_kb",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Max Size</span>,
      cell: ({ row }) => {
        const kb = row.getValue("max_file_size_kb") as number | null;
        if (!kb) return <span className="text-slate-300 text-[11px] italic">—</span>;
        return <span className="text-[12px] text-slate-600">{kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`}</span>;
      },
      size: 100,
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
      accessorKey: "created_at",
      header: () => <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date Added</span>,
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
        const doc = row.original;
        return (
          <RowActionsMenu actions={[
            { label: "Edit Document", icon: Pencil, onClick: () => openEdit(doc) },
            { label: "Delete", icon: Trash2, onClick: () => setDeleteConfirmId(doc.id), destructive: true, divider: true },
          ]} />
        );
      },
      size: 50,
    },
  ];

  const table = useReactTable({
    data: documents, columns,
    enableRowSelection: true, onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnVisibility, rowSelection },
  });

  const selectedCount = Object.values(rowSelection).filter(Boolean).length;

  const { data: allDocsData } = useDocuments({ per_page: 1000 });
  const allDocs         = allDocsData?.data ?? [];
  const totalCount      = allDocsData?.meta?.total ?? allDocs.length;
  const activeCount     = allDocs.filter((d) => d.is_active).length;
  const uploadableCount = allDocs.filter((d) => d.is_uploadable).length;
  const thisMonthCount  = allDocs.filter((d) => {
    const dt = new Date(d.created_at), now = new Date();
    return dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear();
  }).length;

  const toggleCols = table.getAllColumns().filter((c) => c.getCanHide()).map((c) => ({
    id: c.id, label: c.id.replace(/_/g, " "), visible: c.getIsVisible(), toggle: () => c.toggleVisibility(),
  }));

  return (
    <div className="space-y-5 max-w-[1400px]">
      <PageHeader
        title="Documents"
        subtitle="Manage the reusable document library. Documents can be attached to any service step."
        actions={
          <>
            <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              <RefreshCcw size={13} className={isFetching ? "animate-spin" : ""} /> Refresh
            </button>
            <button className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              <Download size={13} /> Export
            </button>
            <button onClick={openCreate} disabled={isFetching} className="flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed">
              <Plus size={14} /> Add Document
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Documents"  value={totalCount}      />
        <StatCard label="Active"           value={activeCount}     color="#14532d" bg="#f0fdf4" border="#86efac" />
        <StatCard label="Uploadable"       value={uploadableCount} color="#1e40af" bg="#eff6ff" border="#93c5fd" />
        <StatCard label="Added This Month" value={thisMonthCount}  color="#1a56db" bg="#eef3fb" border="#c5d6f0" />
      </div>

      <div className="bg-white border border-[#e2e8f0] overflow-visible">
        {selectedCount > 0 && (
          <div className="flex items-center gap-3 px-5 py-2.5 bg-[#0d2137] border-b border-[#1a3a5c]">
            <span className="text-[12px] font-bold text-white">{selectedCount} document{selectedCount !== 1 ? "s" : ""} selected</span>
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
            <input type="text" placeholder="Search by name or code..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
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
              {meta ? `${meta.from ?? 0}–${meta.to ?? 0} of ${meta.total}` : `${documents.length}`} record{(meta?.total ?? documents.length) !== 1 ? "s" : ""}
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
                    <p className="text-[13px] font-medium">Loading documents...</p>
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
                    <div className="w-14 h-14 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center"><FileStack size={24} className="text-[#1a56db]" /></div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#0d2137]">No documents found</p>
                      <p className="text-[12px] text-slate-400 mt-1">{searchInput || statusFilter ? "No results match your search." : "Add your first document to the library."}</p>
                    </div>
                    {!searchInput && !statusFilter && (
                      <button onClick={openCreate} className="flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#1a56db] hover:bg-[#1648c0] transition-colors">
                        <Plus size={13} /> Add Document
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
        description="This document will be permanently removed. It cannot be deleted if currently attached to a service step." />

      <DeleteConfirmModal open={bulkDeleteOpen} onCancel={() => setBulkDeleteOpen(false)} onConfirm={handleBulkDelete}
        isPending={bulkDeleting} resourceName={`${selectedCount} selected document${selectedCount !== 1 ? "s" : ""}`}
        description="Documents currently attached to service steps cannot be deleted and will be skipped." />

      {isFormOpen && (
        <DocumentForm isOpen={isFormOpen} onClose={closeForm} documentToEdit={docToEdit} />
      )}
    </div>
  );
}
