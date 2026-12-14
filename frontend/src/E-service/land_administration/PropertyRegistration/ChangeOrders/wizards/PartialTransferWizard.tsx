import * as React from "react";
import { ArrowLeftRight, Calendar, FileText, Link as LinkIcon, ShieldCheck, Upload } from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { JurisdictionChangeOrder } from "@/api/changeOrders";
import { useCreateChangeOrder, usePreviewChangeOrderImpact } from "@/hooks/useChangeOrders";
import { SpatialMapEngine } from "@/components/gis";
import ImpactPreviewCard from "./ImpactPreviewCard";

interface PartialTransferWizardProps {
  jurisdictions: Jurisdiction[];
  selectedJurisdiction?: Jurisdiction | null;
  onSelectJurisdiction: (id: number) => void;
  onSuccess: (order: JurisdictionChangeOrder) => void;
  onCancel: () => void;
}

export default function PartialTransferWizard({
  jurisdictions,
  selectedJurisdiction,
  onSelectJurisdiction,
  onSuccess,
  onCancel,
}: PartialTransferWizardProps) {
  const [destJurisdictionId, setDestJurisdictionId] = React.useState<number | undefined>();
  const [geojsonStr, setGeojsonStr] = React.useState<string>("");
  const [parsedGeojson, setParsedGeojson] = React.useState<GeoJSON.GeoJsonObject | null>(null);
  const [areaPercentage, setAreaPercentage] = React.useState<number | undefined>();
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

  const selectedDest = React.useMemo(
    () => (destJurisdictionId ? jurisdictions.find((j) => j.id === destJurisdictionId) : null),
    [destJurisdictionId, jurisdictions]
  );

  // Auto-generate title
  React.useEffect(() => {
    if (selectedJurisdiction && selectedDest) {
      setTitle(`Transfer Territory from ${selectedJurisdiction.name} to ${selectedDest.name}`);
    }
  }, [selectedJurisdiction, selectedDest]);

  // Handle GeoJSON text input
  const handleGeojsonChange = (val: string) => {
    setGeojsonStr(val);
    if (!val.trim()) {
      setParsedGeojson(null);
      return;
    }
    try {
      const parsed = JSON.parse(val);
      setParsedGeojson(parsed);
    } catch {
      // ignore parse error while typing
    }
  };

  // Trigger impact preview
  React.useEffect(() => {
    if (!selectedJurisdiction?.id || !destJurisdictionId) return;
    const timer = setTimeout(() => {
      impactMutation.mutate({
        change_type: "partial_transfer",
        jurisdiction_id: selectedJurisdiction.id,
        destination_jurisdiction_id: destJurisdictionId,
        metadata: {
          destination_jurisdiction_id: destJurisdictionId,
          transfer_geojson: parsedGeojson,
          transferred_percentage: areaPercentage,
        },
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedJurisdiction?.id, destJurisdictionId, parsedGeojson, areaPercentage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJurisdiction) {
      toast.error("Please select the source jurisdiction ceding territory.");
      return;
    }
    if (!destJurisdictionId) {
      toast.error("Please select the destination jurisdiction annexing territory.");
      return;
    }
    if (selectedJurisdiction.id === destJurisdictionId) {
      toast.error("Source and destination jurisdictions cannot be the same.");
      return;
    }

    try {
      const order = await createMutation.mutateAsync({
        change_type: "partial_transfer",
        title:
          title.trim() ||
          `Transfer Territory from ${selectedJurisdiction.name} to ${selectedDest?.name}`,
        jurisdiction_id: selectedJurisdiction.id,
        metadata: {
          destination_jurisdiction_id: destJurisdictionId,
          transfer_geojson: parsedGeojson,
          transferred_percentage: areaPercentage,
        },
        proposed_effective_date: proposedDate,
        legal_reference_number: legalRef.trim() || undefined,
        legal_document_url: legalUrl.trim() || undefined,
        reason: reason.trim() || undefined,
        auto_execute: autoExecute,
      });

      toast.success(
        autoExecute
          ? `Change Order ${order.order_number} territorial transfer applied live!`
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
      {/* 1. Source and Destination Jurisdictions */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <ArrowLeftRight className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            1. Source & Destination Territorial Boundary Realignment
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Source Jurisdiction (Ceding Territory) *
            </label>
            <select
              value={selectedJurisdiction?.id || ""}
              onChange={(e) => onSelectJurisdiction(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
              required
            >
              <option value="">-- Choose Source Unit --</option>
              {jurisdictions.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} ({j.type}) — {j.full_path_code || j.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Destination Jurisdiction (Annexing Territory) *
            </label>
            <select
              value={destJurisdictionId || ""}
              onChange={(e) => setDestJurisdictionId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
              required
            >
              <option value="">-- Choose Destination Unit --</option>
              {jurisdictions
                .filter((j) => j.id !== selectedJurisdiction?.id)
                .map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name} ({j.type}) — {j.full_path_code || j.code}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. Spatial Map & Transfer Polygon Ingestion */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <FileText className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            2. Transferred Territorial Polygon (Optional GeoJSON Demarcation)
          </h3>
        </div>

        {/* GIS Map Preview */}
        <div className="h-64 w-full border border-slate-200 bg-slate-900 rounded-none overflow-hidden relative">
          <SpatialMapEngine
            valueGeoJson={parsedGeojson || undefined}
            mode="view"
            autoFit={true}
            height="256px"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Transferred Polygon GeoJSON (Optional)
            </label>
            <textarea
              rows={3}
              value={geojsonStr}
              onChange={(e) => handleGeojsonChange(e.target.value)}
              placeholder='{"type": "Polygon", "coordinates": [...]}'
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-none bg-slate-50 text-app-dark focus:outline-none focus:border-app-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Approximate Area % Transferred
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={areaPercentage || ""}
              onChange={(e) => setAreaPercentage(e.target.value ? Number(e.target.value) : undefined)}
              placeholder="e.g. 12.5"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-none bg-white text-app-dark focus:outline-none focus:border-app-dark"
            />
          </div>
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
              placeholder="e.g. Inter-District Transfer Decree 2026/03"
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
                placeholder="https://gazette.gov.et/decrees/2026-03.pdf"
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
            placeholder="Partial boundary shift to align with natural river boundary and municipal road corridor..."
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
