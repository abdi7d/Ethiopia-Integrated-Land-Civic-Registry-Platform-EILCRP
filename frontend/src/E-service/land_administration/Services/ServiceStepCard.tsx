/**
 * ServiceStepCard — sortable step card in the wizard builder.
 *
 * Uses @dnd-kit/sortable — drag the grip handle (⠿) to reorder.
 * Edit/delete buttons remain for non-drag interactions.
 */

import { useState } from "react";
import { toast } from "react-hot-toast";
import {
  GripVertical,
  Pencil,
  Trash2,
  FileStack,
  ChevronDown as Expand,
  MapPin,
  Phone,
  Mail,
  Info,
  Plus,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDeleteStep } from "@/hooks/useServiceSteps";
import { useAttachDocument, useDetachDocument } from "@/hooks/useStepDocuments";
import { DocumentSearchOrCreate } from "../shared";
import type { PivotSettings } from "../shared/DocumentPicker";
import { DeleteConfirmModal } from "../shared";
import AddStepModal from "./AddStepModal";
import StepDocumentRow from "./StepDocumentRow";
import type { ServiceStep } from "@/api/serviceSteps";
import type { Document } from "@/api/documents";

// ─── Step type color map ──────────────────────────────────────────────────────
const STEP_TYPE_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  submission:   { bg: "#eff6ff", color: "#1e40af", border: "#93c5fd" },
  payment:      { bg: "#fefce8", color: "#854d0e", border: "#fde047" },
  inspection:   { bg: "#f0fdf4", color: "#14532d", border: "#86efac" },
  review:       { bg: "#fdf4ff", color: "#6b21a8", border: "#d8b4fe" },
  approval:     { bg: "#fff7ed", color: "#9a3412", border: "#fdba74" },
  collection:   { bg: "#f0fdfa", color: "#134e4a", border: "#5eead4" },
  notification: { bg: "#f8fafc", color: "#475569", border: "#cbd5e1" },
  other:        { bg: "#f8fafc", color: "#475569", border: "#cbd5e1" },
};

interface ServiceStepCardProps {
  step: ServiceStep;
  index: number;
  totalSteps: number;
  serviceId: number;
  allSteps: ServiceStep[];
}

export default function ServiceStepCard({
  step,
  index,
  totalSteps,
  serviceId,
  allSteps,
}: ServiceStepCardProps) {
  const [expanded, setExpanded]         = useState(true);
  const [editOpen, setEditOpen]         = useState(false);
  const [deleteOpen, setDeleteOpen]     = useState(false);
  const [showDocSearch, setShowDocSearch] = useState(false);

  const deleteMutation = useDeleteStep();
  const attachMutation = useAttachDocument();
  const detachMutation = useDetachDocument();

  // ── dnd-kit sortable ─────────────────────────────────────────────────────
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const typeStyle = STEP_TYPE_COLORS[step.step_type] ?? STEP_TYPE_COLORS.other;
  const documents = step.documents ?? [];

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleDelete = () => {
    deleteMutation.mutate(
      { serviceId, stepId: step.id },
      {
        onSuccess: () => { toast.success("Step deleted"); setDeleteOpen(false); },
        onError: (e: any) => toast.error(e.response?.data?.message || "Failed to delete step"),
      }
    );
  };

  const handleDocumentConfirmed = (doc: Document, settings: PivotSettings) => {
    attachMutation.mutate(
      {
        serviceId,
        stepId: step.id,
        payload: {
          document_id: doc.id,
          is_required: settings.is_required,
          max_file_size_kb: settings.max_file_size_kb,
          allowed_file_types: settings.allowed_file_types ?? undefined,
        },
      },
      {
        onSuccess: () => { toast.success(`"${doc.name}" added to step`); setShowDocSearch(false); },
        onError: (e: any) => toast.error(e.response?.data?.message || "Failed to add document"),
      }
    );
  };

  const handleDetachDocument = (documentId: number, docName: string) => {
    detachMutation.mutate(
      { serviceId, stepId: step.id, documentId },
      {
        onSuccess: () => toast.success(`"${docName}" removed from step`),
        onError: (e: any) => toast.error(e.response?.data?.message || "Failed to remove document"),
      }
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      <div ref={setNodeRef} style={style} className="overflow-visible">
        <div
          className={`bg-white border overflow-visible transition-shadow ${
            isDragging
              ? "border-[#1a56db] shadow-lg shadow-[#1a56db]/10"
              : "border-[#e2e8f0]"
          }`}
        >
          {/* ── Step Header ── */}
          <div className="flex items-center gap-2 px-3 py-3 bg-[#f8fafc] border-b border-[#e2e8f0]">

            {/* Drag handle */}
            <button
              {...attributes}
              {...listeners}
              className="p-1 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing transition-colors shrink-0 touch-none"
              title="Drag to reorder"
              tabIndex={-1}
            >
              <GripVertical size={16} />
            </button>

            {/* Order badge */}
            <div className="w-6 h-6 bg-[#0d2137] flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-white">{index + 1}</span>
            </div>

            {/* Type badge */}
            <span
              className="px-2 py-0.5 text-[9px] font-bold border uppercase tracking-wider shrink-0"
              style={{ background: typeStyle.bg, color: typeStyle.color, borderColor: typeStyle.border }}
            >
              {step.step_type}
            </span>

            {/* Title + office */}
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-bold text-[#0d2137] truncate">{step.title}</p>
              {step.office_name && (
                <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <MapPin size={9} /> {step.office_name}
                </p>
              )}
            </div>

            {/* Doc count pill */}
            <div
              className="flex items-center gap-1 px-2 py-0.5 border shrink-0"
              style={documents.length > 0
                ? { background: "#eef3fb", borderColor: "#c5d6f0", color: "#1a56db" }
                : { background: "#f8fafc", borderColor: "#e2e8f0", color: "#94a3b8" }
              }
            >
              <FileStack size={10} />
              <span className="text-[10px] font-bold">{documents.length}</span>
            </div>

            {/* Optional badge */}
            {step.is_optional && (
              <span className="px-2 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
                OPTIONAL
              </span>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={() => setEditOpen(true)}
                className="p-1.5 text-slate-400 hover:text-[#1a56db] hover:bg-[#eef3fb] transition-colors"
                title="Edit step"
              >
                <Pencil size={13} />
              </button>
              <button
                onClick={() => setDeleteOpen(true)}
                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="Delete step"
              >
                <Trash2 size={13} />
              </button>
              <button
                onClick={() => setExpanded((v) => !v)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title={expanded ? "Collapse" : "Expand"}
              >
                <Expand
                  size={13}
                  className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          </div>

          {/* ── Step Body ── */}
          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeInOut" }}
                className="overflow-visible"
              >
                <div className="px-4 py-4 space-y-4">

                  {/* Instructions */}
                  {step.instructions && (
                    <div className="flex gap-2.5 p-3 bg-[#f8fafc] border border-[#e2e8f0]">
                      <Info size={13} className="text-slate-400 shrink-0 mt-0.5" />
                      <p className="text-[12px] text-slate-600 leading-relaxed">{step.instructions}</p>
                    </div>
                  )}

                  {/* Office contacts */}
                  {(step.office_location || step.office_contacts?.phone || step.office_contacts?.email) && (
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                      {step.office_location && (
                        <span className="flex items-center gap-1">
                          <MapPin size={10} className="text-slate-400" /> {step.office_location}
                        </span>
                      )}
                      {step.office_contacts?.phone && (
                        <span className="flex items-center gap-1">
                          <Phone size={10} className="text-slate-400" /> {step.office_contacts.phone}
                        </span>
                      )}
                      {step.office_contacts?.email && (
                        <span className="flex items-center gap-1">
                          <Mail size={10} className="text-slate-400" /> {step.office_contacts.email}
                        </span>
                      )}
                    </div>
                  )}

                  {/* ── Documents Needed ── */}
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <div>
                        <p className="text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider">
                          Documents Needed for This Step
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Citizens must provide these documents at this step
                        </p>
                      </div>
                      <button
                        onClick={() => setShowDocSearch((v) => !v)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold border transition-colors ${
                          showDocSearch
                            ? "bg-slate-100 text-slate-600 border-slate-200"
                            : "bg-[#0d2137] text-white border-[#0a1a2e] hover:bg-[#0a1a2e]"
                        }`}
                      >
                        <Plus size={11} />
                        {showDocSearch ? "Cancel" : "Add Document"}
                      </button>
                    </div>

                    <AnimatePresence>
                      {showDocSearch && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.15 }}
                          className="mb-3 overflow-visible"
                        >
                          <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0]">
                            <p className="text-[10px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                              Search Document Library
                            </p>
                            <DocumentSearchOrCreate
                              excludeIds={documents.map((d) => d.id)}
                              onConfirm={handleDocumentConfirmed}
                              isLoading={attachMutation.isPending}
                              placeholder="Type to search by name or code..."
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {documents.length > 0 ? (
                      <div className="space-y-1.5">
                        {documents.map((doc) => (
                          <StepDocumentRow
                            key={doc.id}
                            doc={doc}
                            serviceId={serviceId}
                            stepId={step.id}
                            onDetach={() => handleDetachDocument(doc.id, doc.name)}
                            isDetaching={detachMutation.isPending}
                          />
                        ))}
                      </div>
                    ) : (
                      !showDocSearch && (
                        <button
                          onClick={() => setShowDocSearch(true)}
                          className="w-full flex items-center justify-center gap-2 px-3 py-4 bg-[#f8fafc] border border-dashed border-[#c5d6f0] hover:border-[#1a56db] hover:bg-[#eef3fb] transition-colors group"
                        >
                          <FileStack size={14} className="text-slate-300 group-hover:text-[#1a56db] transition-colors" />
                          <p className="text-[11px] text-slate-400 group-hover:text-[#1a56db] transition-colors font-medium">
                            No documents added yet — click to add
                          </p>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Edit step sheet — conditionally mounted to prevent portal event conflicts */}
      {editOpen && (
        <AddStepModal
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          serviceId={serviceId}
          nextOrder={step.step_order}
          stepToEdit={step}
        />
      )}

      {/* Delete confirm */}
      <DeleteConfirmModal
        open={deleteOpen}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
        resourceName={step.title}
        description="This step and all its document requirements will be permanently removed."
      />
    </>
  );
}
