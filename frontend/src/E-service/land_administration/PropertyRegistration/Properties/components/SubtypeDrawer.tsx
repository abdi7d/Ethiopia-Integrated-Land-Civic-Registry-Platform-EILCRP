import React from "react";
import { useForm } from "react-hook-form";
import SlideOver from "@/E-service/land_administration/PropertyRegistration/shared/SlideOver";
import type { PropertyCategory } from "@/api/propertyCategories";
import { CheckCircle2, Sparkles, Lock, Pencil } from "lucide-react";

export interface SubtypeFormValues {
  category_id: string;
  code: string;
  name: string;
  description?: string;
  supports_units: boolean;
  generates_residency_ledger: boolean;
  requires_title_deed: boolean;
  verification_workflow: "standard_crosscheck" | "institutional_principal";
  sort_order: string;
  is_active: boolean;
}

interface SubtypeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categories: PropertyCategory[];
  defaultCategoryId?: number | null;
  onSubmit: (values: SubtypeFormValues) => void;
  isPending: boolean;
  defaultValues?: Partial<SubtypeFormValues>;
  isEdit?: boolean;
}

const inputCls =
  "w-full border border-app-muted/60 px-3.5 py-2.5 text-[12.5px] outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 transition-colors bg-white rounded-none font-medium text-app-dark placeholder:text-app-muted/50 placeholder:font-mono";
const labelCls =
  "block text-[11px] font-black uppercase tracking-wider text-app-dark mb-1.5";
const sectionHeadCls =
  "text-[11px] font-black uppercase tracking-wider text-app-dark block mb-3 border-b border-[#edf2f4] pb-1.5";

export default function SubtypeDrawer({
  isOpen,
  onClose,
  categories,
  defaultCategoryId,
  onSubmit,
  isPending,
  defaultValues,
  isEdit = false,
}: SubtypeDrawerProps) {
  const [isCodeEditable, setIsCodeEditable] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SubtypeFormValues>({
    defaultValues: {
      category_id: defaultCategoryId ? String(defaultCategoryId) : "",
      code: "",
      name: "",
      description: "",
      is_active: true,
      supports_units: false,
      generates_residency_ledger: true,
      requires_title_deed: true,
      verification_workflow: "standard_crosscheck",
      sort_order: "0",
      ...defaultValues,
    },
  });

  const enteredCode = watch("code");
  const enteredName = watch("name");

  // Auto-generate subtype code from official name when adding new subtype and not manually unlocked
  React.useEffect(() => {
    if (!isEdit && !isCodeEditable && enteredName) {
      const generatedCode = enteredName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");
      setValue("code", generatedCode, { shouldValidate: true });
    }
  }, [enteredName, isEdit, isCodeEditable, setValue]);

  React.useEffect(() => {
    if (isOpen) {
      const catId =
        defaultValues?.category_id ||
        (defaultCategoryId ? String(defaultCategoryId) : "") ||
        (categories.length > 0 ? String(categories[0].id) : "");

      reset({
        category_id: catId,
        code: defaultValues?.code || "",
        name: defaultValues?.name || "",
        description: defaultValues?.description || "",
        supports_units: defaultValues?.supports_units ?? false,
        generates_residency_ledger: defaultValues?.generates_residency_ledger ?? true,
        requires_title_deed: defaultValues?.requires_title_deed ?? true,
        verification_workflow: defaultValues?.verification_workflow || "standard_crosscheck",
        sort_order: defaultValues?.sort_order || "0",
        is_active: defaultValues?.is_active ?? true,
      });
    }
  }, [isOpen, defaultValues, defaultCategoryId, categories, reset]);

  const handleFormSubmit = (data: SubtypeFormValues) => {
    onSubmit({
      ...data,
      verification_workflow: data.generates_residency_ledger
        ? "standard_crosscheck"
        : "institutional_principal",
    });
  };

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      width="full"
      title={
        <div>
          <div className="text-[14px] font-black uppercase tracking-wide text-app-dark">
            {isEdit ? "Edit Sub-Type" : "Add Property Sub-Type"}
          </div>
          <p className="text-[11px] font-normal text-app-muted normal-case mt-0.5">
            Configure land use sub-types and standalone domain specifications.
          </p>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-bold text-app-muted border border-app-muted/30 hover:bg-slate-50 rounded-none cursor-pointer uppercase tracking-wider"
          >
            Cancel
          </button>
          <button
            form="subtype-drawer-form"
            type="submit"
            disabled={isPending}
            className="px-5 py-2 text-[12px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider disabled:opacity-50 shadow-xs"
          >
            {isPending ? "Saving..." : isEdit ? "Update Sub-Type" : "Create Sub-Type"}
          </button>
        </div>
      }
    >
      <form
        id="subtype-drawer-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="h-full"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">

          {/* ─── LEFT COLUMN: Classification & Identification ─── */}
          <div className="space-y-4">
            <span className={sectionHeadCls}>
              Classification &amp; Sub-Type Identity
            </span>

            {/* Parent Category */}
            <div>
              <label className={labelCls}>
                PARENT CATEGORY <span className="text-app-accent font-black">*</span>
              </label>
              <select
                {...register("category_id", {
                  required: "Parent category is required",
                })}
                className={inputCls}
              >
                <option value="">Select Parent Category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.code})
                  </option>
                ))}
              </select>
              {errors.category_id && (
                <p className="text-[11px] text-app-accent mt-1 font-semibold">
                  {errors.category_id.message}
                </p>
              )}
            </div>

            {/* Official Sub-Type Name */}
            <div>
              <label className={labelCls}>
                SUB-TYPE NAME <span className="text-app-accent font-black">*</span>
              </label>
              <input
                {...register("name", {
                  required: "Sub-type name is required",
                })}
                placeholder="e.g. Private House, Apartment Building, Primary School..."
                className={inputCls}
              />
              {errors.name && (
                <p className="text-[11px] text-app-accent mt-1 font-semibold">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Sub-Type Code (Read-Only by default with Edit toggle) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className={labelCls}>
                  SUB-TYPE CODE <span className="text-app-muted font-normal">(DATABASE IDENTIFIER)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsCodeEditable(!isCodeEditable)}
                  className="text-[10px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {isCodeEditable ? (
                    <>
                      <Lock size={10} /> Lock Code
                    </>
                  ) : (
                    <>
                      <Pencil size={10} /> Edit Code
                    </>
                  )}
                </button>
              </div>
              <div className="relative">
                <input
                  {...register("code", {
                    required: "Sub-type code is required",
                  })}
                  placeholder="auto-generated code..."
                  readOnly={!isCodeEditable}
                  className={`${inputCls} font-mono ${
                    !isCodeEditable
                      ? "bg-slate-100 text-slate-700 cursor-not-allowed select-all"
                      : "bg-white text-app-dark border-app-accent"
                  }`}
                />
                {!isCodeEditable && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded-none border border-slate-300 pointer-events-none">
                    Read-Only
                  </span>
                )}
              </div>
              {errors.code && (
                <p className="text-[11px] text-app-accent mt-1 font-semibold">
                  {errors.code.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className={labelCls}>DESCRIPTION / PURPOSE</label>
              <textarea
                {...register("description")}
                rows={3}
                placeholder="Operational purpose, structural guidelines, or legal classification notes..."
                className={`${inputCls} resize-none`}
              />
            </div>
          </div>

          {/* ─── RIGHT COLUMN: Operational Capabilities ─── */}
          <div className="space-y-4">
            <span className={sectionHeadCls}>
              Operational Capabilities &amp; Governance
            </span>

            {/* Operational Flags */}
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer select-none group p-3 bg-white border border-[#edf2f4] hover:border-app-muted/50 transition-colors">
                <input
                  type="checkbox"
                  id="sub_generates_residency_ledger"
                  {...register("generates_residency_ledger")}
                  className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
                />
                <div>
                  <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                    Generates Citizen Residency Ledger
                  </span>
                  <p className="text-[10.5px] text-app-muted mt-0.5">
                    Establishes official household and resident records in the municipal citizen registry. (Uncheck for commercial, industrial, or institutional properties).
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer select-none group p-3 bg-white border border-[#edf2f4] hover:border-app-muted/50 transition-colors">
                <input
                  type="checkbox"
                  id="sub_requires_title_deed"
                  {...register("requires_title_deed")}
                  className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
                />
                <div>
                  <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                    Requires Title Deed &amp; Ownership Shares
                  </span>
                  <p className="text-[10.5px] text-app-muted mt-0.5">
                    Enforces land holding certificates and 100% share split validation. (Uncheck for government or institutional facilities represented by custodians).
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer select-none group p-3 bg-white border border-[#edf2f4] hover:border-app-muted/50 transition-colors">
                <input
                  type="checkbox"
                  id="sub_supports_units"
                  {...register("supports_units")}
                  className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
                />
                <div>
                  <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                    Supports Multi-Unit Breakdown
                  </span>
                  <p className="text-[10.5px] text-app-muted mt-0.5">
                    Enables unit directories (Apartments, Classrooms, Hospital Wards, Plaza Shops) with unit-level resident/tenancy management.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer select-none group p-3 bg-white border border-[#edf2f4] hover:border-app-muted/50 transition-colors">
                <input
                  type="checkbox"
                  id="sub_is_active"
                  {...register("is_active")}
                  className="accent-app-accent w-4 h-4 mt-0.5 shrink-0"
                />
                <div>
                  <span className="text-[12px] font-bold text-app-dark group-hover:text-app-accent transition-colors block">
                    Active Sub-Type
                  </span>
                  <p className="text-[10.5px] text-app-muted mt-0.5">
                    Available for property registration and schema builder configuration.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>
      </form>
    </SlideOver>
  );
}
