import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { Save, Plus, Layers, Info, ImagePlus, X, Upload } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCreateCategory, useUpdateCategory } from "@/hooks/useServiceCategories";
import type { ServiceCategory } from "@/api/serviceCategories";

type CategoryFormData = {
  name: string;
  sort_order: number;
  is_active: boolean;
};

interface CategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  categoryToEdit?: ServiceCategory | null;
}

export default function CategoryForm({ isOpen, onClose, categoryToEdit }: CategoryFormProps) {
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();

  const isEditing = !!categoryToEdit;
  const isLoading = createMutation.isPending || updateMutation.isPending;

  // ── Image state (managed outside react-hook-form) ──────────────────────
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [removeIcon, setRemoveIcon] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryFormData>({
    defaultValues: { name: "", sort_order: 0, is_active: true },
  });

  const isActive = watch("is_active");

  // Reset form + image state when sheet opens/closes or edit target changes
  useEffect(() => {
    if (categoryToEdit) {
      reset({
        name: categoryToEdit.name,
        sort_order: categoryToEdit.sort_order,
        is_active: categoryToEdit.is_active,
      });
      setIconPreview(categoryToEdit.icon_url ?? null);
    } else {
      reset({ name: "", sort_order: 0, is_active: true });
      setIconPreview(null);
    }
    setIconFile(null);
    setRemoveIcon(false);
  }, [categoryToEdit, isOpen, reset]);

  // ── File handling ──────────────────────────────────────────────────────
  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (JPEG, PNG, GIF, SVG, WebP)");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2MB");
      return;
    }
    setIconFile(file);
    setRemoveIcon(false);
    const reader = new FileReader();
    reader.onload = (e) => setIconPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleRemoveIcon = () => {
    setIconFile(null);
    setIconPreview(null);
    setRemoveIcon(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Submit ─────────────────────────────────────────────────────────────
  const onSubmit = (data: CategoryFormData) => {
    if (isEditing) {
      updateMutation.mutate(
        {
          id: categoryToEdit.id,
          payload: {
            ...data,
            icon: iconFile ?? undefined,
            remove_icon: removeIcon,
          },
        },
        {
          onSuccess: () => { toast.success("Category updated"); onClose(); },
          onError: (e: any) => toast.error(e.response?.data?.message || "Update failed"),
        }
      );
    } else {
      createMutation.mutate(
        { ...data, icon: iconFile ?? undefined },
        {
          onSuccess: () => { toast.success("Category created"); onClose(); },
          onError: (e: any) => toast.error(e.response?.data?.message || "Create failed"),
        }
      );
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────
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
              {isEditing ? <Layers size={16} className="text-white" /> : <Plus size={16} className="text-white" />}
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-[14px] font-bold text-[#0d2137] leading-tight">
                {isEditing ? "Edit Service Category" : "New Service Category"}
              </SheetTitle>
              <SheetDescription className="text-[11px] text-slate-400 mt-0.5">
                {isEditing ? `Editing: ${categoryToEdit?.name}` : "Complete the form below to create a new category."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* ── Form ── */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto admin-scrollbar-hide px-6 py-6 space-y-6">

            {/* ── Category Icon ── */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Category Icon
              </label>

              {/* Preview or drop zone */}
              {iconPreview ? (
                /* ── Image preview ── */
                <div className="relative border border-[#dde3ea] bg-[#f8fafc] p-4 flex items-center gap-4">
                  <div className="w-16 h-16 border border-[#dde3ea] bg-white flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={iconPreview}
                      alt="Category icon preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold text-[#0d2137] truncate">
                      {iconFile ? iconFile.name : "Current icon"}
                    </p>
                    {iconFile && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {(iconFile.size / 1024).toFixed(1)} KB
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-2 text-[11px] font-semibold text-[#1a56db] hover:underline"
                    >
                      Replace image
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveIcon}
                    className="absolute top-2 right-2 w-6 h-6 bg-red-50 border border-red-200 flex items-center justify-center text-red-500 hover:bg-red-100 transition-colors"
                    title="Remove icon"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                /* ── Drop zone ── */
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed cursor-pointer transition-colors flex flex-col items-center justify-center gap-2 py-8 ${
                    isDragging
                      ? "border-[#1a56db] bg-[#eef3fb]"
                      : "border-[#dde3ea] bg-[#f8fafc] hover:border-[#1a56db] hover:bg-[#eef3fb]"
                  }`}
                >
                  <div className="w-10 h-10 bg-white border border-[#dde3ea] flex items-center justify-center">
                    <ImagePlus size={18} className="text-slate-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-[12.5px] font-semibold text-[#1a2e44]">
                      {isDragging ? "Drop image here" : "Click or drag to upload"}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      JPEG, PNG, GIF, SVG, WebP · Max 2MB
                    </p>
                  </div>
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/svg+xml,image/webp"
                onChange={handleInputChange}
                className="hidden"
              />

              {removeIcon && (
                <p className="text-[11px] text-amber-600 font-medium mt-1.5 flex items-center gap-1">
                  <Upload size={11} /> Icon will be removed on save.
                </p>
              )}
            </div>

            <div className="border-t border-[#dde3ea]" />

            {/* ── Category Name ── */}
            <div>
              <label htmlFor="name" className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Category Name <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <input
                id="name"
                type="text"
                placeholder="e.g. Land Administration"
                {...register("name", {
                  required: "Category name is required",
                  minLength: { value: 2, message: "Minimum 2 characters required" },
                })}
                className={`w-full px-3 py-2.5 text-[13px] bg-white border outline-none transition-all
                  focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10
                  ${errors.name ? "border-red-400 bg-red-50/30" : "border-[#dde3ea]"}`}
              />
              {errors.name ? (
                <p className="text-red-500 text-[11px] mt-1.5 font-medium">{errors.name.message}</p>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1.5">
                  {isEditing
                    ? <>Current slug: <code className="bg-slate-100 px-1 py-0.5 text-slate-600 font-mono text-[10px]">{categoryToEdit?.slug}</code></>
                    : "A URL slug will be auto-generated from the name."}
                </p>
              )}
            </div>

            {/* ── Display Order ── */}
            <div>
              <label htmlFor="sort_order" className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-2">
                Display Order
              </label>
              <input
                id="sort_order"
                type="number"
                min={0}
                {...register("sort_order", { valueAsNumber: true })}
                className="w-full px-3 py-2.5 text-[13px] bg-white border border-[#dde3ea] outline-none transition-all focus:border-[#1a56db] focus:ring-2 focus:ring-[#1a56db]/10"
              />
              <p className="text-[11px] text-slate-400 mt-1.5">
                Lower numbers appear first. Use <code className="bg-slate-100 px-1 text-[10px] font-mono">0</code> for highest priority.
              </p>
            </div>

            <div className="border-t border-[#dde3ea]" />

            {/* ── Visibility Status ── */}
            <div>
              <label className="block text-[11px] font-bold text-[#1a2e44] uppercase tracking-wider mb-3">
                Visibility Status
              </label>
              <div className="border border-[#dde3ea] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 bg-white">
                  <div>
                    <p className="text-[13px] font-semibold text-[#1a2e44]">
                      {isActive ? "Active — Publicly Visible" : "Inactive — Hidden from Public"}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {isActive
                        ? "This category is visible to citizens on the portal."
                        : "This category is hidden from the public portal."}
                    </p>
                  </div>
                  <Switch
                    checked={isActive}
                    onCheckedChange={(v) => setValue("is_active", v)}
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
            </div>

            {/* Edit-mode info note */}
            {isEditing && (
              <div className="flex gap-2.5 p-3.5 bg-[#eef3fb] border border-[#c5d6f0]">
                <Info size={13} className="text-[#1a56db] shrink-0 mt-0.5" />
                <p className="text-[11px] text-[#1a56db] leading-relaxed">
                  Changing the name will not modify the existing URL slug. Contact a system administrator if a slug change is required.
                </p>
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-[#dde3ea] bg-[#f8fafc]">
            <p className="text-[11px] text-slate-400">
              {isEditing ? `Record ID: ${categoryToEdit?.id}` : "New record"}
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
                <Save size={13} />
                {isLoading ? "Saving..." : isEditing ? "Save Changes" : "Create Category"}
              </button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
