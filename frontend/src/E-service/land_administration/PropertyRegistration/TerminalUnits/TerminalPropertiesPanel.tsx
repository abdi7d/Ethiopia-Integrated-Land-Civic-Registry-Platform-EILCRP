import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Home, Search, Plus, Eye, Copy, RefreshCcw } from "lucide-react";
import toast from "react-hot-toast";

import { propertyApi, type Property } from "@/api/properties";
import type { Jurisdiction } from "@/api/jurisdictions";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import { TablePagination } from "@/E-service/land_administration/shared";
import { DEFAULT_PER_PAGE } from "@/api/pagination";

interface Props {
  terminal: Jurisdiction;
}

export default function TerminalPropertiesPanel({ terminal }: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<string>("");
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState<number>(DEFAULT_PER_PAGE);

  const { data: result, isLoading, isError, refetch } = useQuery({
    queryKey: ["terminal-properties", terminal.public_id, page, perPage, search, status],
    queryFn: () =>
      propertyApi.getAll({
        jurisdiction_public_id: terminal.public_id,
        search: search || undefined,
        status: (status as any) || undefined,
        page,
        per_page: perPage,
      }),
    enabled: !!terminal.public_id,
  });

  const properties = result?.data ?? [];
  const meta = result?.meta;

  const columns: ColumnDef<Property>[] = [
    {
      id: "upi",
      header: "UPI Code",
      cell: (row) => {
        const upiVal = row.upi || row.full_code || `#PR-${row.id}`;
        return (
          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                navigator.clipboard.writeText(upiVal);
                toast.success("UPI copied to clipboard");
              }}
              className="text-app-muted hover:text-app-accent p-0.5 cursor-pointer shrink-0"
              title="Copy UPI"
            >
              <Copy size={11} />
            </button>
            <span className="font-mono text-[11.5px] font-bold text-app-dark">{upiVal}</span>
          </div>
        );
      },
    },
    {
      id: "house_number",
      header: "House Number",
      cell: (row) => {
        const num = row.house_number || (row.property_number ? `#${String(row.property_number).padStart(6, "0")}` : "—");
        return <span className="font-mono font-bold text-[12px] text-app-dark">{num}</span>;
      },
    },
    {
      id: "type",
      header: "Category → Type",
      cell: (row) => {
        const catName = row.property_type?.category_name || row.property_type?.category?.name || "";
        const typeName = row.property_type?.name || "";
        return (
          <div>
            <p className="text-[12px] font-bold text-app-dark">{typeName || "Standard Property"}</p>
            {catName && <p className="text-[10px] text-app-muted">{catName}</p>}
          </div>
        );
      },
    },
    {
      id: "road",
      header: "Road",
      cell: (row) => (
        <span className="text-[11.5px] text-app-muted">
          {row.road?.name || "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => (
        <span
          className={`text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 ${
            row.status === "active"
              ? "text-emerald-700 bg-emerald-50 border border-emerald-200"
              : row.status === "pending"
              ? "text-amber-700 bg-amber-50 border border-amber-200"
              : "text-slate-600 bg-slate-100 border border-slate-200"
          }`}
        >
          {row.status || "active"}
        </span>
      ),
    },
    {
      id: "action",
      header: <span className="text-right block">Action</span>,
      cell: (row) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/la/dashboard/properties/${row.id}`)}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <Eye size={11} /> View
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1 min-w-[160px] max-w-[280px]">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search properties in this unit..."
              className="w-full pl-7 pr-3 py-1.5 border border-app-muted/30 text-[12px] outline-none focus:border-app-accent rounded-none bg-white font-medium"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="border border-app-muted/30 px-2.5 py-1.5 text-[12px] outline-none focus:border-app-accent bg-white font-medium rounded-none"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => navigate("/la/dashboard/properties/new")}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
        >
          <Plus size={12} /> Register Property
        </button>
      </div>

      {/* Properties DataTable */}
      <DataTable<Property>
        data={properties}
        columns={columns}
        getRowId={(p) => p.id}
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        onRowClick={(p) => navigate(`/la/dashboard/properties/${p.id}`)}
        page={page}
        perPage={perPage}
        emptyState={
          <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-12 h-12 mb-3 flex items-center justify-center bg-slate-100 border border-slate-200">
              <Home size={22} className="text-app-muted" />
            </div>
            <h3 className="text-[14px] font-bold text-app-dark">
              No Properties Registered In This Terminal Unit
            </h3>
            <p className="text-[11.5px] text-app-muted mt-1 leading-relaxed">
              Properties assigned to terminal jurisdiction <span className="font-mono font-bold text-app-dark">{terminal.name}</span> ({terminal.code}) will appear here automatically.
            </p>
            <button
              onClick={() => navigate("/la/dashboard/properties/new")}
              className="mt-4 px-4 py-2 bg-app-accent hover:bg-app-accent-dark text-white font-bold text-xs uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs flex items-center gap-1.5"
            >
              <Plus size={13} /> Register New Property
            </button>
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
