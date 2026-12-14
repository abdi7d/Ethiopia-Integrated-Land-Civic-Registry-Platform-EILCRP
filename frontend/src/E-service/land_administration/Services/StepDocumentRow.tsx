/**
 * StepDocumentRow — a single document requirement row inside a step card.
 *
 * Shows:
 *   - Document name, code, issuing authority
 *   - Whether it's required or optional for THIS step
 *   - Effective file size and type constraints (step override or document default)
 *   - Gear icon → opens inline panel to edit the pivot settings
 *   - X icon → removes the document requirement from this step
 */

import { useState } from "react";
import { toast } from "react-hot-toast";
import {
  X,
  Settings2,
  Upload,
  Ban,
  RefreshCcw,
  Save,
  FileStack,
  Building2,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useUpdateStepDocument } from "@/hooks/useStepDocuments";
import { ALLOWED_FILE_TYPE_OPTIONS } from "@/api/documents";
import type { StepDocument } from "@/api/stepDocuments";

interface StepDocumentRowProps {
  doc: StepDocument;
  serviceId: number;
  stepId: number;
  onDetach: () => void;
  isDetaching: boolean;
}

/** Safely parse a value that may be a JSON string or already an array */
function parseArrayField(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return []; }
  }
  return [];
}

export default function StepDocumentRow({
  doc,
  serviceId,
  stepId,
  onDetach,
  isDetaching,
}: StepDocumentRowProps) {
  const [showSettings, setShowSettings] = useState(false);

  const [isRequired, setIsRequired] = useState(doc.pivot.is_required);
  const [maxSize, setMaxSize]       = useState(
    doc.pivot.max_file_size_kb != null ? String(doc.pivot.max_file_size_kb) : ""
  );
  const [fileTypes, setFileTypes]   = useState<string[]>(
    parseArrayField(doc.pivot.allowed_file_types)
  );

  const updateMutation = useUpdateStepDocument();

  const toggleType = (val: string) => {
    setFileTypes((prev) =>
      prev.includes(val) ? prev.filter((t) => t !== val) : [...prev, val]
    );
  };

  const handleSaveSettings = () => {
    updateMutation.mutate(
      {
        serviceId,
        stepId,
        documentId: doc.id,
        payload: {
          is_required: isRequired,
          max_file_size_kb: maxSize ? Number(maxSize) : null,
          allowed_file_types: fileTypes.length ? fileTypes : null,
        },
      },
      {
        onSuccess: () => {
          toast.success("Requirements updated");
          setShowSettings(false);
        },
        onError: (e: any) => toast.error(e.response?.data?.message || "Failed to save"),
      }
    );
  };

  // Effective values shown in the row summary
  const effectiveSize  = doc.pivot.max_file_size_kb ?? doc.max_file_size_kb;
  const pivotTypes     = parseArrayField(doc.pivot.allowed_file_types);
  const docTypes       = parseArrayField(doc.allowed_file_types);
  const effectiveTypes = pivotTypes.length ? pivotTypes : docTypes;

  const formatSize = (kb: number) =>
    kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;

  return (
    <div className="border border-[#e2e8f0] bg-white overflow-hidden">
      {/* ── Main row ── */}
      <div className="flex items-stretch gap-0">
        {/* Required/optional left accent bar */}
        <div
          className="w-1 shrink-0"
          style={{ background: isRequired ? "#1a56db" : "#d1d5db" }}
        />

        <div className="flex items-center gap-3 px-3 py-2.5 flex-1 min-w-0">
          {/* Icon */}
          <div className="w-7 h-7 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
            <FileStack size={12} className="text-[#1a56db]" />
          </div>

          {/* Doc info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[12.5px] font-semibold text-[#0d2137] truncate">{doc.name}</p>
              {/* Required/optional badge */}
              <span
                className="px-1.5 py-0.5 text-[9px] font-bold border shrink-0"
                style={isRequired
                  ? { background: "#eff6ff", color: "#1e40af", borderColor: "#93c5fd" }
                  : { background: "#f9fafb", color: "#6b7280", borderColor: "#d1d5db" }
                }
              >
                {isRequired ? "REQUIRED" : "OPTIONAL"}
              </span>
            </div>

            {/* Meta row */}
            <div className="flex items-center gap-2.5 mt-0.5 flex-wrap">
              <span className="text-[10px] text-slate-400 font-mono">{doc.code}</span>

              {doc.issuing_authority && (
                <span className="flex items-center gap-0.5 text-[10px] text-slate-400">
                  <Building2 size={9} /> {doc.issuing_authority}
                </span>
              )}

              {doc.is_uploadable ? (
                <span className="flex items-center gap-0.5 text-[9px] text-blue-600 font-medium">
                  <Upload size={8} /> Digital upload
                </span>
              ) : (
                <span className="flex items-center gap-0.5 text-[9px] text-slate-400">
                  <Ban size={8} /> Physical only
                </span>
              )}

              {effectiveSize && (
                <span className="text-[9px] text-slate-400">
                  Max {formatSize(effectiveSize)}
                  {doc.pivot.max_file_size_kb != null && (
                    <span className="text-[#1a56db] ml-0.5">(overridden)</span>
                  )}
                </span>
              )}

              {effectiveTypes.length > 0 && (
                <span className="text-[9px] text-slate-400">
                  {effectiveTypes.join(", ").toUpperCase()}
                  {pivotTypes.length > 0 && (
                    <span className="text-[#1a56db] ml-0.5">(overridden)</span>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={() => setShowSettings((v) => !v)}
              className={`p-1.5 transition-colors ${
                showSettings
                  ? "text-[#1a56db] bg-[#eef3fb]"
                  : "text-slate-400 hover:text-[#1a56db] hover:bg-[#eef3fb]"
              }`}
              title="Edit requirements for this step"
            >
              <Settings2 size={13} />
            </button>
            <button
              onClick={onDetach}
              disabled={isDetaching}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
              title="Remove from step"
            >
              {isDetaching
                ? <RefreshCcw size={13} className="animate-spin" />
                : <X size={13} />
              }
            </button>
          </div>
        </div>
      </div>

      {/* ── Settings panel ── */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden border-t border-[#e2e8f0] bg-[#f8fafc]"
          >
            <div className="px-4 py-3 space-y-3">
              <p className="text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider">
                Step-Level Requirements Override
              </p>
              <p className="text-[10px] text-slate-400 -mt-1">
                These settings apply only to this step. Leave blank to use the document's defaults.
              </p>

              {/* Required / Optional toggle */}
              <div className="flex items-center justify-between p-3 bg-white border border-[#e2e8f0]">
                <div>
                  <p className="text-[12px] font-semibold text-[#0d2137]">
                    {isRequired ? "Required for this step" : "Optional for this step"}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {isRequired
                      ? "Citizen must provide this document to proceed."
                      : "Citizen may skip this document at this step."}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button type="button" onClick={() => setIsRequired(true)}
                    className={`px-2.5 py-1 text-[10px] font-bold border transition-colors ${isRequired ? "bg-[#1a56db] text-white border-[#1648c0]" : "bg-white text-slate-500 border-[#dde3ea] hover:border-[#1a56db]"}`}>
                    Required
                  </button>
                  <button type="button" onClick={() => setIsRequired(false)}
                    className={`px-2.5 py-1 text-[10px] font-bold border transition-colors ${!isRequired ? "bg-slate-600 text-white border-slate-700" : "bg-white text-slate-500 border-[#dde3ea] hover:border-slate-400"}`}>
                    Optional
                  </button>
                </div>
              </div>

              {/* Max file size override */}
              <div>
                <label className="block text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-1.5">
                  Max File Size Override (KB)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number" min={1}
                    value={maxSize}
                    onChange={(e) => setMaxSize(e.target.value)}
                    placeholder={doc.max_file_size_kb
                      ? `Document default: ${doc.max_file_size_kb} KB`
                      : "Leave blank for no limit"}
                    className="flex-1 px-2.5 py-2 text-[12px] bg-white border border-[#dde3ea] outline-none focus:border-[#1a56db] transition-all"
                  />
                  {maxSize && (
                    <button type="button" onClick={() => setMaxSize("")}
                      className="text-slate-400 hover:text-slate-600 transition-colors text-[10px] font-medium">
                      Clear
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Document default: {doc.max_file_size_kb ? formatSize(doc.max_file_size_kb) : "none set"}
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
                  Document defaults: {docTypes.length
                    ? docTypes.join(", ").toUpperCase()
                    : "any type"}
                  {fileTypes.length > 0 && " · Select none to revert to defaults"}
                </p>
              </div>

              {/* Save / Cancel */}
              <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#e2e8f0]">
                <button type="button" onClick={() => setShowSettings(false)}
                  className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 bg-white border border-[#dde3ea] hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button type="button" onClick={handleSaveSettings} disabled={updateMutation.isPending}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50">
                  {updateMutation.isPending
                    ? <><RefreshCcw size={11} className="animate-spin" /> Saving...</>
                    : <><Save size={11} /> Save Requirements</>}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
