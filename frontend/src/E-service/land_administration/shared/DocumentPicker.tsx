/**
 * DocumentPicker
 *
 * Document-specific wrapper around the generic SearchOrCreate<T> component.
 * Adds the pivot settings panel for step-level document requirements.
 *
 * Flow:
 *   1. Admin types → searches document library (debounced, hits backend)
 *   2. Selects a document from dropdown
 *   3. Pivot settings panel appears (required/optional, size override, file types)
 *   4. Admin confirms → onConfirm(doc, pivotSettings) is called
 *   5. No match → "Create new document" inline form
 */

import { useState, useRef, useEffect } from "react";
import { FileStack, Plus, RefreshCcw, X, Check, ChevronRight, Building2 } from "lucide-react";
import { useCreateDocument } from "@/hooks/useDocuments";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import type { Document, CreateDocumentPayload } from "@/api/documents";
import { ALLOWED_FILE_TYPE_OPTIONS, documentApi } from "@/api/documents";
import { SearchOrCreate } from "./SearchOrCreate";

// ─── Exported pivot settings type ─────────────────────────────────────────────
export interface PivotSettings {
  is_required: boolean;
  max_file_size_kb: number | null;
  allowed_file_types: string[] | null;
}

// ─── Quick Create Form ────────────────────────────────────────────────────────
type QuickCreateData = {
  name: string;
  code: string;
  issuing_authority: string;
  max_file_size_kb: string;
  allowed_file_types: string[];
};

function DocumentQuickCreateForm({
  initialName,
  onCreated,
  onCancel,
}: {
  initialName: string;
  onCreated: (doc: Document) => void;
  onCancel: () => void;
}) {
  const createMutation = useCreateDocument();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<QuickCreateData>({
    defaultValues: {
      name: initialName,
      code: initialName.toUpperCase().replace(/[^A-Z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, ""),
      issuing_authority: "",
      max_file_size_kb: "2048",
      allowed_file_types: ["pdf", "jpg", "jpeg", "png"],
    },
  });

  const selectedTypes = watch("allowed_file_types");
  const toggleType = (val: string) => {
    const cur = selectedTypes ?? [];
    setValue("allowed_file_types", cur.includes(val) ? cur.filter((t) => t !== val) : [...cur, val]);
  };

  const onSubmit = (data: QuickCreateData) => {
    const payload: CreateDocumentPayload = {
      name: data.name,
      code: data.code.toUpperCase(),
      issuing_authority: data.issuing_authority || undefined,
      is_uploadable: true,
      max_file_size_kb: data.max_file_size_kb ? Number(data.max_file_size_kb) : undefined,
      allowed_file_types: data.allowed_file_types,
      is_active: true,
    };
    createMutation.mutate(payload, {
      onSuccess: (doc) => { toast.success(`"${doc.name}" created`); onCreated(doc); },
      onError: (e: any) => toast.error(e.response?.data?.message || "Failed to create document"),
    });
  };

  return (
    <div className="border border-[#c5d6f0] bg-[#f0f6ff]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#c5d6f0] bg-[#dbeafe]">
        <div className="flex items-center gap-2">
          <Plus size={12} className="text-[#1a56db]" />
          <span className="text-[11.5px] font-bold text-[#1a56db]">Create New Document</span>
        </div>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600 transition-colors">
          <X size={13} />
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              {...register("name", { required: "Required" })}
              className={`w-full px-2.5 py-2 text-[12px] bg-white border outline-none focus:border-[#1a56db] focus:ring-1 focus:ring-[#1a56db]/10 transition-all ${errors.name ? "border-red-400" : "border-[#dde3ea]"}`}
              placeholder="e.g. National ID Card"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1">
              Code <span className="text-red-500">*</span>
            </label>
            <input
              {...register("code", { required: "Required", pattern: { value: /^[A-Z0-9_]+$/, message: "UPPERCASE only" } })}
              className={`w-full px-2.5 py-2 text-[12px] font-mono bg-white border outline-none focus:border-[#1a56db] focus:ring-1 focus:ring-[#1a56db]/10 transition-all ${errors.code ? "border-red-400" : "border-[#dde3ea]"}`}
              placeholder="NATIONAL_ID"
            />
            {errors.code && <p className="text-red-500 text-[9px] mt-0.5">{errors.code.message}</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1">Issuing Authority</label>
            <input {...register("issuing_authority")} className="w-full px-2.5 py-2 text-[12px] bg-white border border-[#dde3ea] outline-none focus:border-[#1a56db] transition-all" placeholder="e.g. Ministry of Interior" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1">Max Size (KB)</label>
            <input type="number" min={1} {...register("max_file_size_kb")} className="w-full px-2.5 py-2 text-[12px] bg-white border border-[#dde3ea] outline-none focus:border-[#1a56db] transition-all" placeholder="2048" />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1.5">Allowed File Types</label>
          <div className="flex flex-wrap gap-1.5">
            {ALLOWED_FILE_TYPE_OPTIONS.map((opt) => {
              const active = selectedTypes?.includes(opt.value);
              return (
                <button key={opt.value} type="button" onClick={() => toggleType(opt.value)}
                  className={`px-2 py-0.5 text-[9px] font-bold border transition-colors ${active ? "bg-[#1a56db] text-white border-[#1648c0]" : "bg-white text-slate-500 border-[#dde3ea] hover:border-[#1a56db]"}`}>
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#c5d6f0]">
          <button type="button" onClick={onCancel} className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 bg-white border border-[#dde3ea] hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={createMutation.isPending}
            className="flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50">
            {createMutation.isPending ? <><RefreshCcw size={11} className="animate-spin" /> Creating...</> : <><Plus size={11} /> Create & Continue</>}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Pivot Settings Panel ─────────────────────────────────────────────────────
function PivotSettingsPanel({
  doc,
  onConfirm,
  onCancel,
  isLoading,
}: {
  doc: Document;
  onConfirm: (settings: PivotSettings) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [isRequired, setIsRequired] = useState(true);
  const [maxSize, setMaxSize]       = useState("");
  const [fileTypes, setFileTypes]   = useState<string[]>([]);

  const toggleType = (val: string) =>
    setFileTypes((prev) => prev.includes(val) ? prev.filter((t) => t !== val) : [...prev, val]);

  const formatSize = (kb: number) => kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;

  return (
    <div className="mt-2 border border-[#86efac] bg-[#f0fdf4]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#86efac] bg-[#dcfce7]">
        <div className="flex items-center gap-2 min-w-0">
          <FileStack size={12} className="text-[#14532d] shrink-0" />
          <div className="min-w-0">
            <p className="text-[11.5px] font-bold text-[#14532d] truncate">{doc.name}</p>
            <p className="text-[9px] text-[#16a34a] font-mono">{doc.code}</p>
          </div>
        </div>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600 transition-colors shrink-0 ml-2">
          <X size={13} />
        </button>
      </div>

      <div className="p-4 space-y-3">
        <p className="text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider">
          Set Requirements for This Step
        </p>

        {/* Required / Optional */}
        <div className="flex items-center justify-between p-3 bg-white border border-[#e2e8f0]">
          <div>
            <p className="text-[12.5px] font-semibold text-[#0d2137]">
              {isRequired ? "Required" : "Optional"}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {isRequired ? "Citizen must provide this to proceed." : "Citizen may skip this document."}
            </p>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button type="button" onClick={() => setIsRequired(true)}
              className={`px-3 py-1 text-[10px] font-bold border transition-colors ${isRequired ? "bg-[#1a56db] text-white border-[#1648c0]" : "bg-white text-slate-500 border-[#dde3ea] hover:border-[#1a56db]"}`}>
              Required
            </button>
            <button type="button" onClick={() => setIsRequired(false)}
              className={`px-3 py-1 text-[10px] font-bold border transition-colors ${!isRequired ? "bg-slate-600 text-white border-slate-700" : "bg-white text-slate-500 border-[#dde3ea] hover:border-slate-400"}`}>
              Optional
            </button>
          </div>
        </div>

        {/* Max size override */}
        <div>
          <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1.5">
            Max File Size Override (KB)
          </label>
          <div className="flex items-center gap-2">
            <input type="number" min={1} value={maxSize} onChange={(e) => setMaxSize(e.target.value)}
              placeholder={doc.max_file_size_kb ? `Default: ${formatSize(doc.max_file_size_kb)}` : "No limit set"}
              className="flex-1 px-2.5 py-2 text-[12px] bg-white border border-[#dde3ea] outline-none focus:border-[#1a56db] transition-all" />
            {maxSize && <button type="button" onClick={() => setMaxSize("")} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={13} /></button>}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            Leave blank to use document default{doc.max_file_size_kb ? ` (${formatSize(doc.max_file_size_kb)})` : ""}
          </p>
        </div>

        {/* File types override */}
        <div>
          <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1.5">
            Allowed File Types Override
          </label>
          <div className="flex flex-wrap gap-1.5">
            {ALLOWED_FILE_TYPE_OPTIONS.map((opt) => {
              const active = fileTypes.includes(opt.value);
              return (
                <button key={opt.value} type="button" onClick={() => toggleType(opt.value)}
                  className={`px-2.5 py-1 text-[10px] font-bold border transition-colors ${active ? "bg-[#1a56db] text-white border-[#1648c0]" : "bg-white text-slate-500 border-[#dde3ea] hover:border-[#1a56db]"}`}>
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            Leave all unselected to use document defaults
            {doc.allowed_file_types?.length ? ` (${doc.allowed_file_types.join(", ").toUpperCase()})` : ""}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#86efac]">
          <button type="button" onClick={onCancel}
            className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 bg-white border border-[#dde3ea] hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button type="button" disabled={isLoading}
            onClick={() => onConfirm({ is_required: isRequired, max_file_size_kb: maxSize ? Number(maxSize) : null, allowed_file_types: fileTypes.length ? fileTypes : null })}
            className="flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-bold text-white bg-[#14532d] border border-[#166534] hover:bg-[#166534] transition-colors disabled:opacity-50">
            {isLoading ? <><RefreshCcw size={11} className="animate-spin" /> Adding...</> : <><Check size={11} /> Add to Step</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DocumentSearchOrCreate — public API ──────────────────────────────────────
interface DocumentSearchOrCreateProps {
  excludeIds?: number[];
  onConfirm: (doc: Document, settings: PivotSettings) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function DocumentSearchOrCreate({
  excludeIds = [],
  onConfirm,
  isLoading = false,
  placeholder = "Search documents by name or code...",
}: DocumentSearchOrCreateProps) {
  const [pendingDoc, setPendingDoc] = useState<Document | null>(null);

  const handleSelect = (doc: Document) => {
    setPendingDoc(doc);
  };

  const handleConfirm = (settings: PivotSettings) => {
    if (!pendingDoc) return;
    onConfirm(pendingDoc, settings);
    setPendingDoc(null);
  };

  const handleCancel = () => {
    setPendingDoc(null);
  };

  return (
    <div>
      {/* The generic search input — hidden once a doc is selected and pivot panel is shown */}
      {!pendingDoc && (
        <SearchOrCreate<Document>
          queryKey="documents"
          fetchFn={async (q) => {
            const res = await documentApi.getAll(
              q.length >= 1
                ? { search: q, status: "active", per_page: 50 }
                : { status: "active", per_page: 50 }
            );
            return res.data;
          }}
          getKey={(d) => d.id}
          getLabel={(d) => d.name}
          onSelect={handleSelect}
          excludeKeys={excludeIds}
          placeholder={placeholder}
          createLabel="Create new document"
          renderItem={(doc, onSelect) => (
            <button
              type="button"
              onClick={() => onSelect(doc)}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#f8fafc] transition-colors text-left group border-b border-[#f8fafc] last:border-b-0"
            >
              <div className="w-7 h-7 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
                <FileStack size={12} className="text-[#1a56db]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12.5px] font-semibold text-[#0d2137] truncate">{doc.name}</p>
                <p className="text-[10px] text-slate-400 font-mono">
                  {doc.code}
                  {doc.issuing_authority && (
                    <span className="ml-2 not-italic text-slate-300 font-sans">· {doc.issuing_authority}</span>
                  )}
                </p>
              </div>
              <ChevronRight size={13} className="text-slate-300 group-hover:text-[#1a56db] transition-colors shrink-0" />
            </button>
          )}
          renderCreateForm={(initialName, onCreated, onCancel) => (
            <DocumentQuickCreateForm
              initialName={initialName}
              onCreated={onCreated}
              onCancel={onCancel}
            />
          )}
        />
      )}

      {/* Pivot settings panel — shown after doc is selected */}
      {pendingDoc && (
        <PivotSettingsPanel
          doc={pendingDoc}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}
