/**
 * ServiceViewPage — Read-only detail view of a service.
 * Shows all service info, steps, and document requirements in a clean layout.
 * Has an "Edit Service" button that navigates to the wizard.
 */

import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  RefreshCcw,
  Blocks,
  CheckCircle2,
  MinusCircle,
  ListChecks,
  DollarSign,
  Clock,
  MapPin,
  Phone,
  Mail,
  FileStack,
  Upload,
  Ban,
  Building2,
  Info,
  Layers,
} from "lucide-react";
import { useService } from "@/hooks/useServices";
import { useServiceSteps } from "@/hooks/useServiceSteps";

/** Safely parse a value that may be a JSON string or already an array */
function parseArrayField(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value as string[];
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return []; }
  }
  return [];
}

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

export default function ServiceViewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: service, isLoading } = useService(id ? Number(id) : null);
  const { data: steps = [], isLoading: stepsLoading } = useServiceSteps(service?.id ?? null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: "calc(100vh - 140px)" }}>
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <RefreshCcw size={24} className="animate-spin text-[#1a56db]" />
          <p className="text-[13px] font-medium">Loading service...</p>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: "calc(100vh - 140px)" }}>
        <p className="text-[13px] text-slate-500">Service not found.</p>
      </div>
    );
  }

  const formatSize = (kb: number) => kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;

  return (
    <div className="max-w-[1100px] space-y-5">

      {/* ── Page Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/la/dashboard/services")}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors shrink-0"
          >
            <ArrowLeft size={13} /> Back
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#0d2137] flex items-center justify-center shrink-0">
              <Blocks size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold text-[#0d2137] leading-tight">{service.name}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <code className="text-[10px] text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5">{service.slug}</code>
                <span className="text-[10px] text-slate-300">·</span>
                <span className="text-[10px] text-slate-400">v{service.version}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Status badge */}
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold border"
            style={service.is_active
              ? { color: "#14532d", background: "#f0fdf4", borderColor: "#86efac" }
              : { color: "#475569", background: "#f8fafc", borderColor: "#e2e8f0" }
            }
          >
            {service.is_active ? <CheckCircle2 size={11} /> : <MinusCircle size={11} />}
            {service.is_active ? "Active" : "Draft"}
          </span>
          {/* Edit button */}
          <button
            onClick={() => navigate(`/la/dashboard/services/${service.id}/edit`)}
            className="flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors"
          >
            <Pencil size={13} /> Edit Service
          </button>
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Left: Service Info ── */}
        <div className="lg:col-span-1 space-y-4">

          {/* Info card */}
          <div className="bg-white border border-[#e2e8f0]">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center gap-2">
              <div className="w-1 h-4 bg-[#1a56db]" />
              <h2 className="text-[12px] font-bold text-[#0d2137] uppercase tracking-wider">Service Details</h2>
            </div>
            <div className="px-5 py-4 space-y-4">

              {/* Category */}
              {service.category && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Category</p>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
                      {service.category.icon_url
                        ? <img src={service.category.icon_url} alt="" className="w-full h-full object-contain" />
                        : <Layers size={11} className="text-[#1a56db]" />
                      }
                    </div>
                    <span className="text-[13px] font-semibold text-[#0d2137]">{service.category.name}</span>
                  </div>
                </div>
              )}

              {/* Summary */}
              {service.summary && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Summary</p>
                  <p className="text-[13px] text-slate-700 leading-relaxed">{service.summary}</p>
                </div>
              )}

              {/* Description */}
              {service.description && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Description</p>
                  <p className="text-[12.5px] text-slate-600 leading-relaxed">{service.description}</p>
                </div>
              )}

              <div className="border-t border-[#f1f5f9]" />

              {/* Fee */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Service Fee</p>
                  <div className="flex items-center gap-1.5">
                    <DollarSign size={13} className="text-slate-400" />
                    <span className="text-[14px] font-bold text-[#0d2137]">
                      {service.fee ? `${Number(service.fee).toLocaleString()} ETB` : "Free"}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Processing Time</p>
                  <div className="flex items-center gap-1.5">
                    <Clock size={13} className="text-slate-400" />
                    <span className="text-[13px] font-semibold text-[#0d2137]">
                      {service.days_min || service.days_max
                        ? `${service.days_min ?? "?"} – ${service.days_max ?? "?"} days`
                        : "Not specified"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#f1f5f9]" />

              {/* Meta */}
              <div className="space-y-1.5 text-[11px] text-slate-500">
                <div className="flex justify-between">
                  <span>Steps</span>
                  <span className="font-semibold text-[#0d2137]">{steps.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Version</span>
                  <span className="font-semibold text-[#0d2137]">v{service.version}</span>
                </div>
                <div className="flex justify-between">
                  <span>Created</span>
                  <span className="font-semibold text-[#0d2137]">
                    {new Date(service.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Last Updated</span>
                  <span className="font-semibold text-[#0d2137]">
                    {new Date(service.updated_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Right: Steps ── */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-[#e2e8f0]">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-1 h-4 bg-[#0d2137]" />
                <h2 className="text-[12px] font-bold text-[#0d2137] uppercase tracking-wider">
                  Service Steps
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#eef3fb] text-[#1a56db] border border-[#c5d6f0]">
                  {steps.length}
                </span>
              </div>
              <button
                onClick={() => navigate(`/la/dashboard/services/${service.id}/edit`)}
                className="flex items-center gap-1 text-[11px] font-semibold text-[#1a56db] hover:underline"
              >
                <Pencil size={11} /> Manage Steps
              </button>
            </div>

            {stepsLoading ? (
              <div className="flex items-center justify-center py-16">
                <RefreshCcw size={20} className="animate-spin text-[#1a56db]" />
              </div>
            ) : steps.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                <div className="w-12 h-12 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center mb-3">
                  <ListChecks size={20} className="text-[#1a56db]" />
                </div>
                <p className="text-[13px] font-semibold text-[#0d2137]">No steps defined yet</p>
                <p className="text-[11px] text-slate-400 mt-1 mb-4">Add steps to define the process for citizens.</p>
                <button
                  onClick={() => navigate(`/la/dashboard/services/${service.id}/edit`)}
                  className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold text-white bg-[#1a56db] hover:bg-[#1648c0] transition-colors"
                >
                  <Pencil size={12} /> Add Steps
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#f1f5f9]">
                {steps.map((step) => {
                  const typeStyle = STEP_TYPE_COLORS[step.step_type] ?? STEP_TYPE_COLORS.other;
                  const docs = step.documents ?? [];

                  return (
                    <div key={step.id} className="px-5 py-4">
                      {/* Step header */}
                      <div className="flex items-start gap-3">
                        {/* Step number */}
                        <div className="w-8 h-8 bg-[#0d2137] flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-[12px] font-bold text-white">{step.step_order}</span>
                        </div>

                        <div className="flex-1 min-w-0">
                          {/* Title row */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[14px] font-bold text-[#0d2137]">{step.title}</p>
                            <span
                              className="px-2 py-0.5 text-[9px] font-bold border uppercase tracking-wider"
                              style={{ background: typeStyle.bg, color: typeStyle.color, borderColor: typeStyle.border }}
                            >
                              {step.step_type}
                            </span>
                            {step.is_optional && (
                              <span className="px-2 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                OPTIONAL
                              </span>
                            )}
                          </div>

                          {/* Instructions */}
                          {step.instructions && (
                            <div className="flex gap-2 mt-2 p-2.5 bg-[#f8fafc] border border-[#e2e8f0]">
                              <Info size={12} className="text-slate-400 shrink-0 mt-0.5" />
                              <p className="text-[12px] text-slate-600 leading-relaxed">{step.instructions}</p>
                            </div>
                          )}

                          {/* Office info */}
                          {(step.office_name || step.office_location || step.office_contacts?.phone) && (
                            <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-slate-500">
                              {step.office_name && (
                                <span className="flex items-center gap-1 font-medium text-[#0d2137]">
                                  <Building2 size={10} className="text-slate-400" /> {step.office_name}
                                </span>
                              )}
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

                          {/* Documents */}
                          {docs.length > 0 && (
                            <div className="mt-3">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                Required Documents ({docs.length})
                              </p>
                              <div className="space-y-1.5">
                                {docs.map((doc) => {
                                  const effectiveSize = doc.pivot.max_file_size_kb ?? doc.max_file_size_kb;
                                  const pivotTypes = parseArrayField(doc.pivot.allowed_file_types);
                                  const docTypes   = parseArrayField(doc.allowed_file_types);
                                  const effectiveTypes = pivotTypes.length ? pivotTypes : docTypes;

                                  return (
                                    <div key={doc.id} className="flex items-center gap-3 px-3 py-2 bg-[#f8fafc] border border-[#e2e8f0]">
                                      {/* Required indicator */}
                                      <div
                                        className="w-1 self-stretch shrink-0"
                                        style={{ background: doc.pivot.is_required ? "#1a56db" : "#d1d5db" }}
                                      />
                                      <div className="w-6 h-6 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
                                        <FileStack size={11} className="text-[#1a56db]" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <p className="text-[12px] font-semibold text-[#0d2137]">{doc.name}</p>
                                          <span
                                            className="px-1.5 py-0.5 text-[9px] font-bold border"
                                            style={doc.pivot.is_required
                                              ? { background: "#eff6ff", color: "#1e40af", borderColor: "#93c5fd" }
                                              : { background: "#f9fafb", color: "#6b7280", borderColor: "#d1d5db" }
                                            }
                                          >
                                            {doc.pivot.is_required ? "REQUIRED" : "OPTIONAL"}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                          <span className="text-[10px] text-slate-400 font-mono">{doc.code}</span>
                                          {doc.is_uploadable
                                            ? <span className="flex items-center gap-0.5 text-[9px] text-blue-600"><Upload size={8} /> Digital upload</span>
                                            : <span className="flex items-center gap-0.5 text-[9px] text-slate-400"><Ban size={8} /> Physical only</span>
                                          }
                                          {effectiveSize && (
                                            <span className="text-[9px] text-slate-400">Max {formatSize(effectiveSize)}</span>
                                          )}
                                          {effectiveTypes?.length > 0 && (
                                            <span className="text-[9px] text-slate-400">{effectiveTypes.join(", ").toUpperCase()}</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {docs.length === 0 && (
                            <p className="text-[11px] text-slate-400 mt-2 italic">No documents required for this step.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
