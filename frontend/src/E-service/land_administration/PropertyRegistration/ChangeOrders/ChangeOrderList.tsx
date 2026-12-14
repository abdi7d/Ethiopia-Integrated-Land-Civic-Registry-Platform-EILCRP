import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FileStack,
  Plus,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  FileText,
  Calendar,
  RotateCcw,
  ChevronLeft,
} from "lucide-react";
import { useChangeOrders } from "@/hooks/useChangeOrders";
import type {
  JurisdictionChangeOrder,
  ChangeOrderStatus,
  ChangeOrderType,
} from "@/api/changeOrders";
import DataTable, { type ColumnDef } from "@/components/common/DataTable";
import Breadcrumb from "@/components/common/Breadcrumb";

const STATUS_BADGE_STYLES: Record<ChangeOrderStatus, { bg: string; text: string; label: string; icon: React.ElementType }> = {
  draft: {
    bg: "bg-slate-100 border border-slate-300",
    text: "text-slate-700",
    label: "Draft",
    icon: Clock,
  },
  pending_approval: {
    bg: "bg-amber-50 border border-amber-300",
    text: "text-amber-800",
    label: "Pending Approval",
    icon: Clock,
  },
  approved: {
    bg: "bg-blue-50 border border-blue-300",
    text: "text-blue-800",
    label: "Approved",
    icon: CheckCircle2,
  },
  published: {
    bg: "bg-emerald-50 border border-emerald-300",
    text: "text-emerald-800",
    label: "Published (Live)",
    icon: CheckCircle2,
  },
  rejected: {
    bg: "bg-rose-50 border border-rose-300",
    text: "text-rose-800",
    label: "Rejected",
    icon: XCircle,
  },
  revoked: {
    bg: "bg-slate-200 border border-slate-400",
    text: "text-slate-800",
    label: "Revoked",
    icon: AlertCircle,
  },
};

const CHANGE_TYPE_LABELS: Record<ChangeOrderType, string> = {
  rename: "Rename Unit",
  reclassify: "Reclassify Level/Type",
  reparent: "Reparent / Reassign",
  boundary_revision: "Boundary Revision",
  merge: "Administrative Merge",
  split: "Administrative Split",
  partial_transfer: "Partial Territory Transfer",
  dissolution: "Dissolution",
  activation: "Activation",
};

export default function ChangeOrderList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const searchParam = searchParams.get("search") || "";
  const statusParam = (searchParams.get("status") || "") as ChangeOrderStatus | "";
  const typeParam = (searchParams.get("change_type") || "") as ChangeOrderType | "";
  const pageParam = Number(searchParams.get("page") || "1");

  const [searchInput, setSearchInput] = React.useState(searchParam);

  const { data, isLoading } = useChangeOrders({
    search: searchParam || undefined,
    status: statusParam || undefined,
    change_type: typeParam || undefined,
    page: pageParam,
    per_page: 15,
  });

  const orders = data?.data || [];
  const meta = data?.meta;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (searchInput) next.set("search", searchInput);
      else next.delete("search");
      next.set("page", "1");
      return next;
    });
  };

  const handleStatusChange = (val: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val) next.set("status", val);
      else next.delete("status");
      next.set("page", "1");
      return next;
    });
  };

  const handleTypeChange = (val: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val) next.set("change_type", val);
      else next.delete("change_type");
      next.set("page", "1");
      return next;
    });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  };

  const columns = React.useMemo<ColumnDef<JurisdictionChangeOrder>[]>(
    () => [
      {
        id: "order_number",
        header: "Order Number",
        accessorKey: "order_number",
        cell: (order) => (
          <div className="flex items-center gap-1.5">
            <FileStack size={14} className="text-app-accent shrink-0" />
            <span className="font-mono font-bold text-app-dark text-[11.5px]">
              {order.order_number}
            </span>
          </div>
        ),
      },
      {
        id: "title",
        header: "Title & Purpose",
        accessorKey: "title",
        cell: (order) => (
          <div className="space-y-0.5 max-w-sm">
            <p className="font-bold text-app-dark text-[12px] truncate">{order.title}</p>
            {order.reason && (
              <p className="text-[11px] text-app-muted truncate">{order.reason}</p>
            )}
          </div>
        ),
      },
      {
        id: "change_type",
        header: "Change Type",
        accessorKey: "change_type",
        cell: (order) => (
          <span className="inline-flex px-2 py-0.5 text-[10.5px] font-bold bg-slate-100 text-app-dark border border-slate-300 rounded-none uppercase tracking-wider">
            {CHANGE_TYPE_LABELS[order.change_type] || order.change_type}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cell: (order) => {
          const style = STATUS_BADGE_STYLES[order.status] || STATUS_BADGE_STYLES.draft;
          const Icon = style.icon;
          return (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10.5px] font-bold rounded-none uppercase tracking-wider ${style.bg} ${style.text}`}
            >
              <Icon size={11} />
              {style.label}
            </span>
          );
        },
      },
      {
        id: "proposed_effective_date",
        header: "Effective Date",
        accessorKey: "proposed_effective_date",
        cell: (order) => (
          <div className="flex items-center gap-1 text-[11px] text-app-dark font-medium">
            <Calendar size={12} className="text-app-muted" />
            <span>{order.effective_date || order.proposed_effective_date || "—"}</span>
          </div>
        ),
      },
      {
        id: "creator",
        header: "Initiator",
        cell: (order) => (
          <span className="text-[11px] text-app-muted font-medium">
            {order.creator?.name || "System Admin"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: (order) => (
          <button
            onClick={() => navigate(`/la/dashboard/change-orders/${order.id}`)}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors rounded-none cursor-pointer uppercase tracking-wider"
          >
            <Eye size={12} /> View
          </button>
        ),
      },
    ],
    [navigate]
  );

  return (
    <div className="w-full max-w-full space-y-4">
      {/* ── BREADCRUMB & TOP ACTIONS ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/la/dashboard/jurisdictions")}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-app-success hover:bg-app-success-hover border border-app-success transition-colors shrink-0 rounded-none cursor-pointer uppercase tracking-wider"
          >
            <ChevronLeft size={13} /> Back
          </button>
          <Breadcrumb
            items={[
              { label: "Land Administration", onClick: () => navigate("/la/dashboard") },
              { label: "Jurisdictions", onClick: () => navigate("/la/dashboard/jurisdictions") },
              { label: "Change Orders", isLast: true },
            ]}
          />
        </div>

        <button
          onClick={() => navigate("/la/dashboard/change-orders/new")}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
        >
          <Plus size={13} /> + Create Change Order
        </button>
      </div>

      {/* ── HERO BANNER ── */}
      <div className="w-full bg-app-dark text-white p-5 rounded-none shadow-sm space-y-2">
        <div className="flex items-center gap-2">
          <FileStack size={18} className="text-app-accent" />
          <span className="text-[10px] font-black text-white/70 uppercase tracking-[0.18em]">
            Temporal Registry & Governance
          </span>
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-black text-white leading-tight tracking-tight">
          Jurisdiction Change Orders
        </h1>
        <p className="text-[12px] font-medium text-app-light max-w-3xl leading-relaxed">
          Manage auditable administrative lifecycle changes including renaming, hierarchy reparenting, reclassifications, and territory revisions. Published orders generate immutable temporal versions.
        </p>
      </div>

      {/* ── FILTER TOOLBAR ── */}
      <div className="bg-white border border-slate-200 p-3 rounded-none shadow-xs flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md">
          <div className="relative w-full">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search order #, title, legal ref, reason..."
              className="w-full pl-8 pr-3 py-1.5 text-[12px] bg-slate-50 border border-slate-300 focus:outline-none focus:border-app-accent rounded-none font-sans"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-[11px] font-bold text-white bg-app-dark hover:bg-app-accent transition-colors rounded-none cursor-pointer uppercase tracking-wider"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusParam}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="px-2.5 py-1.5 text-[11.5px] font-bold bg-slate-50 border border-slate-300 text-app-dark rounded-none focus:outline-none focus:border-app-accent"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={typeParam}
            onChange={(e) => handleTypeChange(e.target.value)}
            className="px-2.5 py-1.5 text-[11.5px] font-bold bg-slate-50 border border-slate-300 text-app-dark rounded-none focus:outline-none focus:border-app-accent"
          >
            <option value="">All Change Types</option>
            <option value="rename">Rename Unit</option>
            <option value="reclassify">Reclassify Level</option>
            <option value="reparent">Reparent / Reassign</option>
            <option value="boundary_revision">Boundary Revision</option>
            <option value="merge">Merge</option>
            <option value="split">Split</option>
          </select>

          {(searchParam || statusParam || typeParam) && (
            <button
              onClick={handleClearFilters}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors rounded-none cursor-pointer uppercase tracking-wider"
            >
              <RotateCcw size={11} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* ── DATA TABLE ── */}
      <div className="bg-white border border-slate-200 shadow-xs rounded-none overflow-hidden">
        <DataTable
          columns={columns}
          data={orders}
          getRowId={(o) => o.id}
          isLoading={isLoading}
          emptyState={
            <p className="text-[12px] text-app-muted font-bold text-center py-8">
              No change orders found matching your filters.
            </p>
          }
        />
      </div>
    </div>
  );
}
