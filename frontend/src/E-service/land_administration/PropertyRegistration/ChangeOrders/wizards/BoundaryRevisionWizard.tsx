import * as React from "react";
import { Map, Calendar, FileText, Link as LinkIcon, ShieldCheck, Upload, Code } from "lucide-react";
import toast from "react-hot-toast";
import type { Jurisdiction } from "@/api/jurisdictions";
import type { JurisdictionChangeOrder } from "@/api/changeOrders";
import { useCreateChangeOrder, usePreviewChangeOrderImpact } from "@/hooks/useChangeOrders";
import { SpatialMapEngine } from "@/components/gis";
import ImpactPreviewCard from "./ImpactPreviewCard";

interface BoundaryRevisionWizardProps {
  jurisdictions: Jurisdiction[];
  selectedJurisdiction?: Jurisdiction | null;
  onSelectJurisdiction: (id: number) => void;
  onSuccess: (order: JurisdictionChangeOrder) => void;
  onCancel: () => void;
}

export default function BoundaryRevisionWizard({
  jurisdictions,
  selectedJurisdiction,
  onSelectJurisdiction,
  onSuccess,
  onCancel,
}: BoundaryRevisionWizardProps) {
  const [geojsonStr, setGeojsonStr] = React.useState<string>("");
  const [parsedGeojson, setParsedGeojson] = React.useState<GeoJSON.GeoJsonObject | null>(null);
  const [jsonError, setJsonError] = React.useState<string | null>(null);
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

  // Load existing boundary geojson if available
  React.useEffect(() => {
    if (selectedJurisdiction) {
      setTitle(`Official Boundary Demarcation for ${selectedJurisdiction.name}`);
      if (selectedJurisdiction.boundary_geojson) {
        const str = JSON.stringify(selectedJurisdiction.boundary_geojson, null, 2);
        setGeojsonStr(str);
        setParsedGeojson(selectedJurisdiction.boundary_geojson as GeoJSON.GeoJsonObject);
      }
    }
  }, [selectedJurisdiction]);

  // Handle GeoJSON text input
  const handleGeojsonChange = (val: string) => {
    setGeojsonStr(val);
    if (!val.trim()) {
      setParsedGeojson(null);
      setJsonError(null);
      return;
    }
    try {
      const parsed = JSON.parse(val);
      setParsedGeojson(parsed);
      setJsonError(null);
    } catch {
      setJsonError("Invalid GeoJSON format. Please verify JSON structure.");
    }
  };

  // Handle File Upload (.geojson or .json)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleGeojsonChange(content);
      toast.success(`Loaded ${file.name}`);
    };
    reader.readAsText(file);
  };

  // Trigger impact preview
  React.useEffect(() => {
    if (!selectedJurisdiction?.id) return;
    const timer = setTimeout(() => {
      impactMutation.mutate({
        change_type: "boundary_revision",
        jurisdiction_id: selectedJurisdiction.id,
        metadata: {
          boundary_geojson: parsedGeojson,
        },
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedJurisdiction?.id, parsedGeojson]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJurisdiction) {
      toast.error("Please select a target jurisdiction.");
      return;
    }
    if (!parsedGeojson) {
      toast.error("Please provide valid GeoJSON boundary demarcation data.");
      return;
    }

    try {
      const order = await createMutation.mutateAsync({
        change_type: "boundary_revision",
        title: title.trim() || `Demarcate Boundary for ${selectedJurisdiction.name}`,
        jurisdiction_id: selectedJurisdiction.id,
        metadata: {
          boundary_geojson: parsedGeojson,
        },
        proposed_effective_date: proposedDate,
        legal_reference_number: legalRef.trim() || undefined,
        legal_document_url: legalUrl.trim() || undefined,
        reason: reason.trim() || undefined,
        auto_execute: autoExecute,
      });

      toast.success(
        autoExecute
          ? `Change Order ${order.order_number} boundary revision applied live!`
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
      {/* 1. Target Administrative Unit */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-app-dark border-b border-slate-200 pb-3">
          <Map className="w-4 h-4 text-app-accent" />
          <h3 className="text-sm font-bold uppercase tracking-wider">
            1. Target Administrative Unit Demarcation
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Jurisdiction *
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
              <div className="font-semibold text-slate-600 uppercase">Current Unit Demarcation</div>
              <div className="text-app-dark font-medium">{selectedJurisdiction.full_path}</div>
              <div className="text-slate-500 font-mono text-[11px]">
                Revision #{selectedJurisdiction.revision || 1} | Status: {selectedJurisdiction.lifecycle_status || "active"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Spatial Map Engine & GeoJSON Ingestion */}
      <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center space-x-2 text-app-dark">
            <Code className="w-4 h-4 text-app-accent" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              2. GIS Boundary Demarcation & Spatial Map Engine
            </h3>
          </div>
          <label className="cursor-pointer inline-flex items-center px-3 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 text-app-dark rounded-none">
            <Upload className="w-3.5 h-3.5 mr-1.5 text-app-accent" />
            Upload .geojson File
            <input
              type="file"
              accept=".geojson,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* GIS Map Preview */}
        <div className="h-72 w-full border border-slate-200 bg-slate-900 rounded-none overflow-hidden relative">
          <SpatialMapEngine
            valueGeoJson={parsedGeojson || undefined}
            mode="view"
            autoFit={true}
            height="288px"
          />
        </div>

        {/* GeoJSON Raw Editor */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Boundary GeoJSON Payload (FeatureCollection / Polygon / MultiPolygon) *
          </label>
          <textarea
            rows={5}
            value={geojsonStr}
            onChange={(e) => handleGeojsonChange(e.target.value)}
            placeholder='{"type": "Polygon", "coordinates": [[[38.7, 8.9], [38.8, 8.9], ...]]}'
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-none bg-slate-50 text-app-dark focus:outline-none focus:border-app-dark"
            required
          />
          {jsonError && (
            <div className="text-xs text-red-600 font-semibold mt-1">{jsonError}</div>
          )}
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
              placeholder="e.g. Cadastral Demarcation Proclamation 2026/19"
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
                placeholder="https://gazette.gov.et/decrees/2026-19.pdf"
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
            placeholder="Official perimeter survey adjustments and high-precision GPS demarcation..."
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
