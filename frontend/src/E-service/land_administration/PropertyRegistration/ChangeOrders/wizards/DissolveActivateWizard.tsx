import * as React from "react";
import { Ban, CheckCircle2, Calendar, FileText, Link as LinkIcon, ShieldCheck, AlertOctagon } from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { JurisdictionChangeOrder } from "@/api/changeOrders";
import { useCreateChangeOrder, usePreviewChangeOrderImpact } from "@/hooks/useChangeOrders";
import ImpactPreviewCard from "./ImpactPreviewCard";

interface DissolveActivateWizardProps {
  jurisdictions: Jurisdiction[];
  selectedJurisdiction?: Jurisdiction | null;
  onSelectJurisdiction: (id: number) => void;
  onSuccess: (order: JurisdictionChangeOrder) => void;
  onCancel: () => void;
}

export default function DissolveActivateWizard({
  jurisdictions,
  selectedJurisdiction,
  onSelectJurisdiction,
  onSuccess,
  onCancel,
}: DissolveActivateWizardProps) {
  const [opType, setOpType] = React.useState<"dissolution" | "activation">("dissolution");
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

  // Auto-generate title
  React.useEffect(() => {
    if (selectedJurisdiction) {
      if (opType === "dissolution") {
        setTitle(`Administrative Dissolution of ${selectedJurisdiction.name}`);
      } else {
        setTitle(`Reactivation of ${selectedJurisdiction.name}`);
      }
    }
  }, [selectedJurisdiction, opType]);

  // Trigger impact preview
  React.useEffect(() => {
    if (!selectedJurisdiction?.id) return;
    const timer = setTimeout(() => {
      impactMutation.mutate({
        change_type: opType,
        jurisdiction_id: selectedJurisdiction.id,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedJurisdiction?.id, opType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJurisdiction) {
      toast.error("Please select a target jurisdiction.");
      return;
    }

    try {
      const order = await createMutation.mutateAsync({
        change_type: opType,
        title:
          title.trim() ||
          `${opType === "dissolution" ? "Dissolve" : "Activate"} ${selectedJurisdiction.name}`,
        jurisdiction_id: selectedJurisdiction.id,
        proposed_effective_date: proposedDate,
        legal_reference_number: legalRef.trim() || undefined,
        legal_document_url: legalUrl.trim() || undefined,
        reason: reason.trim() || undefined,
        auto_execute: autoExecute,
      });

      toast.success(
        autoExecute
          ? `Change Order ${order.order_number} ${opType} applied live!`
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
      {/* 1. Operation Mode & Target Administrative Unit */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <AlertOctagon className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            1. Operation Mode & Target Administrative Unit
          </h3>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => setOpType("dissolution")}
            className={`p-3 text-xs font-bold uppercase tracking-wider rounded-none flex items-center justify-center space-x-2 border transition-all ${
              opType === "dissolution"
                ? "bg-red-50 text-red-900 border-red-400"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Ban className="w-4 h-4 text-red-600" />
            <span>Dissolution (Retire)</span>
          </button>

          <button
            type="button"
            onClick={() => setOpType("activation")}
            className={`p-3 text-xs font-bold uppercase tracking-wider rounded-none flex items-center justify-center space-x-2 border transition-all ${
              opType === "activation"
                ? "bg-emerald-50 text-emerald-900 border-emerald-400"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Reactivate Unit</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Jurisdiction to {opType === "dissolution" ? "Dissolve" : "Activate"} *
            </label>
            <select
              value={selectedJurisdiction?.id || ""}
              onChange={(e) => onSelectJurisdiction(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
              required
            >
              <option value="">-- Choose Unit --</option>
              {jurisdictions.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} ({j.type}) — {j.full_path_code || j.code}
                </option>
              ))}
            </select>
          </div>

          {selectedJurisdiction && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-none text-xs space-y-1">
              <div className="font-semibold text-slate-600 uppercase">Unit Status</div>
              <div className="text-app-dark font-medium">{selectedJurisdiction.full_path}</div>
              <div className="text-slate-500 font-mono text-[11px]">
                Status: {selectedJurisdiction.lifecycle_status || (selectedJurisdiction.is_active ? "active" : "inactive")} | Level: {selectedJurisdiction.level}
              </div>
            </div>
          )}
        </div>

        {opType === "dissolution" && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-none text-xs text-red-900 flex items-start space-x-2">
            <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Important Notice:</span> Dissolving this administrative unit will mark its status as <code className="bg-red-100 px-1 font-bold">retired</code> and close out its current active hierarchy versions. Historical records remain fully queryable via temporal as-of queries.
            </div>
          </div>
        )}
      </div>

      {/* 2. Legal Authority & Proclamation Decree */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <Calendar className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            2. Legal Authority & Proclamation Decree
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
              placeholder="e.g. Dissolution Order 2026/01"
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
                placeholder="https://gazette.gov.et/decrees/2026-01.pdf"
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
            placeholder="Official decommissioning decreed by Ministry of Urban Development..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
          />
        </div>
      </div>

      {/* 3. Real-time Impact Preview */}
      <ImpactPreviewCard
        impact={impactMutation.data || null}
        isLoading={impactMutation.isPending}
      />

      {/* 4. Execution Controls & Submit */}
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
            className={`px-6 py-2 text-xs font-bold uppercase tracking-wider text-white rounded-none transition-colors flex items-center space-x-2 ${
              opType === "dissolution"
                ? "bg-red-700 hover:bg-red-800"
                : "bg-app-accent hover:bg-app-accent-dark"
            }`}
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
