import * as React from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  FileStack,
  ChevronLeft,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Hash,
  ExternalLink,
  Send,
  Check,
  Play,
  X,
  History,
  MapPin,
  Layers,
  ArrowRight,
  Shield,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  useChangeOrder,
  useSubmitChangeOrder,
  useApproveChangeOrder,
  usePublishChangeOrder,
  useRejectChangeOrder,
} from "@/hooks/useChangeOrders";
import type {
  ChangeOrderStatus,
  ChangeOrderType,
} from "@/api/changeOrders";
import Breadcrumb from "@/components/common/Breadcrumb";
import { DetailSkeleton } from "@/components/common/PageSkeleton";
import { SpatialMapEngine } from "@/components/gis";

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

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-2.5 border-b border-slate-100 last:border-0 flex items-baseline gap-4 min-w-0">
      <span className="w-48 sm:w-56 shrink-0 text-[10.5px] text-app-muted font-bold uppercase tracking-wider text-left">
        {label}
      </span>
      <span className="flex-1 text-[12px] text-app-dark font-semibold text-left break-words">
        {value}
      </span>
    </div>
  );
}

export default function ChangeOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: order, isLoading, isError, refetch } = useChangeOrder(id);

  const submitMut = useSubmitChangeOrder();
  const approveMut = useApproveChangeOrder();
  const publishMut = usePublishChangeOrder();
  const rejectMut = useRejectChangeOrder();

  const [rejectModalOpen, setRejectModalOpen] = React.useState(false);
  const [rejectReason, setRejectReason] = React.useState("");

  if (isLoading) return <DetailSkeleton />;

  if (isError || !order) {
    return (
      <div className="w-full bg-white border border-slate-200 p-10 text-center rounded-none shadow-xs">
        <AlertCircle size={28} className="text-app-accent mx-auto mb-3" />
        <p className="text-[14px] text-app-dark font-bold mb-3">Change order not found or failed to load.</p>
        <button onClick={() => refetch()} className="text-[12px] text-app-accent font-bold hover:underline">
          Retry
        </button>
      </div>
    );
  }

  const statusStyle = STATUS_BADGE_STYLES[order.status] || STATUS_BADGE_STYLES.draft;
  const StatusIcon = statusStyle.icon;

  const mapGeojson = React.useMemo(() => {
    if (order?.boundary_versions && order.boundary_versions.length > 0) {
      return order.boundary_versions[0].boundary_geojson as GeoJSON.GeoJsonObject;
    }
    if (order?.metadata?.boundary_geojson) {
      return order.metadata.boundary_geojson as GeoJSON.GeoJsonObject;
    }
    if (order?.metadata?.transfer_geojson) {
      return order.metadata.transfer_geojson as GeoJSON.GeoJsonObject;
    }
    return null;
  }, [order]);

  const handleSubmitForApproval = async () => {
    try {
      await submitMut.mutateAsync(order.id);
      toast.success("Change order submitted for formal approval");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to submit change order");
    }
  };

  const handleApprove = async () => {
    try {
      await approveMut.mutateAsync(order.id);
      toast.success("Change order approved successfully");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to approve change order");
    }
  };

  const handlePublish = async () => {
    try {
      await publishMut.mutateAsync({ id: order.id });
      toast.success("Change order published & applied to live registry!");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to publish change order");
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for rejecting this change order.");
      return;
    }
    try {
      await rejectMut.mutateAsync({ id: order.id, reason: rejectReason.trim() });
      toast.success("Change order rejected");
      setRejectModalOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to reject change order");
    }
  };

  const meta = order.metadata || {};
  const linkedJurisdictionId = meta.jurisdiction_id;

  return (
    <div className="w-full max-w-full space-y-4">
      {/* ── 1. BREADCRUMB & TOP ACTIONS ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/la/dashboard/change-orders")}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-app-success hover:bg-app-success-hover border border-app-success transition-colors shrink-0 rounded-none cursor-pointer uppercase tracking-wider"
          >
            <ChevronLeft size={13} /> Back
          </button>
          <Breadcrumb
            items={[
              { label: "Land Administration", onClick: () => navigate("/la/dashboard") },
              { label: "Change Orders", onClick: () => navigate("/la/dashboard/change-orders") },
              { label: order.order_number, isLast: true },
            ]}
          />
        </div>

        {/* Workflow Action Buttons Bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {order.status === "draft" && (
            <>
              <button
                onClick={handleSubmitForApproval}
                disabled={submitMut.isPending}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-app-dark bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs disabled:opacity-50"
              >
                <Send size={12} /> Submit For Approval
              </button>
              <button
                onClick={handlePublish}
                disabled={publishMut.isPending}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs disabled:opacity-50"
              >
                <Play size={12} /> Execute & Publish
              </button>
            </>
          )}

          {order.status === "pending_approval" && (
            <>
              <button
                onClick={handleApprove}
                disabled={approveMut.isPending}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-blue-600 hover:bg-blue-700 transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs disabled:opacity-50"
              >
                <Check size={12} /> Approve Order
              </button>
              <button
                onClick={() => setRejectModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-300 transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
              >
                <X size={12} /> Reject
              </button>
            </>
          )}

          {order.status === "approved" && (
            <>
              <button
                onClick={handlePublish}
                disabled={publishMut.isPending}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs disabled:opacity-50"
              >
                <Play size={12} /> Execute & Publish Live
              </button>
              <button
                onClick={() => setRejectModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-300 transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
              >
                <X size={12} /> Reject
              </button>
            </>
          )}

          {order.status === "published" && linkedJurisdictionId && (
            <Link
              to={`/la/dashboard/jurisdictions/${linkedJurisdictionId}`}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-white bg-app-dark hover:bg-app-accent transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
            >
              <MapPin size={12} /> View Live Jurisdiction
            </Link>
          )}
        </div>
      </div>

      {/* ── 2. HERO BANNER ── */}
      <div className="w-full bg-app-dark text-white p-5 rounded-none shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <FileStack size={18} className="text-app-accent" />
            <span className="font-mono text-[13px] font-black text-app-light tracking-wide">
              {order.order_number}
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-3 py-1 text-[11px] font-bold rounded-none uppercase tracking-wider ${statusStyle.bg} ${statusStyle.text}`}
          >
            <StatusIcon size={12} />
            {statusStyle.label}
          </span>
        </div>

        <div>
          <h1 className="text-[24px] sm:text-[28px] font-black text-white leading-tight tracking-tight">
            {order.title}
          </h1>
          <p className="text-[12px] font-medium text-app-light max-w-3xl leading-relaxed mt-1">
            {order.reason || "Formal administrative change order registered in the National Jurisdiction & Spatial Reference Registry."}
          </p>
        </div>
      </div>

      {/* ── 3. MAIN DETAILS & METADATA SECTION ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* LEFT COLUMN (2 Cols): Metadata & Action Details */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Order Specification Sheet */}
          <div className="bg-white border border-slate-200 shadow-xs rounded-none overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
              <div className="w-1 h-4 bg-app-dark" />
              <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
                Order Specifications
              </h3>
            </div>

            <div className="px-6 py-2">
              <DetailRow label="Change Type" value={
                <span className="inline-flex px-2 py-0.5 text-[10.5px] font-bold bg-slate-100 text-app-dark border border-slate-300 rounded-none uppercase tracking-wider">
                  {CHANGE_TYPE_LABELS[order.change_type] || order.change_type}
                </span>
              } />
              <DetailRow label="Status" value={
                <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${statusStyle.text}`}>
                  <StatusIcon size={12} /> {statusStyle.label}
                </span>
              } />
              <DetailRow label="Proposed Effective Date" value={
                <span className="font-medium text-app-dark">{order.proposed_effective_date}</span>
              } />
              {order.effective_date && (
                <DetailRow label="Actual Effective Date" value={
                  <span className="font-bold text-emerald-800">{order.effective_date}</span>
                } />
              )}
              {order.published_at && (
                <DetailRow label="Published Timestamp" value={
                  <span className="font-mono text-[11px] text-app-muted">{order.published_at}</span>
                } />
              )}
              {order.legal_reference_number && (
                <DetailRow label="Legal Reference No." value={
                  <span className="font-mono font-bold text-app-dark">{order.legal_reference_number}</span>
                } />
              )}
              {order.legal_document_url && (
                <DetailRow label="Legal Document Link" value={
                  <a
                    href={order.legal_document_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-app-accent hover:underline font-bold text-[11.5px]"
                  >
                    <ExternalLink size={12} /> View Published Document
                  </a>
                } />
              )}
              <DetailRow label="Created By" value={
                <span className="text-app-dark font-medium">{order.creator?.name || "System Admin"}</span>
              } />
              {order.approver && (
                <DetailRow label="Approved By" value={
                  <span className="text-app-dark font-medium">{order.approver.name}</span>
                } />
              )}
              {order.rejection_reason && (
                <DetailRow label="Rejection Note" value={
                  <span className="text-rose-700 font-bold">{order.rejection_reason}</span>
                } />
              )}
            </div>
          </div>

          {/* Linked Hierarchy Versions Generated */}
          {order.hierarchy_versions && order.hierarchy_versions.length > 0 && (
            <div className="bg-white border border-slate-200 shadow-xs rounded-none overflow-hidden">
              <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-1 h-4 bg-app-accent" />
                  <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
                    Generated Temporal Hierarchy Versions ({order.hierarchy_versions.length})
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {order.hierarchy_versions.map((ver) => (
                  <div key={ver.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-2 text-[11.5px]">
                      <div className="flex items-center gap-2">
                        <History size={13} className="text-app-accent" />
                        <span className="font-bold text-app-dark">{ver.name_snapshot}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 bg-slate-100 border border-slate-300 rounded-none uppercase">
                          {ver.type_snapshot}
                        </span>
                      </div>
                      <div className="font-mono text-[10.5px] text-app-muted">
                        Effective: <strong>{ver.effective_from}</strong> → {ver.effective_to || "Present"}
                      </div>
                    </div>
                    {ver.full_path_snapshot && (
                      <p className="text-[11px] text-app-muted font-medium">
                        Path: {ver.full_path_snapshot}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Linked Lineage Transitions */}
          {order.lineage_records && order.lineage_records.length > 0 && (
            <div className="bg-white border border-slate-200 shadow-xs rounded-none overflow-hidden">
              <div className="px-6 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
                <div className="w-1 h-4 bg-app-dark" />
                <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
                  Lineage Transitions ({order.lineage_records.length})
                </h3>
              </div>

              <div className="divide-y divide-slate-100">
                {order.lineage_records.map((lin) => (
                  <div key={lin.id} className="p-4 flex items-center justify-between flex-wrap gap-3 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-app-dark">{lin.predecessor?.name || `#${lin.predecessor_id}`}</span>
                      <ArrowRight size={14} className="text-app-accent" />
                      <span className="font-bold text-app-dark">{lin.successor?.name || `#${lin.successor_id}`}</span>
                    </div>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 bg-slate-100 border border-slate-300 rounded-none uppercase">
                      {lin.transition_type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GIS Boundary Demarcation Map Preview */}
          {mapGeojson && (
            <div className="bg-white border border-slate-200 shadow-xs rounded-none overflow-hidden">
              <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-1 h-4 bg-app-accent" />
                  <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
                    GIS Spatial Boundary Demarcation
                  </h3>
                </div>
                <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 bg-slate-100 border border-slate-300 text-slate-700 uppercase">
                  WGS84 High-Precision
                </span>
              </div>
              <div className="h-72 w-full bg-slate-900 relative">
                <SpatialMapEngine
                  valueGeoJson={mapGeojson}
                  mode="view"
                  autoFit={true}
                  height="288px"
                />
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN (1 Col): Modification Summary & Payload Info */}
        <div className="lg:col-span-1 space-y-4">
          
          <div className="bg-white border border-slate-200 shadow-xs rounded-none overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
              <div className="w-1 h-4 bg-app-accent" />
              <h3 className="text-[11.5px] font-black uppercase tracking-wider text-app-dark">
                Payload Snapshot
              </h3>
            </div>

            <div className="p-4 space-y-3 text-[11.5px]">
              {meta.new_name && (
                <div>
                  <p className="text-[10px] font-bold text-app-muted uppercase tracking-wider">New Name</p>
                  <p className="font-bold text-app-dark">{meta.new_name}</p>
                </div>
              )}
              {meta.new_code && (
                <div>
                  <p className="text-[10px] font-bold text-app-muted uppercase tracking-wider">New Code</p>
                  <p className="font-mono font-bold text-app-dark">{meta.new_code}</p>
                </div>
              )}
              {meta.new_parent_id && (
                <div>
                  <p className="text-[10px] font-bold text-app-muted uppercase tracking-wider">Target Parent Node ID</p>
                  <p className="font-mono font-bold text-app-dark">#{meta.new_parent_id}</p>
                </div>
              )}
              {meta.new_jurisdiction_type_id && (
                <div>
                  <p className="text-[10px] font-bold text-app-muted uppercase tracking-wider">Target Type ID</p>
                  <p className="font-mono font-bold text-app-dark">#{meta.new_jurisdiction_type_id}</p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 text-[11px] text-app-muted">
                Created on {new Date(order.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ── REJECTION MODAL ── */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 w-full max-w-md rounded-none shadow-lg p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-[13px] font-black text-rose-800 uppercase tracking-wider">
                Reject Change Order
              </h3>
              <button onClick={() => setRejectModalOpen(false)} className="text-app-muted hover:text-app-dark">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleReject} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-app-dark uppercase tracking-wider mb-1">
                  Rejection Reason / Feedback <span className="text-app-accent">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why this change order cannot be approved or published..."
                  className="w-full px-3 py-2 text-[12px] bg-slate-50 border border-slate-300 rounded-none focus:outline-none focus:border-rose-600 font-sans"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="px-3.5 py-1.5 text-[11px] font-bold text-app-dark bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-none uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectMut.isPending}
                  className="px-4 py-1.5 text-[11px] font-bold text-white bg-rose-700 hover:bg-rose-800 transition-colors rounded-none uppercase tracking-wider shadow-xs disabled:opacity-50"
                >
                  {rejectMut.isPending ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
