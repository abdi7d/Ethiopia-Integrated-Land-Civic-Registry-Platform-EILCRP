/**
 * ServiceFormPage — Full-page wizard for creating and editing a Service.
 *
 * Layout:
 *   Left panel  (400px) — Service info form (name, category, description, fee, days, status)
 *   Right panel (flex)  — Steps builder (drag-to-reorder + add/edit/delete steps + documents)
 */

import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  Save,
  Plus,
  RefreshCcw,
  Blocks,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { Switch } from "@/components/ui/switch";
import { useCreateService, useUpdateService, useService } from "@/hooks/useServices";
import { useCategories } from "@/hooks/useServiceCategories";
import { useServiceSteps, useReorderSteps } from "@/hooks/useServiceSteps";
import ServiceStepCard from "./ServiceStepCard";
import AddStepModal from "./AddStepModal";
import type { Service } from "@/api/services";
import type { ServiceStep } from "@/api/serviceSteps";

// ─── Service Info Form ────────────────────────────────────────────────────────

type ServiceFormData = {
  category_id: string;
  name: string;
  summary: string;
  description: string;
  days_min: string;
  days_max: string;
  fee: string;
  is_active: boolean;
};

interface ServiceInfoPanelProps {
  service: Service | null;
  onSaved: (service: Service) => void;
}

function ServiceInfoPanel({ service, onSaved }: ServiceInfoPanelProps) {
  const categoriesResult = useCategories({ status: "active", per_page: 100 });
  const categories = categoriesResult.data?.data ?? [];
  const createMutation = useCreateService();
  const updateMutation = useUpdateService();
  const isEditing = !!service;
  const isLoading = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    formState: { errors, isDirty },
  } = useForm<ServiceFormData>({
    defaultValues: {
      category_id: "",
      name: "",
      summary: "",
      description: "",
      days_min: "",
      days_max: "",
      fee: "",
      is_active: false,
    },
  });

  const isActive = watch("is_active");

  // Reset form when service loads — but wait for categories to be available
  // so the select renders with the correct option pre-selected
  useEffect(() => {
    if (service && categories.length > 0) {
      reset({
        category_id: String(service.category_id),
        name: service.name,
        summary: service.summary ?? "",
        description: service.description ?? "",
        days_min: service.days_min != null ? String(service.days_min) : "",
        days_max: service.days_max != null ? String(service.days_max) : "",
        fee: service.fee != null ? String(service.fee) : "",
        is_active: service.is_active,
      });
    }
  }, [service?.id, categories.length, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = (data: ServiceFormData) => {
    const payload = {
      category_id: Number(data.category_id),
      name: data.name,
      summary: data.summary || undefined,
      description: data.description || undefined,
      days_min: data.days_min ? Number(data.days_min) : undefined,
      days_max: data.days_max ? Number(data.days_max) : undefined,
      fee: data.fee ? Number(data.fee) : undefined,
      is_active: data.is_active,
    };

    if (isEditing) {
      updateMutation.mutate(
        { id: service.id, payload },
        {
          onSuccess: (updated) => { toast.success("Service saved"); onSaved(updated); reset({}, { keepValues: true }); },
          onError: (e: any) => toast.error(e.response?.data?.message || "Save failed"),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: (created) => { toast.success("Service created — now add steps"); onSaved(created); },
        onError: (e: any) => toast.error(e.response?.data?.message || "Create failed"),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto admin-scrollbar-hide px-6 py-6 space-y-5">

        {/* Category */}
        <div>
          <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
            Category <span className="text-red-500 normal-case font-normal">*</span>
          </label>
          <select
            {...register("category_id", { required: "Category is required" })}
            className={`w-full px-3 py-2.5 text-[13px] bg-white border outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 ${errors.category_id ? "border-red-400" : "border-[#dde3ea]"}`}
          >
            <option value="">Select a category...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.category_id && <p className="text-red-500 text-[11px] mt-1">{errors.category_id.message}</p>}
        </div>

        {/* Name */}
        <div>
          <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
            Service Name <span className="text-red-500 normal-case font-normal">*</span>
          </label>
          <input
            {...register("name", { required: "Service name is required" })}
            placeholder="e.g. Land Title Transfer"
            className={`w-full px-3 py-2.5 text-[13px] bg-white border outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 ${errors.name ? "border-red-400 bg-red-50/30" : "border-[#dde3ea]"}`}
          />
          {errors.name ? (
            <p className="text-red-500 text-[11px] mt-1">{errors.name.message}</p>
          ) : isEditing ? (
            <p className="text-[11px] text-slate-400 mt-1">
              Slug: <code className="bg-slate-100 px-1 py-0.5 text-[10px] font-mono text-slate-600">{service?.slug}</code>
              <span className="ml-1 text-slate-300">· v{service?.version}</span>
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 mt-1">A URL slug will be auto-generated.</p>
          )}
        </div>

        {/* Summary */}
        <div>
          <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
            Summary <span className="text-[10px] text-slate-400 normal-case font-normal">(shown in card view)</span>
          </label>
          <input
            {...register("summary")}
            placeholder="One-line description for list/card views"
            className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
            Full Description
          </label>
          <textarea
            {...register("description")}
            rows={4}
            placeholder="Detailed description shown on the service detail page..."
            className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 resize-none"
          />
        </div>

        <div className="border-t border-[#dde3ea]" />

        {/* Fee + Days */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
              Fee (ETB)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              {...register("fee")}
              placeholder="0.00"
              className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Min Days
              </label>
              <input
                type="number"
                min={0}
                {...register("days_min")}
                placeholder="1"
                className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Max Days
              </label>
              <input
                type="number"
                min={0}
                {...register("days_max")}
                placeholder="30"
                className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#dde3ea]" />

        {/* Status */}
        <div className="border border-[#dde3ea] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 bg-white">
            <div>
              <p className="text-[13px] font-semibold text-[#1a2e44]">
                {isActive ? "Active — Publicly Visible" : "Draft — Hidden from Public"}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isActive ? "Citizens can find and apply for this service." : "Service is in draft mode, not visible to citizens."}
              </p>
            </div>
            <Controller
              control={control}
              name="is_active"
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>
          <div
            className="px-4 py-2 text-[11px] font-semibold border-t"
            style={isActive
              ? { background: "#f0fdf4", borderColor: "#86efac", color: "#14532d" }
              : { background: "#f8fafc", borderColor: "#e2e8f0", color: "#475569" }
            }
          >
            {isActive ? "● Status: ACTIVE" : "○ Status: DRAFT"}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="shrink-0 px-6 py-4 border-t border-[#dde3ea] bg-[#f8fafc]">
        {isDirty && !isLoading && (
          <p className="text-[11px] text-amber-600 font-medium mb-2 flex items-center gap-1">
            <AlertCircle size={11} /> You have unsaved changes.
          </p>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 py-2.5 text-[13px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <><RefreshCcw size={14} className="animate-spin" /> Saving...</>
          ) : (
            <><Save size={14} /> {isEditing ? "Save Changes" : "Create Service"}</>
          )}
        </button>
      </div>
    </form>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ServiceFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";

  const { data: loadedService, isLoading: serviceLoading } = useService(isNew ? null : Number(id));
  const [service, setService] = useState<Service | null>(null);

  const { data: serverSteps = [], isLoading: stepsLoading } = useServiceSteps(service?.id ?? null);
  const reorderMutation = useReorderSteps();

  // Local optimistic step order — updated immediately on drag, synced to server on drop
  const [localSteps, setLocalSteps] = useState<ServiceStep[]>([]);
  // Include step IDs, doc counts, and a contacts hash so localSteps updates
  // whenever contacts change (not just when steps are added/removed/reordered)
  const stepIds = serverSteps.map((s) => {
    const contactsKey = s.office_contacts ? JSON.stringify(s.office_contacts) : "";
    return `${s.id}:${(s.documents ?? []).length}:${contactsKey}`;
  }).join("|");
  useEffect(() => { setLocalSteps(serverSteps); }, [stepIds]); // eslint-disable-line react-hooks/exhaustive-deps

  const [addStepOpen, setAddStepOpen] = useState(false);

  // Sync loaded service — use id as dependency, not the whole object reference
  useEffect(() => {
    if (loadedService) setService(loadedService);
  }, [loadedService?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleServiceSaved = (saved: Service) => {
    setService(saved);
    if (isNew) {
      navigate(`/la/dashboard/services/${saved.id}/edit`, { replace: true });
    }
  };

  // ── Drag and drop ─────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 }, // 5px movement before drag starts
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !service) return;

    const oldIndex = localSteps.findIndex((s) => s.id === active.id);
    const newIndex = localSteps.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    // Optimistic update — reorder locally immediately
    const reordered = arrayMove(localSteps, oldIndex, newIndex);
    setLocalSteps(reordered);

    // Build the full reorder payload with new step_order values (1-based)
    const payload = reordered.map((step, i) => ({
      id: step.id,
      step_order: i + 1,
    }));

    reorderMutation.mutate(
      { serviceId: service.id, steps: payload },
      {
        onError: () => {
          // Revert on failure
          setLocalSteps(serverSteps);
          toast.error("Failed to save new order");
        },
      }
    );
  };

  if (!isNew && serviceLoading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: "calc(100vh - 140px)" }}>
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <RefreshCcw size={24} className="animate-spin text-[#1a56db]" />
          <p className="text-[13px] font-medium">Loading service...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] space-y-0">

      {/* ── Page Header ── */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => navigate("/la/dashboard/services")}
          className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft size={13} /> Back
        </button>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#1a56db] flex items-center justify-center">
            <Blocks size={15} className="text-white" />
          </div>
          <div>
            <h1 className="text-[18px] font-bold text-[#0d2137] leading-tight">
              {isNew ? "New Service" : (service?.name ?? "Edit Service")}
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isNew
                ? "Fill in the service details, then add steps and documents."
                : `Editing service · ${localSteps.length} step${localSteps.length !== 1 ? "s" : ""} · v${service?.version ?? 1}`}
            </p>
          </div>
        </div>
        {service && (
          <div className="ml-auto flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold border"
              style={service.is_active
                ? { color: "#14532d", background: "#f0fdf4", borderColor: "#86efac" }
                : { color: "#475569", background: "#f8fafc", borderColor: "#e2e8f0" }
              }
            >
              <CheckCircle2 size={11} />
              {service.is_active ? "Active" : "Draft"}
            </span>
            <button
              onClick={() => navigate(`/la/dashboard/services/${service.id}/intake-fields`)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-[#1a56db] bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
              title="Manage intake fields for this service"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
              </svg>
              Intake Fields
            </button>
          </div>
        )}
      </div>

      {/* ── Two-panel layout ── */}
      <div className="flex gap-5 items-start">

        {/* ── Left: Service Info ── */}
        <div className="w-[380px] shrink-0 bg-white border border-[#e2e8f0] flex flex-col" style={{ minHeight: 600 }}>
          <div className="px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-5 bg-[#1a56db]" />
              <h2 className="text-[13px] font-bold text-[#0d2137]">Service Information</h2>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 ml-3.5">Basic details and settings</p>
          </div>
          <ServiceInfoPanel service={service} onSaved={handleServiceSaved} />
        </div>

        {/* ── Right: Steps Builder ── */}
        <div className="flex-1 min-w-0">
          <div className="bg-white border border-[#e2e8f0] mb-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-5 bg-[#0d2137]" />
                <div>
                  <h2 className="text-[13px] font-bold text-[#0d2137]">Service Steps</h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {service
                      ? `${localSteps.length} step${localSteps.length !== 1 ? "s" : ""} — drag to reorder`
                      : "Save the service info first to start adding steps"}
                  </p>
                </div>
              </div>
              {service && (
                <button
                  onClick={() => setAddStepOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-bold text-white bg-[#0d2137] border border-[#0a1a2e] hover:bg-[#0a1a2e] transition-colors"
                >
                  <Plus size={13} /> Add Step
                </button>
              )}
            </div>

            {/* Steps list */}
            <div className="p-4 min-h-[200px]">
              {!service ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-12 h-12 bg-slate-100 border border-slate-200 flex items-center justify-center mb-3">
                    <Blocks size={20} className="text-slate-400" />
                  </div>
                  <p className="text-[13px] font-semibold text-slate-500">Save service info first</p>
                  <p className="text-[11px] text-slate-400 mt-1">Steps will appear here after the service is created.</p>
                </div>
              ) : stepsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <RefreshCcw size={20} className="animate-spin text-[#1a56db]" />
                </div>
              ) : localSteps.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-12 h-12 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center mb-3">
                    <Plus size={20} className="text-[#1a56db]" />
                  </div>
                  <p className="text-[13px] font-semibold text-[#0d2137]">No steps yet</p>
                  <p className="text-[11px] text-slate-400 mt-1 mb-4">Add the first step to define the process for citizens.</p>
                  <button
                    onClick={() => setAddStepOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-bold text-white bg-[#1a56db] hover:bg-[#1648c0] transition-colors"
                  >
                    <Plus size={13} /> Add First Step
                  </button>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                  modifiers={[restrictToVerticalAxis]}
                >
                  <SortableContext
                    items={localSteps.map((s) => s.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-3">
                      {localSteps.map((step, index) => (
                        <ServiceStepCard
                          key={step.id}
                          step={step}
                          index={index}
                          totalSteps={localSteps.length}
                          serviceId={service.id}
                          allSteps={localSteps}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Step Modal — conditionally mounted to prevent portal event conflicts */}
      {service && addStepOpen && (
        <AddStepModal
          isOpen={addStepOpen}
          onClose={() => setAddStepOpen(false)}
          serviceId={service.id}
          nextOrder={(localSteps[localSteps.length - 1]?.step_order ?? 0) + 1}
        />
      )}
    </div>
  );
}
