/**
 * DocumentForm — Sheet-based create/edit form for Documents.
 * Consistent with CategoryForm pattern.
 */

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { toast } from "react-hot-toast";
import { Save, Plus, FileStack, Info, RefreshCcw } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCreateDocument, useUpdateDocument } from "@/hooks/useDocuments";
import type { Document } from "@/api/documents";
import { ALLOWED_FILE_TYPE_OPTIONS } from "@/api/documents";

type DocumentFormData = {
  name: string;
  code: string;
  issuing_authority: string;
  is_uploadable: boolean;
  max_file_size_kb: string;
  allowed_file_types: string[];
  is_active: boolean;
};

interface DocumentFormProps {
  isOpen: boolean;
  onClose: () => void;
  documentToEdit?: Document | null;
}

export default function DocumentForm({ isOpen, onClose, documentToEdit }: DocumentFormProps) {
  const createMutation = useCreateDocument();
  const updateMutation = useUpdateDocument();
  const isEditing = !!documentToEdit;
  const isLoading = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<DocumentFormData>({
    defaultValues: {
      name: "",
      code: "",
      issuing_authority: "",
      is_uploadable: true,
      max_file_size_kb: "2048",
      allowed_file_types: ["pdf", "jpg", "jpeg", "png"],
      is_active: true,
    },
  });

  const isActive     = watch("is_active");
  const isUploadable = watch("is_uploadable");
  const selectedTypes = watch("allowed_file_types");
  const nameValue    = watch("name");

  // Auto-generate code from name when creating
  useEffect(() => {
    if (!isEditing && nameValue) {
      const code = nameValue.toUpperCase().replace(/[^A-Z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
      setValue("code", code);
    }
  }, [nameValue, isEditing, setValue]);

  useEffect(() => {
    if (documentToEdit) {
      reset({
        name: documentToEdit.name,
        code: documentToEdit.code,
        issuing_authority: documentToEdit.issuing_authority ?? "",
        is_uploadable: documentToEdit.is_uploadable,
        max_file_size_kb: documentToEdit.max_file_size_kb ? String(documentToEdit.max_file_size_kb) : "",
        allowed_file_types: documentToEdit.allowed_file_types ?? [],
        is_active: documentToEdit.is_active,
      });
    } else {
      reset({
        name: "",
        code: "",
        issuing_authority: "",
        is_uploadable: true,
        max_file_size_kb: "2048",
        allowed_file_types: ["pdf", "jpg", "jpeg", "png"],
        is_active: true,
      });
    }
  }, [documentToEdit, isOpen, reset]);

  const toggleType = (val: string) => {
    const current = selectedTypes ?? [];
    setValue(
      "allowed_file_types",
      current.includes(val) ? current.filter((t) => t !== val) : [...current, val]
    );
  };

  const onSubmit = (data: DocumentFormData) => {
    const payload = {
      name: data.name,
      code: data.code.toUpperCase(),
      issuing_authority: data.issuing_authority || undefined,
      is_uploadable: data.is_uploadable,
      max_file_size_kb: data.max_file_size_kb ? Number(data.max_file_size_kb) : undefined,
      allowed_file_types: data.allowed_file_types,
      is_active: data.is_active,
    };

    if (isEditing) {
      updateMutation.mutate(
        { id: documentToEdit.id, payload },
        {
          onSuccess: () => { toast.success("Document updated"); onClose(); },
          onError: (e: any) => toast.error(e.response?.data?.message || "Update failed"),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => { toast.success("Document created"); onClose(); },
        onError: (e: any) => toast.error(e.response?.data?.message || "Create failed"),
      });
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        showCloseButton={false}
        className="sm:max-w-[480px] w-full p-0 border-l border-[#dde3ea] flex flex-col bg-white rounded-none"
      >
        {/* ── Header ── */}
        <SheetHeader className="shrink-0 border-b border-[#dde3ea] bg-[#f8fafc] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#1a56db] flex items-center justify-center shrink-0">
              {isEditing ? <FileStack size={16} className="text-white" /> : <Plus size={16} className="text-white" />}
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-[14px] font-bold text-[#0d2137] leading-tight">
                {isEditing ? "Edit Document" : "New Document"}
              </SheetTitle>
              <SheetDescription className="text-[11px] text-slate-400 mt-0.5">
                {isEditing ? `Editing: ${documentToEdit?.name}` : "Add a reusable document to the library."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* ── Form ── */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto admin-scrollbar-hide px-6 py-6 space-y-5">

            {/* Name */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Document Name <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <input
                {...register("name", { required: "Name is required" })}
                placeholder="e.g. National ID Card"
                className={`w-full px-3 py-2.5 text-[13px] bg-white border outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 ${errors.name ? "border-red-400 bg-red-50/30" : "border-[#dde3ea]"}`}
              />
              {errors.name && <p className="text-red-500 text-[11px] mt-1">{errors.name.message}</p>}
            </div>

            {/* Code */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Document Code <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <input
                {...register("code", {
                  required: "Code is required",
                  pattern: { value: /^[A-Z0-9_]+$/, message: "Uppercase letters, numbers, underscores only" },
                })}
                placeholder="e.g. NATIONAL_ID"
                className={`w-full px-3 py-2.5 text-[13px] font-mono bg-white border outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10 ${errors.code ? "border-red-400 bg-red-50/30" : "border-[#dde3ea]"}`}
              />
              {errors.code ? (
                <p className="text-red-500 text-[11px] mt-1">{errors.code.message}</p>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1">Unique identifier. Auto-generated from name.</p>
              )}
            </div>

            {/* Issuing Authority */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Issuing Authority
              </label>
              <input
                {...register("issuing_authority")}
                placeholder="e.g. Ministry of Interior"
                className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
              />
            </div>

            <div className="border-t border-[#dde3ea]" />

            {/* Max File Size */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Default Max File Size (KB)
              </label>
              <input
                type="number"
                min={1}
                {...register("max_file_size_kb")}
                placeholder="2048"
                className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
              />
              <p className="text-[11px] text-slate-400 mt-1">Can be overridden per step. 1024 KB = 1 MB.</p>
            </div>

            {/* Allowed File Types */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Default Allowed File Types
              </label>
              <div className="flex flex-wrap gap-2">
                {ALLOWED_FILE_TYPE_OPTIONS.map((opt) => {
                  const active = selectedTypes?.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleType(opt.value)}
                      className={`px-3 py-1.5 text-[11px] font-bold border transition-colors ${
                        active
                          ? "bg-[#1a56db] text-white border-[#1648c0]"
                          : "bg-white text-slate-500 border-[#dde3ea] hover:border-[#1a56db] hover:text-[#1a56db]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">Can be overridden per step.</p>
            </div>

            <div className="border-t border-[#dde3ea]" />

            {/* Is Uploadable */}
            <div className="border border-[#dde3ea]">
              <div className="flex items-center justify-between px-4 py-3.5 bg-white">
                <div>
                  <p className="text-[13px] font-semibold text-[#1a2e44]">
                    {isUploadable ? "Digital Upload Allowed" : "Physical Copy Only"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {isUploadable
                      ? "Citizens can upload a digital copy of this document."
                      : "Citizens must present the physical document in person."}
                  </p>
                </div>
                <Controller
                  control={control}
                  name="is_uploadable"
                  render={({ field }) => (
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
              </div>
            </div>

            {/* Is Active */}
            <div className="border border-[#dde3ea] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3.5 bg-white">
                <div>
                  <p className="text-[13px] font-semibold text-[#1a2e44]">
                    {isActive ? "Active — Available for Use" : "Inactive — Hidden from Steps"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {isActive
                      ? "This document can be attached to service steps."
                      : "This document will not appear in search results."}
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
                  : { background: "#f9fafb", borderColor: "#d1d5db", color: "#6b7280" }
                }
              >
                {isActive ? "● Status: ACTIVE" : "○ Status: INACTIVE"}
              </div>
            </div>

            {isEditing && (
              <div className="flex gap-2.5 p-3.5 bg-[#eef3fb] border border-[#c5d6f0]">
                <Info size={13} className="text-[#1a56db] shrink-0 mt-0.5" />
                <p className="text-[11px] text-[#1a56db] leading-relaxed">
                  Changing the code may affect existing integrations. Ensure no active steps depend on the old code before saving.
                </p>
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-[#dde3ea] bg-[#f8fafc]">
            <p className="text-[11px] text-slate-400">
              {isEditing ? `Record ID: ${documentToEdit?.id}` : "New record"}
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-[12.5px] font-semibold text-slate-600 bg-white border border-[#dde3ea] hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex items-center gap-1.5 px-5 py-2 text-[12.5px] font-semibold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50"
              >
                {isLoading ? (
                  <><RefreshCcw size={13} className="animate-spin" /> Saving...</>
                ) : (
                  <><Save size={13} /> {isEditing ? "Save Changes" : "Create Document"}</>
                )}
              </button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
