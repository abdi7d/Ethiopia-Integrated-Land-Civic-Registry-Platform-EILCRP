import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { X, Check, Lock, Pencil } from "lucide-react";
import type { PropertyTypeFieldDef } from "@/api/propertyCategories";

export const FIELD_TYPES = [
  { value: "text",        label: "Text" },
  { value: "textarea",    label: "Textarea" },
  { value: "number",      label: "Number" },
  { value: "boolean",     label: "Boolean (Yes/No)" },
  { value: "select",      label: "Select (single)" },
  { value: "multiselect", label: "Multi-select" },
  { value: "radio",       label: "Radio buttons" },
  { value: "checkbox",    label: "Checkboxes" },
  { value: "date",        label: "Date" },
  { value: "phone",       label: "Phone Number" },
  { value: "email",       label: "Email Address" },
  { value: "gps",         label: "GPS / Cadastral Coordinate" },
  { value: "file",        label: "File Upload (.pdf, etc.)" },
  { value: "image",       label: "Image Upload (.jpg, .png)" },
];

export const CHOICE_TYPES = ["select", "multiselect", "radio", "checkbox"];

export const REGEX_PRESETS = [
  { label: "-- Select Common Preset Mask --", pattern: "", message: "" },
  { label: "Uppercase Letters Only (A-Z)", pattern: "^[A-Z]+$", message: "Field must contain uppercase letters only" },
  { label: "Lowercase Letters Only (a-z)", pattern: "^[a-z]+$", message: "Field must contain lowercase letters only" },
  { label: "Letters & Spaces Only (Name / Text)", pattern: "^[a-zA-Z\\s]+$", message: "Field must contain letters and spaces only" },
  { label: "Numbers Only (Digits)", pattern: "^\\d+$", message: "Field must contain digits only" },
  { label: "Decimal / Numeric Amount", pattern: "^\\d+(\\.\\d+)?$", message: "Field must be a valid positive number or decimal" },
  { label: "Alphanumeric (Letters & Numbers)", pattern: "^[a-zA-Z0-9]+$", message: "Field must contain letters and numbers only" },
  { label: "Ethiopian Phone (+2519... / 09...)", pattern: "^(\\+251|0)[79]\\d{8}$", message: "Must be a valid Ethiopian phone number (+251911223344 or 0911223344)" },
  { label: "Email Address", pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", message: "Must be a valid email address (e.g. name@domain.com)" },
  { label: "National ID / Fayda (12 Digits)", pattern: "^\\d{12}$", message: "Fayda National ID must be exactly 12 digits" },
  { label: "Cadastre UPI / Plot Code", pattern: "^[A-Z0-9]{2,6}-[A-Z0-9]{2,6}-[0-9]{2,6}$", message: "Must follow parcel UPI pattern (e.g. GEL-BL01-0042)" },
  { label: "Meter / Permit Code (e.g. ABC-1234)", pattern: "^[A-Z]{2,4}-\\d{3,6}$", message: "Must follow code format like ABC-1234" },
  { label: "GPS Coordinates (Lat, Long)", pattern: "^-?\\d+(\\.\\d+)?\\s*,\\s*-?\\d+(\\.\\d+)?$", message: "Must be valid GPS coordinates e.g. 8.9806, 38.7578" },
  { label: "URL / Web Link", pattern: "^https?:\\/\\/.+", message: "Must be a valid URL starting with http:// or https://" },
];

export interface FieldEditorFormValues {
  field_code: string;
  label: string;
  label_am?: string;
  label_om?: string;
  field_type: string;
  target_group?: "property_specs" | "stakeholder_profile";
  placeholder?: string;
  placeholder_am?: string;
  placeholder_om?: string;
  help_text?: string;
  help_text_am?: string;
  help_text_om?: string;
  is_required: boolean;
  is_searchable: boolean;
  is_public: boolean;
  optionsStr?: string;
  // Validation Rules
  num_min?: string;
  num_max?: string;
  num_unit?: string;
  text_min_length?: string;
  text_max_length?: string;
  text_pattern?: string;
  text_error_message?: string;
  file_extensions?: string;
  file_max_mb?: string;
}

interface FieldEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: any) => void;
  isPending: boolean;
  initialField?: PropertyTypeFieldDef | null;
  existingFields?: PropertyTypeFieldDef[];
}

const inputCls = "w-full border border-app-muted/60 px-3.5 py-2.5 text-[12.5px] outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent/20 transition-colors bg-white rounded-none font-medium text-app-dark placeholder:text-app-muted/50 placeholder:font-mono";
const labelCls = "block text-[11px] font-black uppercase tracking-wider text-app-dark mb-1.5";

export default function FieldEditorModal({
  isOpen,
  onClose,
  onSubmit,
  isPending,
  initialField,
}: FieldEditorModalProps) {
  const isEdit = !!initialField;
  const [isCodeEditable, setIsCodeEditable] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FieldEditorFormValues>({
    defaultValues: {
      field_code: "",
      label: "",
      field_type: "text",
      is_required: false,
      is_searchable: false,
      is_public: true,
      optionsStr: "",
    },
  });

  const selectedType = watch("field_type");
  const enteredLabel = watch("label");
  const modalWatchedPattern = watch("text_pattern");
  const [modalTestText, setModalTestText] = React.useState("");
  const modalPatternStatus = React.useMemo(() => {
    if (!modalWatchedPattern || !modalTestText) return null;
    try {
      const reg = new RegExp(modalWatchedPattern);
      return reg.test(modalTestText);
    } catch {
      return "invalid_regex";
    }
  }, [modalWatchedPattern, modalTestText]);

  // Auto-generate field_code from label when creating and not manually unlocked
  React.useEffect(() => {
    if (!isEdit && !isCodeEditable && enteredLabel) {
      const generatedCode = enteredLabel
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");
      setValue("field_code", generatedCode, { shouldValidate: true });
    }
  }, [enteredLabel, isEdit, isCodeEditable, setValue]);

  React.useEffect(() => {
    if (isOpen) {
      setIsCodeEditable(false);
    }
    if (isOpen && initialField) {
      const opts = Array.isArray(initialField.options)
        ? initialField.options.map((o: any) => (typeof o === "string" ? o : o.label || o.value)).join("\n")
        : "";

      const vr = (initialField as any).validation_rules || {};

      reset({
        field_code: initialField.field_code || "",
        label: initialField.label || "",
        field_type: initialField.field_type || "text",
        placeholder: initialField.placeholder || "",
        help_text: initialField.help_text || "",
        is_required: initialField.is_required ?? false,
        is_searchable: initialField.is_searchable ?? false,
        is_public: initialField.is_public ?? true,
        optionsStr: opts,
        num_min: vr.min !== undefined ? String(vr.min) : "",
        num_max: vr.max !== undefined ? String(vr.max) : "",
        num_unit: vr.unit || "",
        text_min_length: vr.min_length !== undefined ? String(vr.min_length) : "",
        text_max_length: vr.max_length !== undefined ? String(vr.max_length) : "",
        text_pattern: vr.pattern || "",
        text_error_message: vr.message || "",
        file_extensions: vr.extensions ? (Array.isArray(vr.extensions) ? vr.extensions.join(", ") : vr.extensions) : "",
        file_max_mb: vr.max_mb !== undefined ? String(vr.max_mb) : "",
      });
    } else if (isOpen) {
      reset({
        field_code: "",
        label: "",
        field_type: "text",
        placeholder: "",
        help_text: "",
        is_required: false,
        is_searchable: false,
        is_public: true,
        optionsStr: "",
        num_min: "",
        num_max: "",
        num_unit: "",
        text_min_length: "",
        text_max_length: "",
        text_pattern: "",
        text_error_message: "",
        file_extensions: "",
        file_max_mb: "",
      });
    }
  }, [isOpen, initialField, reset]);

  if (!isOpen) return null;

  const handleFormSubmit = (v: FieldEditorFormValues) => {
    // Build options
    const options = CHOICE_TYPES.includes(v.field_type) && v.optionsStr
      ? v.optionsStr
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((opt) => ({ value: opt, label: opt }))
      : undefined;

    // Build validation rules dictionary
    const validation_rules: Record<string, any> = {};
    if (v.field_type === "number") {
      if (v.num_min !== "") validation_rules.min = Number(v.num_min);
      if (v.num_max !== "") validation_rules.max = Number(v.num_max);
      if (v.num_unit) validation_rules.unit = v.num_unit;
    } else if (v.field_type === "text" || v.field_type === "textarea") {
      if (v.text_min_length !== "") validation_rules.min_length = Number(v.text_min_length);
      if (v.text_max_length !== "") validation_rules.max_length = Number(v.text_max_length);
      if (v.text_pattern) validation_rules.pattern = v.text_pattern;
      if (v.text_error_message) validation_rules.message = v.text_error_message;
    } else if (v.field_type === "file" || v.field_type === "image") {
      if (v.file_extensions) {
        validation_rules.extensions = v.file_extensions.split(",").map((s) => s.trim().replace(/^\./, "")).filter(Boolean);
      }
      if (v.file_max_mb !== "") validation_rules.max_mb = Number(v.file_max_mb);
    }

    onSubmit({
      field_code: v.field_code,
      label: v.label,
      field_type: v.field_type,
      placeholder: v.placeholder || null,
      help_text: v.help_text || null,
      is_required: v.is_required,
      is_searchable: v.is_searchable,
      is_public: v.is_public,
      options,
      validation_rules: Object.keys(validation_rules).length > 0 ? validation_rules : null,
    });
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-app-muted/40 w-full max-w-3xl shadow-2xl rounded-none flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#edf2f4] bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-black uppercase tracking-wide text-app-dark">
              {isEdit ? "Edit Dynamic Field Configuration" : "Add Dynamic Intake Field"}
            </h3>
            <p className="text-[11px] text-app-muted font-semibold mt-0.5">
              Define field properties, widget type, and validation rules.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-app-muted hover:text-app-dark cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Section 1: Core Field Identity (3 Columns Balanced) */}
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-app-dark block mb-3 border-b border-[#edf2f4] pb-1">
              1. Field Identification & Type
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-black uppercase tracking-wider text-app-dark">
                    FIELD KEY CODE <span className="text-app-accent font-black">*</span>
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
                    {...register("field_code", { required: "Field code is required" })}
                    placeholder="enter field code (e.g. permit_no)..."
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
                {errors.field_code && <p className="text-[10.5px] text-app-accent mt-1 font-semibold">{errors.field_code.message}</p>}
              </div>

              <div>
                <label className={labelCls}>
                  OFFICIAL LABEL <span className="text-app-accent font-black">*</span>
                </label>
                <input
                  {...register("label", { required: "Label is required" })}
                  placeholder="enter field label..."
                  className={inputCls}
                />
                {errors.label && <p className="text-[10.5px] text-app-accent mt-1 font-semibold">{errors.label.message}</p>}
              </div>

              <div>
                <label className={labelCls}>
                  WIDGET TYPE <span className="text-app-accent font-black">*</span>
                </label>
                <select {...register("field_type")} className={inputCls}>
                  {FIELD_TYPES.map((ft) => (
                    <option key={ft.value} value={ft.value}>
                      {ft.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 pt-2">
                <label className={labelCls}>
                  TARGET FIELD GROUP <span className="text-app-accent font-black">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="p-3 border border-app-muted/40 flex items-center gap-3 cursor-pointer hover:bg-slate-50 transition-colors select-none">
                    <input
                      type="radio"
                      value="property_specs"
                      {...register("target_group")}
                      defaultChecked
                      className="accent-app-accent"
                    />
                    <div>
                      <span className="text-[12px] font-black text-app-dark block">Property Physical Specifications</span>
                      <span className="text-[10px] text-app-muted block">Building, Energy, Facilities, Permit specs</span>
                    </div>
                  </label>

                  <label className="p-3 border border-app-muted/40 flex items-center gap-3 cursor-pointer hover:bg-slate-50 transition-colors select-none">
                    <input
                      type="radio"
                      value="stakeholder_profile"
                      {...register("target_group")}
                      className="accent-app-accent"
                    />
                    <div>
                      <span className="text-[12px] font-black text-app-dark block">Stakeholder &amp; Owner Profile</span>
                      <span className="text-[10px] text-app-muted block">Owner identity, Employer, Kin contact, Docs</span>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Input Placeholder & Help Text (3 Columns Balanced) */}
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-app-dark block mb-3 border-b border-[#edf2f4] pb-1">
              2. UI Guidance & Toggles
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className={labelCls}>PLACEHOLDER HINT</label>
                <input
                  {...register("placeholder")}
                  placeholder="enter placeholder guidance hint..."
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>HELP TEXT / TOOLTIP</label>
                <input
                  {...register("help_text")}
                  placeholder="enter tooltip guidance..."
                  className={inputCls}
                />
              </div>
            </div>

            {/* Checkbox Toggles (3 Columns Balanced) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 mt-2 border-t border-[#edf2f4]">
              <label className="flex items-center gap-2 text-[12px] font-bold text-app-dark cursor-pointer">
                <input type="checkbox" {...register("is_required")} className="accent-app-accent w-4 h-4" />
                <span>Required Field</span>
              </label>

              <label className="flex items-center gap-2 text-[12px] font-bold text-app-dark cursor-pointer">
                <input type="checkbox" {...register("is_searchable")} className="accent-app-accent w-4 h-4" />
                <span>Searchable in Registry</span>
              </label>

              <label className="flex items-center gap-2 text-[12px] font-bold text-app-dark cursor-pointer">
                <input type="checkbox" {...register("is_public")} className="accent-app-accent w-4 h-4" />
                <span>Public / Portal Visible</span>
              </label>
            </div>
          </div>

          {/* Section 3: Options (If Choice Type) */}
          {CHOICE_TYPES.includes(selectedType) && (
            <div className="p-4 bg-slate-50 border border-[#cbd5e1]">
              <label className={labelCls}>
                DROPDOWN OPTIONS (ONE PER LINE) <span className="text-app-accent font-black">*</span>
              </label>
              <textarea
                {...register("optionsStr")}
                placeholder="Option A&#10;Option B&#10;Option C"
                rows={3}
                className={inputCls}
              />
              <p className="text-[10px] text-app-muted mt-1">Each line represents a selectable choice item in the form.</p>
            </div>
          )}

          {/* Section 4: Dynamic Validation Constraints (3 Columns Balanced) */}
          <div className="p-4 bg-slate-50 border border-[#cbd5e1] space-y-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-app-dark block border-b border-[#cbd5e1] pb-1">
              3. Dynamic Validation Constraints
            </span>

            {/* Numeric Constraints (3 Columns) */}
            {selectedType === "number" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>MINIMUM VALUE</label>
                  <input type="number" step="any" {...register("num_min")} placeholder="enter min value (e.g. 0)..." className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>MAXIMUM VALUE</label>
                  <input type="number" step="any" {...register("num_max")} placeholder="enter max value (e.g. 100000)..." className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>UNIT SUFFIX (DISPLAY)</label>
                  <input {...register("num_unit")} placeholder="enter unit (e.g. m², Floors, ETB)..." className={inputCls} />
                </div>
              </div>
            )}

            {/* Text & Textarea Constraints (3 Columns) */}
            {(selectedType === "text" || selectedType === "textarea" || selectedType === "phone" || selectedType === "email") && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>MIN LENGTH</label>
                    <input type="number" {...register("text_min_length")} placeholder="e.g. 3" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>MAX LENGTH</label>
                    <input type="number" {...register("text_max_length")} placeholder="e.g. 100" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>VALIDATION MASK PRESET</label>
                    <select
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        if (idx > 0 && REGEX_PRESETS[idx]) {
                          setValue("text_pattern", REGEX_PRESETS[idx].pattern);
                          setValue("text_error_message", REGEX_PRESETS[idx].message);
                        }
                      }}
                      className={inputCls}
                    >
                      {REGEX_PRESETS.map((p, idx) => (
                        <option key={idx} value={idx}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>REGEX PATTERN MASK</label>
                    <input {...register("text_pattern")} placeholder="e.g. ^[A-Z0-9-]+$" className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className={labelCls}>CUSTOM ERROR MESSAGE</label>
                    <input {...register("text_error_message")} placeholder="e.g. Format must follow ABC-1234" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>LIVE PATTERN TESTER</label>
                    <div className="relative flex items-center">
                      <input
                        value={modalTestText}
                        onChange={(e) => setModalTestText(e.target.value)}
                        placeholder="test value..."
                        className={`${inputCls} font-mono text-[11px] ${
                          modalPatternStatus === true
                            ? "border-emerald-500 bg-emerald-50/20 pr-16"
                            : modalPatternStatus === false
                            ? "border-red-500 bg-red-50/20 pr-16"
                            : ""
                        }`}
                      />
                      {modalPatternStatus === true && (
                        <span className="absolute right-1.5 px-1.5 py-0.5 text-[9px] font-bold uppercase bg-emerald-600 text-white pointer-events-none">
                          ✓ Match
                        </span>
                      )}
                      {modalPatternStatus === false && (
                        <span className="absolute right-1.5 px-1.5 py-0.5 text-[9px] font-bold uppercase bg-red-600 text-white pointer-events-none">
                          ✗ Fail
                        </span>
                      )}
                      {modalPatternStatus === "invalid_regex" && (
                        <span className="absolute right-1.5 px-1.5 py-0.5 text-[9px] font-bold uppercase bg-amber-600 text-white pointer-events-none">
                          Error
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* File & Image Constraints (3 Columns) */}
            {(selectedType === "file" || selectedType === "image") && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className={labelCls}>ALLOWED FILE EXTENSIONS</label>
                  <input {...register("file_extensions")} placeholder="enter extensions (e.g. pdf, jpg, png, dwg)..." className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>MAX FILE SIZE (MB)</label>
                  <input type="number" {...register("file_max_mb")} placeholder="enter max MB (e.g. 10)..." className={inputCls} />
                </div>
              </div>
            )}

            {/* Fallback for Types without Specific Constraints */}
            {!["number", "text", "textarea", "file", "image"].includes(selectedType) && (
              <p className="text-[11.5px] text-app-muted italic">Standard validation applied based on input type.</p>
            )}
          </div>

          {/* Modal Footer Actions */}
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
              className="flex items-center gap-1.5 px-5 py-2 text-[12px] font-black text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider disabled:opacity-50"
            >
              <Check size={13} />
              {isPending ? "Saving Field..." : isEdit ? "Update Field" : "Add Field to Sub-Type"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
