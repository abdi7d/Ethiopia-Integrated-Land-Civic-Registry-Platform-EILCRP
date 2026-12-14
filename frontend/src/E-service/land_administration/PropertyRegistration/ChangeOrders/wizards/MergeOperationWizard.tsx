import * as React from "react";
import { GitMerge, Calendar, FileText, Link as LinkIcon, ShieldCheck, CheckSquare, Square } from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { JurisdictionChangeOrder } from "@/api/changeOrders";
import { useCreateChangeOrder, usePreviewChangeOrderImpact } from "@/hooks/useChangeOrders";
import ImpactPreviewCard from "./ImpactPreviewCard";

interface MergeOperationWizardProps {
  jurisdictions: Jurisdiction[];
  onSuccess: (order: JurisdictionChangeOrder) => void;
  onCancel: () => void;
}

export default function MergeOperationWizard({
  jurisdictions,
  onSuccess,
  onCancel,
}: MergeOperationWizardProps) {
  const [predecessorIds, setPredecessorIds] = React.useState<number[]>([]);
  const [successorId, setSuccessorId] = React.useState<number | undefined>();
  const [title, setTitle] = React.useState("");
  const [proposedDate, setProposedDate] = React.useState(
    new Date().toISOString().split("T")[0]
  );
  const [legalRef, setLegalRef] = React.useState("");
  const [legalUrl, setLegalUrl] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [autoExecute, setAutoExecute] = React.useState(false);

  const createMutation = useCreateChangeOrder();
  const impactMutation = usePreviewChangeOrderImpact();

  const togglePredecessor = (id: number) => {
    setPredecessorIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const selectedSuccessor = React.useMemo(
    () => (successorId ? jurisdictions.find((j) => j.id === successorId) : null),
    [successorId, jurisdictions]
  );

  // Auto-generate title suggestion
  React.useEffect(() => {
    if (predecessorIds.length > 0 && successorId) {
      const predNames = predecessorIds
        .map((id) => jurisdictions.find((j) => j.id === id)?.name)
        .filter(Boolean)
        .join(" & ");
      setTitle(`Consolidate ${predNames} into ${selectedSuccessor?.name || "Successor Unit"}`);
    }
  }, [predecessorIds, successorId, jurisdictions, selectedSuccessor]);

  // Trigger impact preview
  React.useEffect(() => {
    if (predecessorIds.length === 0 || !successorId) return;
    const timer = setTimeout(() => {
      impactMutation.mutate({
        change_type: "merge",
        predecessor_ids: predecessorIds,
        successor_id: successorId,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [predecessorIds, successorId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (predecessorIds.length === 0) {
      toast.error("Please select at least one predecessor jurisdiction to merge.");
      return;
    }
    if (!successorId) {
      toast.error("Please select the destination successor jurisdiction.");
      return;
    }
    if (predecessorIds.includes(successorId)) {
      toast.error("A predecessor unit cannot simultaneously be its own successor.");
      return;
    }

    try {
      const order = await createMutation.mutateAsync({
        change_type: "merge",
        title: title.trim() || `Administrative Merge into ${selectedSuccessor?.name}`,
        predecessor_ids: predecessorIds,
        successor_id: successorId,
        proposed_effective_date: proposedDate,
        legal_reference_number: legalRef.trim() || undefined,
        legal_document_url: legalUrl.trim() || undefined,
        reason: reason.trim() || undefined,
        auto_execute: autoExecute,
      });

      toast.success(
        autoExecute
          ? `Change Order ${order.order_number} administrative merge applied live!`
          : `Draft Change Order ${order.order_number} registered successfully.`
      );
      onSuccess(order);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create change order";
      toast.error(msg);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 font-sans">
      {/* 1. Predecessors Selection */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <GitMerge className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            1. Predecessor Jurisdictions to Merge (Will be Superseded)
          </h3>
        </div>

        <div className="border border-slate-200 rounded-none max-h-56 overflow-y-auto divide-y divide-slate-100 bg-slate-50/50">
          {jurisdictions.map((j) => {
            const isSelected = predecessorIds.includes(j.id);
            return (
              <div
                key={j.id}
                onClick={() => togglePredecessor(j.id)}
                className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                  isSelected ? "bg-slate-100 font-bold border-l-4 border-app-accent" : "hover:bg-white"
                }`}
              >
                <div className="flex items-center space-x-3">
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-app-accent" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-app-dark">{j.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {j.type} — {j.full_path}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-slate-200 text-slate-700">
                  {j.code}
                </span>
              </div>
            );
          })}
        </div>
        <div className="text-xs text-app-muted">
          Selected Predecessors: <span className="font-bold text-app-dark">{predecessorIds.length}</span> units
        </div>
      </div>

      {/* 2. Successor Unit */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <FileText className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            2. Destination Successor Jurisdiction
          </h3>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Choose Successor Unit (Receives combined territorial sovereignty) *
          </label>
          <select
            value={successorId || ""}
            onChange={(e) => setSuccessorId(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
            required
          >
            <option value="">-- Select Successor Node --</option>
            {jurisdictions
              .filter((j) => !predecessorIds.includes(j.id))
              .map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} ({j.type}) — {j.full_path}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* 3. Legal Authority & Proclamation Decree */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <Calendar className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            3. Legal Authority & Proclamation Decree
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Proposed Effective Date *
            </label>
            <input
              type="date"
              value={proposedDate}
              onChange={(e) => setProposedDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Legal Decree / Gazetted Ref #
            </label>
            <input
              type="text"
              value={legalRef}
              onChange={(e) => setLegalRef(e.target.value)}
              placeholder="e.g. Consolidation Proclamation 2026/12"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Official Document URL
            </label>
            <div className="relative">
              <LinkIcon className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="url"
                value={legalUrl}
                onChange={(e) => setLegalUrl(e.target.value)}
                placeholder="https://gazette.gov.et/decrees/2026-12.pdf"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Reason & Administrative Justification
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Consolidation of administrative overhead and unification of urban planning boundaries..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
          />
        </div>
      </div>

      {/* 4. Real-time Impact Preview */}
      <ImpactPreviewCard
        impact={impactMutation.data || null}
        isLoading={impactMutation.isPending}
      />

      {/* 5. Execution Controls & Submit */}
      <div className="bg-slate-50 border border-slate-200 rounded-none p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-semibold text-app-dark">
          <input
            type="checkbox"
            checked={autoExecute}
            onChange={(e) => setAutoExecute(e.target.checked)}
            className="w-4 h-4 text-app-accent border-slate-300 rounded-none focus:ring-0"
          />
          <span className="flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-app-accent" />
            <span>Auto-Execute & Publish Live immediately (Superadmin override)</span>
          </span>
        </label>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-none transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-6 py-2 text-xs font-bold uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark rounded-none transition-colors flex items-center space-x-2"
          >
            {createMutation.isPending && (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent animate-spin" />
            )}
            <span>{autoExecute ? "Publish Live" : "Save as Draft Change Order"}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
