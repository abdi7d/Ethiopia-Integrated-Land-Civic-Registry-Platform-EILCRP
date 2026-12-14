import * as React from "react";
import { Tag, Calendar, FileText, Link as LinkIcon, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { JurisdictionChangeOrder } from "@/api/changeOrders";
import { useCreateChangeOrder, usePreviewChangeOrderImpact } from "@/hooks/useChangeOrders";
import ImpactPreviewCard from "./ImpactPreviewCard";

interface RenameOperationWizardProps {
  jurisdictions: Jurisdiction[];
  selectedJurisdiction?: Jurisdiction | null;
  onSelectJurisdiction: (id: number) => void;
  onSuccess: (order: JurisdictionChangeOrder) => void;
  onCancel: () => void;
}

export default function RenameOperationWizard({
  jurisdictions,
  selectedJurisdiction,
  onSelectJurisdiction,
  onSuccess,
  onCancel,
}: RenameOperationWizardProps) {
  const [newName, setNewName] = React.useState(selectedJurisdiction?.name || "");
  const [newCode, setNewCode] = React.useState(selectedJurisdiction?.code || "");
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

  // Keep state synced when selected jurisdiction changes
  React.useEffect(() => {
    if (selectedJurisdiction) {
      setNewName(selectedJurisdiction.name);
      setNewCode(selectedJurisdiction.code);
      setTitle(`Official Renaming of ${selectedJurisdiction.name}`);
    }
  }, [selectedJurisdiction]);

  // Trigger real-time impact calculation when inputs change
  React.useEffect(() => {
    if (!selectedJurisdiction?.id) return;
    const timer = setTimeout(() => {
      impactMutation.mutate({
        change_type: "rename",
        jurisdiction_id: selectedJurisdiction.id,
        new_name: newName,
        new_code: newCode,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedJurisdiction?.id, newName, newCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJurisdiction) {
      toast.error("Please select a target jurisdiction to rename.");
      return;
    }
    if (!newName.trim()) {
      toast.error("Please enter the new official name.");
      return;
    }

    try {
      const order = await createMutation.mutateAsync({
        change_type: "rename",
        title: title.trim() || `Rename ${selectedJurisdiction.name} to ${newName}`,
        jurisdiction_id: selectedJurisdiction.id,
        new_name: newName.trim(),
        new_code: newCode.trim() || undefined,
        proposed_effective_date: proposedDate,
        legal_reference_number: legalRef.trim() || undefined,
        legal_document_url: legalUrl.trim() || undefined,
        reason: reason.trim() || undefined,
        auto_execute: autoExecute,
      });

      toast.success(
        autoExecute
          ? `Change Order ${order.order_number} created and published live!`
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
      {/* 1. Target Jurisdiction Selection */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <Tag className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            1. Target Administrative Unit
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Jurisdiction to Rename *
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
              <div className="font-semibold text-slate-600 uppercase">Current Canonical Reference</div>
              <div className="text-app-dark font-medium">{selectedJurisdiction.full_path}</div>
              <div className="text-slate-500 font-mono text-[11px]">
                Code: {selectedJurisdiction.code} | Level: {selectedJurisdiction.level}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. New Nomenclature */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <FileText className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            2. New Official Nomenclature
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              New Official Name *
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Gelan Special Economic Woreda"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              New Unit Code (Optional)
            </label>
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="e.g. GL-SEW01"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark font-mono focus:outline-none focus:border-app-dark"
            />
          </div>
        </div>
      </div>

      {/* 3. Legal Proclamation & Decree */}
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
              placeholder="e.g. Proclamation No. 2026/41"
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
                placeholder="https://gazette.gov.et/decrees/2026-41.pdf"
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
            placeholder="Official administrative realignment by regional decree..."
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
