import * as React from "react";
import { Scissors, Calendar, FileText, Link as LinkIcon, ShieldCheck, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { JurisdictionChangeOrder } from "@/api/changeOrders";
import { useCreateChangeOrder, usePreviewChangeOrderImpact } from "@/hooks/useChangeOrders";
import ImpactPreviewCard from "./ImpactPreviewCard";

interface SplitOperationWizardProps {
  jurisdictions: Jurisdiction[];
  selectedJurisdiction?: Jurisdiction | null;
  onSelectJurisdiction: (id: number) => void;
  onSuccess: (order: JurisdictionChangeOrder) => void;
  onCancel: () => void;
}

export default function SplitOperationWizard({
  jurisdictions,
  selectedJurisdiction,
  onSelectJurisdiction,
  onSuccess,
  onCancel,
}: SplitOperationWizardProps) {
  const [successorIds, setSuccessorIds] = React.useState<number[]>([]);
  const [customSuccessorNames, setCustomSuccessorNames] = React.useState<string[]>([
    "Northern Sector Unit",
    "Southern Sector Unit",
  ]);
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
      setTitle(`Territorial Partition of ${selectedJurisdiction.name}`);
    }
  }, [selectedJurisdiction]);

  // Trigger impact preview
  React.useEffect(() => {
    if (!selectedJurisdiction?.id) return;
    const timer = setTimeout(() => {
      impactMutation.mutate({
        change_type: "split",
        jurisdiction_id: selectedJurisdiction.id,
        successor_ids: successorIds.length > 0 ? successorIds : undefined,
        metadata: {
          successor_names: customSuccessorNames.filter(Boolean),
        },
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedJurisdiction?.id, successorIds, customSuccessorNames]);

  const addCustomName = () => {
    setCustomSuccessorNames((prev) => [...prev, `Sector Unit #${prev.length + 1}`]);
  };

  const removeCustomName = (idx: number) => {
    setCustomSuccessorNames((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateCustomName = (idx: number, val: string) => {
    setCustomSuccessorNames((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJurisdiction) {
      toast.error("Please select a target jurisdiction to split.");
      return;
    }
    const cleanNames = customSuccessorNames.filter((n) => n.trim().length > 0);
    if (successorIds.length === 0 && cleanNames.length < 2) {
      toast.error("Please specify at least 2 successor partitions or select 2 successor units.");
      return;
    }

    try {
      const order = await createMutation.mutateAsync({
        change_type: "split",
        title: title.trim() || `Administrative Split of ${selectedJurisdiction.name}`,
        jurisdiction_id: selectedJurisdiction.id,
        metadata: {
          successor_ids: successorIds.length > 0 ? successorIds : undefined,
          successor_names: cleanNames,
        },
        proposed_effective_date: proposedDate,
        legal_reference_number: legalRef.trim() || undefined,
        legal_document_url: legalUrl.trim() || undefined,
        reason: reason.trim() || undefined,
        auto_execute: autoExecute,
      });

      toast.success(
        autoExecute
          ? `Change Order ${order.order_number} territorial split applied live!`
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
      {/* 1. Target Jurisdiction to Split */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <Scissors className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            1. Predecessor Jurisdiction to Partition (Will be Superseded)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Jurisdiction to Split *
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
              <div className="font-semibold text-slate-600 uppercase">Predecessor Reference</div>
              <div className="text-app-dark font-medium">{selectedJurisdiction.full_path}</div>
              <div className="text-slate-500 font-mono text-[11px]">
                Level {selectedJurisdiction.level} — Code: {selectedJurisdiction.code}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Successor Partitions Configuration */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center space-x-2 text-app-dark">
            <FileText className="w-4 h-4 text-app-accent" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              2. Successor Partition Designations (2 or more required)
            </h3>
          </div>
          <button
            type="button"
            onClick={addCustomName}
            className="inline-flex items-center px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 text-app-dark rounded-none"
          >
            <Plus className="w-3.5 h-3.5 mr-1 text-app-accent" />
            Add Partition
          </button>
        </div>

        <div className="space-y-2">
          {customSuccessorNames.map((name, idx) => (
            <div key={idx} className="flex items-center space-x-2">
              <span className="w-7 h-7 bg-slate-200 text-app-dark font-bold font-mono text-xs flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => updateCustomName(idx, e.target.value)}
                placeholder={`Successor Unit #${idx + 1} Name`}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
                required
              />
              {customSuccessorNames.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeCustomName(idx)}
                  className="p-2 text-slate-400 hover:text-red-600 bg-slate-100 rounded-none"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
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
              placeholder="e.g. Municipal Partition Order 2026/08"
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
                placeholder="https://gazette.gov.et/decrees/2026-08.pdf"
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
            placeholder="Administrative partitioning due to demographic density and service accessibility..."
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
