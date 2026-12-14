/**
 * AddStepModal — Sheet for adding or editing a single service step.
 * Office contacts are dynamic key-value pairs — admin can add any contact type.
 */

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import {
  Save, Plus, ListChecks, RefreshCcw, Trash2, Phone,
  MapPin, Building2,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { useCreateStep, useUpdateStep } from "@/hooks/useServiceSteps";
import { STEP_TYPES } from "@/api/serviceSteps";
import type { ServiceStep } from "@/api/serviceSteps";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ContactPair { key: string; value: string; }

const CONTACT_KEY_SUGGESTIONS = [
  { value: "phone",    label: "Phone"    },
  { value: "email",    label: "Email"    },
  { value: "mobile",   label: "Mobile"   },
  { value: "fax",      label: "Fax"      },
  { value: "hotline",  label: "Hotline"  },
  { value: "website",  label: "Website"  },
  { value: "telegram", label: "Telegram" },
];

type StepFormData = {
  title: string;
  step_type: string;
  instructions: string;
  office_name: string;
  office_location: string;
  is_optional: boolean;
};

interface AddStepModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceId: number;
  nextOrder: number;
  stepToEdit?: ServiceStep | null;
}

/** Safely parse office_contacts — may be a JSON string or already an object */
function parseContacts(raw: unknown): Record<string, string> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, string>;
  }
  return {};
}

export default function AddStepModal({
  isOpen, onClose, serviceId, nextOrder, stepToEdit,
}: AddStepModalProps) {
  const createMutation = useCreateStep();
  const updateMutation = useUpdateStep();
  const isEditing = !!stepToEdit;
  const isLoading = createMutation.isPending || updateMutation.isPending;

  const [contacts, setContacts] = useState<ContactPair[]>([]);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<StepFormData>({
    defaultValues: {
      title: "", step_type: "submission", instructions: "",
      office_name: "", office_location: "", is_optional: false,
    },
  });

  const isOptional = watch("is_optional");

  // ── Populate form when editing ────────────────────────────────────────────
  useEffect(() => {
    if (stepToEdit) {
      reset({
        title: stepToEdit.title,
        step_type: stepToEdit.step_type,
        instructions: stepToEdit.instructions ?? "",
        office_name: stepToEdit.office_name ?? "",
        office_location: stepToEdit.office_location ?? "",
        is_optional: stepToEdit.is_optional,
      });
      const parsed = parseContacts(stepToEdit.office_contacts);
      setContacts(Object.entries(parsed).map(([key, value]) => ({ key, value })));
    } else {
      reset({ title: "", step_type: "submission", instructions: "", office_name: "", office_location: "", is_optional: false });
      setContacts([]);
    }
  }, [stepToEdit, isOpen, reset]);

  // ── Contact helpers ───────────────────────────────────────────────────────
  const addContact    = () => setContacts((p) => [...p, { key: "", value: "" }]);
  const removeContact = (i: number) => setContacts((p) => p.filter((_, idx) => idx !== i));
  const updateContact = (i: number, field: "key" | "value", val: string) =>
    setContacts((p) => p.map((c, idx) => idx === i ? { ...c, [field]: val } : c));

  // ── Submit ────────────────────────────────────────────────────────────────
  const onSubmit = (data: StepFormData) => {
    // Build contacts object — skip rows with empty key or value
    const contactsObj: Record<string, string> = {};
    contacts.forEach(({ key, value }) => {
      if (key.trim() && value.trim()) {
        contactsObj[key.trim().toLowerCase()] = value.trim();
      }
    });

    // CRITICAL: send null (not undefined) when contacts are cleared
    // undefined = field not sent → Laravel keeps old value
    // null = field sent as null → Laravel clears the value
    const officeContacts = Object.keys(contactsObj).length > 0 ? contactsObj : null;

    const payload = {
      title: data.title,
      step_type: data.step_type,
      instructions: data.instructions || undefined,
      office_name: data.office_name || undefined,
      office_location: data.office_location || undefined,
      office_contacts: officeContacts,
      is_optional: data.is_optional,
    };

    if (isEditing) {
      updateMutation.mutate(
        { serviceId, stepId: stepToEdit.id, payload },
        {
          onSuccess: () => { toast.success("Step updated"); onClose(); },
          onError: (e: any) => toast.error(e.response?.data?.message || "Update failed"),
        }
      );
    } else {
      createMutation.mutate(
        { serviceId, payload: { ...payload, step_order: nextOrder } },
        {
          onSuccess: () => { toast.success("Step added"); onClose(); },
          onError: (e: any) => toast.error(e.response?.data?.message || "Failed to add step"),
        }
      );
    }
  };

  const validContacts = contacts.filter((c) => c.key.trim() && c.value.trim());

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        showCloseButton={false}
        className="sm:max-w-[500px] w-full p-0 border-l border-[#dde3ea] flex flex-col bg-white rounded-none"
      >
        {/* ── Header ── */}
        <SheetHeader className="shrink-0 border-b border-[#dde3ea] bg-[#f8fafc] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#0d2137] flex items-center justify-center shrink-0">
              {isEditing ? <ListChecks size={16} className="text-white" /> : <Plus size={16} className="text-white" />}
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-[14px] font-bold text-[#0d2137] leading-tight">
                {isEditing ? "Edit Step" : `Add Step ${nextOrder}`}
              </SheetTitle>
              <SheetDescription className="text-[11px] text-slate-400 mt-0.5">
                {isEditing ? `Editing: ${stepToEdit?.title}` : "Define the step details and office information."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto admin-scrollbar-hide py-6 space-y-5">

            {/* ── Step Type ── */}
            <div className="px-6">
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Step Type <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {STEP_TYPES.map((type) => {
                  const selected = watch("step_type") === type.value;
                  return (
                    <button key={type.value} type="button" onClick={() => setValue("step_type", type.value)}
                      className={`px-3 py-2.5 text-left border transition-colors ${selected ? "bg-[#0d2137] text-white border-[#0d2137]" : "bg-white text-slate-600 border-[#dde3ea] hover:border-[#0d2137] hover:text-[#0d2137]"}`}>
                      <p className={`text-[12px] font-bold ${selected ? "text-white" : "text-[#0d2137]"}`}>{type.label}</p>
                      <p className={`text-[10px] mt-0.5 ${selected ? "text-slate-300" : "text-slate-400"}`}>{type.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Title ── */}
            <div className="px-6">
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Step Title <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <input {...register("title", { required: "Title is required" })}
                placeholder="e.g. Submit Application Documents"
                className={`w-full px-3 py-2.5 text-[13px] bg-white border outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 ${errors.title ? "border-red-400 bg-red-50/30" : "border-[#dde3ea]"}`} />
              {errors.title && <p className="text-red-500 text-[11px] mt-1">{errors.title.message}</p>}
            </div>

            {/* ── Instructions ── */}
            <div className="px-6">
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Instructions
              </label>
              <textarea {...register("instructions")} rows={3}
                placeholder="What should the citizen do at this step?"
                className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 resize-none" />
            </div>

            <div className="border-t border-[#dde3ea] mx-6" />

            {/* ── Office Information ── */}
            <div className="px-6">
              <div className="flex items-center gap-2 mb-3">
                <Building2 size={13} className="text-slate-400" />
                <p className="text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider">Office Information</p>
              </div>
              <div className="space-y-2.5">
                <div className="relative">
                  <Building2 size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input {...register("office_name")}
                    placeholder="Office name (e.g. Land Administration Authority)"
                    className="w-full pl-8 pr-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10" />
                </div>
                <div className="relative">
                  <MapPin size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input {...register("office_location")}
                    placeholder="Location (e.g. Main Government Complex, Floor 2)"
                    className="w-full pl-8 pr-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10" />
                </div>
              </div>
            </div>

            {/* ── Office Contacts ── */}
            <div>
              <div className="flex items-center justify-between mb-2.5 px-6">
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-slate-400" />
                  <div>
                    <p className="text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider">Office Contacts</p>
                    <p className="text-[10px] text-slate-400">Phone, email, fax, website — any type</p>
                  </div>
                </div>
                <button type="button" onClick={addContact}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-[#1a56db] border border-[#c5d6f0] bg-[#eef3fb] hover:bg-[#dbeafe] transition-colors shrink-0">
                  <Plus size={11} /> Add
                </button>
              </div>

              {contacts.length === 0 ? (
                <button type="button" onClick={addContact}
                  className="mx-6 w-[calc(100%-3rem)] flex items-center justify-center gap-2 py-3 border border-dashed border-[#c5d6f0] bg-[#f8fafc] hover:bg-[#eef3fb] hover:border-[#1a56db] transition-colors group">
                  <Phone size={13} className="text-slate-300 group-hover:text-[#1a56db] transition-colors" />
                  <span className="text-[11px] text-slate-400 group-hover:text-[#1a56db] transition-colors">
                    No contacts yet — click to add
                  </span>
                </button>
              ) : (
                /* Full-width bordered table — no horizontal padding so it touches the sheet edges */
                <div className="border-y border-[#e2e8f0]">
                  {contacts.map((contact, index) => (
                    <div key={index}
                      className={`grid items-center ${index > 0 ? "border-t border-[#f1f5f9]" : ""}`}
                      style={{ gridTemplateColumns: "1fr auto 2fr auto" }}
                    >
                      {/* Key */}
                      <div className="pl-4 pr-2 py-2.5">
                        <input
                          list={`contact-key-list-${index}`}
                          value={contact.key}
                          onChange={(e) => updateContact(index, "key", e.target.value)}
                          placeholder="Type (e.g. phone)"
                          className="w-full px-2.5 py-1.5 text-[12px] font-semibold text-[#0d2137] bg-[#f8fafc] border border-[#e2e8f0] outline-none focus:border-[#1a56db] focus:bg-white transition-all placeholder:text-slate-300 capitalize"
                        />
                        <datalist id={`contact-key-list-${index}`}>
                          {CONTACT_KEY_SUGGESTIONS.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </datalist>
                      </div>

                      {/* Separator */}
                      <span className="text-slate-300 text-[13px] px-1 select-none">:</span>

                      {/* Value */}
                      <div className="pl-1 pr-2 py-2.5">
                        <input
                          value={contact.value}
                          onChange={(e) => updateContact(index, "value", e.target.value)}
                          placeholder="Enter value..."
                          className="w-full px-2.5 py-1.5 text-[12.5px] text-slate-700 bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db] transition-all placeholder:text-slate-300"
                        />
                      </div>

                      {/* Delete — last column, always visible */}
                      <div className="pr-4 py-2.5 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => removeContact(index)}
                          className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 border border-[#e2e8f0] hover:border-red-200 transition-colors"
                          title="Remove"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {validContacts.length > 0 && (
                    <div className="px-6 py-2 bg-[#f0f9ff] border-t border-[#bae6fd] flex flex-wrap gap-x-4 gap-y-1">
                      {validContacts.map((c, i) => (
                        <span key={i} className="text-[10px] text-[#0369a1]">
                          <span className="font-bold capitalize">{c.key}:</span> {c.value}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Empty state when all rows have no valid data */}
                  {contacts.length > 0 && validContacts.length === 0 && (
                    <div className="px-6 py-2 bg-[#fffbeb] border-t border-[#fde68a]">
                      <p className="text-[10px] text-amber-600">Fill in both type and value to save contacts.</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-[#dde3ea] mx-6" />

            {/* ── Optional toggle ── */}
            <div className="flex items-center justify-between px-10 py-3.5 border-y border-[#dde3ea] bg-white">
              <div>
                <p className="text-[13px] font-semibold text-[#1a2e44]">
                  {isOptional ? "Optional Step" : "Required Step"}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {isOptional ? "Citizens may skip this step." : "Citizens must complete this step."}
                </p>
              </div>
              <Switch checked={isOptional} onCheckedChange={(v) => setValue("is_optional", v)} />
            </div>
          </div>

          {/* ── Footer ── */}
          <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-[#dde3ea] bg-[#f8fafc]">
            <p className="text-[11px] text-slate-400">
              {isEditing ? `Step #${stepToEdit?.step_order}` : `Will be step #${nextOrder}`}
            </p>
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={onClose} disabled={isLoading}
                className="px-4 py-2 text-[12.5px] font-semibold text-slate-600 bg-white border border-[#dde3ea] hover:bg-slate-50 transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={isLoading}
                className="flex items-center gap-1.5 px-5 py-2 text-[12.5px] font-semibold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50">
                {isLoading
                  ? <><RefreshCcw size={13} className="animate-spin" /> Saving...</>
                  : <><Save size={13} /> {isEditing ? "Save Step" : "Add Step"}</>}
              </button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
