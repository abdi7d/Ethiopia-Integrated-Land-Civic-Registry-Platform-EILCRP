import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Lock, Pencil } from "lucide-react";
import SlideOver from "@/E-service/land_administration/PropertyRegistration/shared/SlideOver";

export interface CategoryFormValues {
  code: string;
  name: string;
  sort_order: string;
  is_active: boolean;
}

interface CategoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: CategoryFormValues) => void;
  isPending: boolean;
  defaultValues?: Partial<CategoryFormValues>;
  isEdit?: boolean;
}

const inputCls = "w-full border border-app-muted/60 px-3.5 py-2.5 text-[12.5px] outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 transition-colors bg-white rounded-none font-medium text-app-dark placeholder:text-app-muted/50 placeholder:font-mono";
const labelCls = "block text-[11px] font-black uppercase tracking-wider text-app-dark mb-1.5";

export default function CategoryDrawer({
  isOpen,
  onClose,
  onSubmit,
  isPending,
  defaultValues,
  isEdit = false,
}: CategoryDrawerProps) {
  const [isCodeEditable, setIsCodeEditable] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    defaultValues: {
      code: "",
      name: "",
      is_active: true,
      sort_order: "0",
      ...defaultValues,
    },
  });

  const nameValue = watch("name");

  // Auto-generate category code from name when adding and not manually edited
  React.useEffect(() => {
    if (!isEdit && !isCodeEditable && nameValue) {
      const generatedCode = nameValue
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");
      setValue("code", generatedCode, { shouldValidate: true });
    }
  }, [nameValue, isEdit, isCodeEditable, setValue]);

  React.useEffect(() => {
    if (isOpen) {
      setIsCodeEditable(false);
      reset({
        code: defaultValues?.code || "",
        name: defaultValues?.name || "",
        sort_order: defaultValues?.sort_order || "0",
        is_active: defaultValues?.is_active ?? true,
      });
    }
  }, [isOpen, defaultValues, reset]);

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      width="md"
      title={
        <div>
          <div className="text-[14px] font-black uppercase tracking-wide text-app-dark">
            {isEdit ? "Edit Category" : "Add Property Category"}
          </div>
          <p className="text-[11px] font-normal text-app-muted normal-case mt-0.5">
            Configure dynamic top-level land use category classification.
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Category Name */}
        <div>
          <label className={labelCls}>
            CATEGORY NAME <span className="text-app-accent font-black">*</span>
          </label>
          <input
            {...register("name", { required: "Category name is required" })}
            placeholder="e.g. Residential, Commercial, Industrial..."
            className={inputCls}
          />
          {errors.name && <p className="text-[11px] text-app-accent mt-1 font-semibold">{errors.name.message}</p>}
        </div>

        {/* Auto-generated Category Code */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-app-dark">
              CATEGORY CODE <span className="text-app-muted font-normal">(AUTO-GENERATED)</span>
            </label>
            {!isEdit && (
              <button
                type="button"
                onClick={() => setIsCodeEditable(!isCodeEditable)}
                className="text-[10.5px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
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
            )}
          </div>
          <div className="relative">
            <input
              {...register("code", { required: "Category code is required" })}
              placeholder="auto-generated..."
              readOnly={!isCodeEditable && !isEdit}
              disabled={isEdit}
              className={`${inputCls} font-mono ${
                !isCodeEditable || isEdit
                  ? "bg-slate-100/80 text-app-dark cursor-not-allowed select-all"
                  : "bg-white text-app-dark border-app-accent"
              }`}
            />
            {(!isCodeEditable || isEdit) && (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded-none border border-slate-300 pointer-events-none">
                Read-Only
              </span>
            )}
          </div>
          {errors.code && <p className="text-[11px] text-app-accent mt-1 font-semibold">{errors.code.message}</p>}
        </div>

        {/* Row 3: Active Toggle */}
        <div className="flex items-center gap-2 pt-2 border-t border-[#edf2f4]">
          <input
            type="checkbox"
            id="cat_is_active"
            {...register("is_active")}
            className="accent-app-accent w-4 h-4"
          />
          <label htmlFor="cat_is_active" className="text-[12px] font-bold text-app-dark cursor-pointer">
            Active Category (Available in Property Registration)
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#edf2f4]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-bold text-app-muted border border-app-muted/30 hover:bg-slate-50 rounded-none cursor-pointer uppercase tracking-wider"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2 text-[12px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider disabled:opacity-50"
          >
            {isPending ? "Saving..." : isEdit ? "Update Category" : "Create Category"}
          </button>
        </div>
      </form>
    </SlideOver>
  );
}
