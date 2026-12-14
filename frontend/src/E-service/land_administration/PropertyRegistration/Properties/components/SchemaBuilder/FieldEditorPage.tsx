import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  ChevronLeft,
  Save,
  Plus,
  X,
  Lock,
  Pencil,
  Database,
  Layers,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import { OdaaLoader } from "@/components/common/OdaaLoader";
import {
  FormSection,
  FormGrid,
  FormField,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/common/forms";
import {
  usePropertyTypes,
  usePropertyTypeFields,
  useCreatePropertyTypeField,
  useUpdatePropertyTypeField,
} from "@/hooks/usePropertyCategories";
import { useTrilingual } from "@/store/useLanguageStore";
import { FIELD_TYPES, CHOICE_TYPES, REGEX_PRESETS, type FieldEditorFormValues } from "./FieldEditorModal";

const createEmptyField = (targetGroup?: "property_specs" | "stakeholder_profile"): FieldEditorFormValues => ({
  field_code: "",
  label: "",
  label_am: "",
  label_om: "",
  field_type: "text",
  target_group: targetGroup || "property_specs",
  placeholder: "",
  placeholder_am: "",
  placeholder_om: "",
  help_text: "",
  help_text_am: "",
  help_text_om: "",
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

export default function FieldEditorPage() {
  const { typeId, fieldId } = useParams<{ typeId: string; fieldId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const numericTypeId = typeId ? Number(typeId) : undefined;
  const isEdit = !!fieldId;
  const numericFieldId = fieldId ? Number(fieldId) : undefined;
  const { mode, t } = useTrilingual();

  const initialGroup = (searchParams.get("group") as "property_specs" | "stakeholder_profile") || "property_specs";

  const { data: types = [], isLoading: loadingTypes } = usePropertyTypes();
  const { data: fields = [], isLoading: loadingFields, refetch } = usePropertyTypeFields(numericTypeId);

  const createFieldMut = useCreatePropertyTypeField();
  const updateFieldMut = useUpdatePropertyTypeField();

  const targetType = useMemo(() => {
    if (!numericTypeId) return null;
    return types.find((t) => t.id === numericTypeId) || null;
  }, [types, numericTypeId]);

  const targetField = useMemo(() => {
    if (!numericFieldId || !fields.length) return null;
    return fields.find((f) => f.id === numericFieldId) || null;
  }, [fields, numericFieldId]);

  // Multi-tab field list state for create mode
  const [fieldsList, setFieldsList] = useState<FieldEditorFormValues[]>([createEmptyField(initialGroup)]);
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);
  const [isCodeEditableMap, setIsCodeEditableMap] = useState<Record<number, boolean>>({});
  const [isSubmittingAll, setIsSubmittingAll] = useState(false);

  const isCurrentCodeEditable = isCodeEditableMap[activeTabIdx] ?? false;

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FieldEditorFormValues>({
    defaultValues: fieldsList[0],
  });

  const selectedType = watch("field_type");
  const enteredLabel = watch("label");
  const watchedPattern = watch("text_pattern");
  const [testSampleText, setTestSampleText] = useState("");
  const patternValidation = useMemo(() => {
    if (!watchedPattern || !testSampleText) return null;
    try {
      const reg = new RegExp(watchedPattern);
      return reg.test(testSampleText);
    } catch {
      return "invalid_regex";
    }
  }, [watchedPattern, testSampleText]);

  // Auto-generate field code from label in create mode when not manually unlocked
  useEffect(() => {
    if (!isEdit && !isCurrentCodeEditable && enteredLabel) {
      const generatedCode = enteredLabel
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");
      setValue("field_code", generatedCode, { shouldValidate: true });
    }
  }, [enteredLabel, isEdit, isCurrentCodeEditable, setValue]);

  // Load existing field values on edit
  useEffect(() => {
    if (isEdit && targetField) {
      const opts = Array.isArray(targetField.options)
        ? targetField.options
            .map((o: any) => {
              if (typeof o === "string") return o;
              if (o.label_am || o.label_om) {
                return `${o.value} | ${o.label || o.value} | ${o.label_am || ""} | ${o.label_om || ""}`;
              }
              if (o.label && o.label !== o.value) {
                return `${o.value} | ${o.label}`;
              }
              return o.value;
            })
            .join("\n")
        : "";

      const vr = (targetField as any).validation_rules || {};

      const editData: FieldEditorFormValues = {
        field_code: targetField.field_code || "",
        label: targetField.label || "",
        label_am: targetField.label_am || "",
        label_om: targetField.label_om || "",
        field_type: targetField.field_type || "text",
        target_group: (targetField as any).target_group || "property_specs",
        placeholder: targetField.placeholder || "",
        placeholder_am: targetField.placeholder_am || "",
        placeholder_om: targetField.placeholder_om || "",
        help_text: targetField.help_text || "",
        help_text_am: targetField.help_text_am || "",
        help_text_om: targetField.help_text_om || "",
        is_required: targetField.is_required ?? false,
        is_searchable: targetField.is_searchable ?? false,
        is_public: targetField.is_public ?? true,
        optionsStr: opts,
        num_min: vr.min !== undefined ? String(vr.min) : "",
        num_max: vr.max !== undefined ? String(vr.max) : "",
        num_unit: vr.unit || "",
        text_min_length: vr.min_length !== undefined ? String(vr.min_length) : "",
        text_max_length: vr.max_length !== undefined ? String(vr.max_length) : "",
        text_pattern: vr.pattern || "",
        text_error_message: vr.message || "",
        file_extensions: vr.extensions
          ? Array.isArray(vr.extensions)
            ? vr.extensions.join(", ")
            : vr.extensions
          : "",
        file_max_mb: vr.max_mb !== undefined ? String(vr.max_mb) : "",
      };

      reset(editData);
      setFieldsList([editData]);
    }
  }, [isEdit, targetField, reset]);

  // Sync current form state to active tab before switching
  const syncCurrentTabValues = () => {
    const currentValues = getValues();
    setFieldsList((prev) => {
      const updated = [...prev];
      updated[activeTabIdx] = currentValues;
      return updated;
    });
  };

  const handleSwitchTab = (newIdx: number) => {
    if (newIdx === activeTabIdx) return;
    syncCurrentTabValues();
    setActiveTabIdx(newIdx);
    reset(fieldsList[newIdx]);
  };

  const handleAddAnotherField = () => {
    syncCurrentTabValues();
    const newField = createEmptyField(initialGroup);
    const newIndex = fieldsList.length;
    setFieldsList((prev) => [...prev, newField]);
    setActiveTabIdx(newIndex);
    reset(newField);
    toast.success(t(`Added Field ${newIndex + 1}`, `መስክ ${newIndex + 1} ተጨምሯል`, `Dirreen ${newIndex + 1} dabalameera`));
  };

  const handleRemoveFieldTab = (idxToRemove: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (fieldsList.length <= 1) return;

    syncCurrentTabValues();
    const updated = fieldsList.filter((_, i) => i !== idxToRemove);
    setFieldsList(updated);

    const nextActive = activeTabIdx >= updated.length ? updated.length - 1 : activeTabIdx === idxToRemove ? Math.max(0, idxToRemove - 1) : activeTabIdx;
    setActiveTabIdx(nextActive);
    reset(updated[nextActive]);
  };

  // Helper to compile a single field payload for API submission
  const buildPayloadForField = (values: FieldEditorFormValues) => {
    let options: Array<{ value: string; label: string; label_am?: string | null; label_om?: string | null }> | null = null;
    if (CHOICE_TYPES.includes(values.field_type) && values.optionsStr) {
      options = values.optionsStr
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((opt) => {
          const parts = opt.split("|").map((p) => p.trim());
          return {
            value: parts[0],
            label: parts[1] || parts[0],
            label_am: parts[2] || null,
            label_om: parts[3] || null,
          };
        });
    }

    const validation_rules: Record<string, any> = {};

    if (values.field_type === "number") {
      if (values.num_min !== "" && values.num_min !== undefined)
        validation_rules.min = Number(values.num_min);
      if (values.num_max !== "" && values.num_max !== undefined)
        validation_rules.max = Number(values.num_max);
      if (values.num_unit) validation_rules.unit = values.num_unit;
    }

    if (["text", "textarea", "phone", "email"].includes(values.field_type)) {
      if (values.text_min_length !== "" && values.text_min_length !== undefined)
        validation_rules.min_length = Number(values.text_min_length);
      if (values.text_max_length !== "" && values.text_max_length !== undefined)
        validation_rules.max_length = Number(values.text_max_length);
      if (values.text_pattern) validation_rules.pattern = values.text_pattern;
      if (values.text_error_message) validation_rules.message = values.text_error_message;
    }

    if (["file", "image"].includes(values.field_type)) {
      if (values.file_extensions) {
        validation_rules.extensions = values.file_extensions
          .split(",")
          .map((s) => s.trim().replace(/^\./, ""))
          .filter(Boolean);
      }
      if (values.file_max_mb !== "" && values.file_max_mb !== undefined) {
        validation_rules.max_mb = Number(values.file_max_mb);
      }
    }

    return {
      field_code: values.field_code.trim(),
      label: values.label.trim(),
      label_am: values.label_am?.trim() || null,
      label_om: values.label_om?.trim() || null,
      field_type: values.field_type,
      target_group: values.target_group || "property_specs",
      placeholder: values.placeholder?.trim() || null,
      placeholder_am: values.placeholder_am?.trim() || null,
      placeholder_om: values.placeholder_om?.trim() || null,
      help_text: values.help_text?.trim() || null,
      help_text_am: values.help_text_am?.trim() || null,
      help_text_om: values.help_text_om?.trim() || null,
      is_required: Boolean(values.is_required),
      is_searchable: Boolean(values.is_searchable),
      is_public: Boolean(values.is_public),
      options,
      validation_rules: Object.keys(validation_rules).length > 0 ? validation_rules : null,
    };
  };

  const onSaveAllFields = async () => {
    if (!numericTypeId) return;

    // First, sync current tab values
    const currentValues = getValues();
    const allToValidate = [...fieldsList];
    allToValidate[activeTabIdx] = currentValues;

    // Validate each field in the list
    for (let i = 0; i < allToValidate.length; i++) {
      const f = allToValidate[i];
      if (!f.field_code?.trim()) {
        setActiveTabIdx(i);
        reset(f);
        toast.error(t(`Field #${i + 1} code is required`, `የመስክ #${i + 1} ኮድ ያስፈልጋል`, `Koodiin dirree #${i + 1} barbaachisaadha`));
        return;
      }
      if (!/^[a-z0-9_]+$/.test(f.field_code.trim())) {
        setActiveTabIdx(i);
        reset(f);
        toast.error(t(`Field #${i + 1} code must contain only lowercase letters, numbers, and underscores`, `የመስክ #${i + 1} ኮድ ትናንሽ ፊደላትንና _ ብቻ መያዝ አለበት`, `Koodiin dirree #${i + 1} qubee xixiqqaa fi _ qofa ta'uu qaba`));
        return;
      }
      if (!f.label?.trim()) {
        setActiveTabIdx(i);
        reset(f);
        toast.error(t(`Field #${i + 1} official label is required`, `የመስክ #${i + 1} ስም ያስፈልጋል`, `Moggaasni dirree #${i + 1} barbaachisaadha`));
        return;
      }
    }

    setIsSubmittingAll(true);
    try {
      if (isEdit && numericFieldId) {
        const payload = buildPayloadForField(allToValidate[0]);
        await updateFieldMut.mutateAsync({
          typeId: numericTypeId,
          fieldId: numericFieldId,
          payload,
        });
        toast.success(t(`Custom field '${allToValidate[0].label}' updated successfully`, `የመስክ ውቅር '${allToValidate[0].label}' በተሳካ ሁኔታ ተሻሽሏል`, `Dirreen '${allToValidate[0].label}' milkaa'inaan fooyya'eera`));
      } else {
        // Sequential creation of all defined fields
        for (let i = 0; i < allToValidate.length; i++) {
          const payload = buildPayloadForField(allToValidate[i]);
          await createFieldMut.mutateAsync({
            typeId: numericTypeId,
            payload: {
              ...payload,
              sort_order: fields.length + i + 1,
            },
          });
        }
        toast.success(
          allToValidate.length === 1
            ? t(`Custom field '${allToValidate[0].label}' created successfully`, `አዲስ መስክ '${allToValidate[0].label}' በተሳካ ሁኔታ ተመዝግቧል`, `Dirreen '${allToValidate[0].label}' milkaa'inaan galmaa'eera`)
            : t(`Successfully registered ${allToValidate.length} custom fields!`, `${allToValidate.length} አዳዲስ መስኮች በተሳካ ሁኔታ ተመዝግበዋል!`, `Dirreewwan haaraan ${allToValidate.length} milkaa'inaan galmaa'aniiru!`)
        );
      }
      refetch();
      navigate(`/la/dashboard/configuration/property-types/${numericTypeId}/fields`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || t("Operation failed", "ክንውኑ አልተሳካም", "Hojiin hin milkoofne"));
    } finally {
      setIsSubmittingAll(false);
    }
  };

  if (loadingTypes || (isEdit && loadingFields)) {
    return (
      <div className="flex items-center justify-center min-h-[400px] w-full">
        <OdaaLoader size="sm" message={t("Loading Field Editor...", "የመስኮት አዳካይ እየተጫነ ነው...", "Gulaaltuu Dirree fe'amaa jira...")} />
      </div>
    );
  }

  if (!targetType) {
    return (
      <div className="text-center py-16 border border-dashed border-slate-300 p-8 bg-app-surface">
        <p className="text-[13px] font-black text-app-dark">{t("Property Subtype Not Found", "የይዞታ ዓይነት አልተገኘም", "Gosi Qabeenyaa Hin Argamne")}</p>
        <button
          onClick={() => navigate("/la/dashboard/configuration?tab=property-types")}
          className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-black text-white bg-app-success rounded-none cursor-pointer uppercase"
        >
          <ChevronLeft size={14} /> {t("Back to Property Types", "ወደ ይዞታ ዓይነቶች ተመለስ", "Gara Gosa Qabeenyaatti Deebi'i")}
        </button>
      </div>
    );
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("Dashboard", "ዳሽቦርድ", "Gabaasa"), code: "dash", onClick: () => navigate("/la/dashboard") },
    { label: t("Configuration", "ውቅር", "Qindaa'ina"), code: "config", onClick: () => navigate("/la/dashboard/configuration") },
    { label: t("Property Types", "የይዞታ ዓይነቶች", "Gosa Qabeenyaa"), code: "types", onClick: () => navigate("/la/dashboard/configuration?tab=property-types") },
    { label: mode === "am" && targetType.name_am ? targetType.name_am : mode === "om" && targetType.name_om ? targetType.name_om : targetType.name, code: "target", onClick: () => navigate(`/la/dashboard/configuration/property-types/${numericTypeId}/fields`) },
    { label: t("Manage Fields", "መስኮችን አስተዳድር", "Dirreewwan Bulchi"), code: "fields", onClick: () => navigate(`/la/dashboard/configuration/property-types/${numericTypeId}/fields`) },
    { label: isEdit ? `${t("Edit", "አርትዕ", "Gulaali")} '${targetField?.label || "Field"}'` : t("Add Custom Field(s)", "አዲስ መስኮችን ጨምር", "Dirree Haaraa Dabali"), isLast: true },
  ];

  return (
    <div className="w-full max-w-full space-y-4 pb-20 text-[12px] text-app-dark bg-app-surface">
      {/* ── 1. TOP BREADCRUMB BAR WITH EMERALD BACK BUTTON (PER RULE 7) ── */}
      <div className="w-full py-1 flex items-center justify-between gap-4 bg-transparent flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/la/dashboard/configuration/property-types/${numericTypeId}/fields`)}
            className="flex items-center gap-1 px-3 py-1 text-[11px] font-black text-white bg-app-success hover:bg-app-success-hover transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <ChevronLeft size={13} /> {t("Back to Fields", "ወደ መስኮች ተመለስ", "Gara Dirreetti Deebi'i")}
          </button>
          <Breadcrumb items={breadcrumbs} />
        </div>

        {/* Action Button on Breadcrumb */}
        {!isEdit && (
          <button
            type="button"
            onClick={handleAddAnotherField}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black text-app-dark bg-white border border-slate-300 hover:bg-slate-50 transition-colors rounded-none cursor-pointer uppercase tracking-wider shadow-xs"
          >
            <Plus size={13} className="text-app-accent" /> {t("+ Add Another Field Tab", "+ ሌላ መስክ ጨምር", "+ Dirree Dabalataa")}
          </button>
        )}
      </div>

      {/* ── 2. THIN DARK NAVY HERO BANNER WITH DOTTED MATRIX WORLD MAP (PER RULE 8) ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-xs rounded-none px-6 py-3.5 overflow-hidden">
        {/* Technical Grid Pattern */}
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Dotted Vector World Map Watermark SVG */}
        <svg
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[180px] opacity-40 pointer-events-none text-app-light overflow-visible"
          viewBox="0 0 1000 400"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="fe-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>
            <mask id="fe-world-map-mask">
              <g fill="#ffffff">
                <path d="M 120,40 Q 200,20 300,50 L 320,110 L 260,160 L 230,130 L 190,140 L 150,110 L 100,80 Z" />
                <path d="M 230,165 L 260,175 L 340,220 L 320,330 L 270,360 L 240,280 L 220,210 Z" />
                <path d="M 460,40 L 580,30 L 620,80 L 590,120 L 490,130 L 450,90 Z" />
                <path d="M 450,135 L 590,130 L 640,210 L 580,340 L 520,340 L 470,260 L 440,190 Z" />
                <path d="M 600,30 L 920,20 L 960,120 L 890,200 L 780,210 L 720,150 L 620,130 Z" />
                <path d="M 780,260 L 890,250 L 920,330 L 810,350 Z" />
              </g>
            </mask>
          </defs>
          <rect width="1000" height="400" fill="url(#fe-hex-dots)" mask="url(#fe-world-map-mask)" />
          <g className="text-app-accent" fill="currentColor" opacity="1">
            <circle cx="560" cy="80" r="4" />
            <circle cx="574" cy="80" r="4" />
            <circle cx="588" cy="80" r="4" />
            <circle cx="567" cy="94" r="4" />
            <circle cx="581" cy="94" r="4" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                {targetType.code}
              </span>
              <span className="text-[11px] text-app-light/70 uppercase">
                • {targetType.category?.name || "Subtype Specification"}
              </span>
            </div>
            <h1 className="text-[18px] font-black uppercase tracking-wider text-white mt-0.5">
              {isEdit
                ? `${t("Edit Dynamic Field", "ተለዋዋጭ መስክ አርትዕ", "Dirree Jijjiiramaa Gulaali")} — ${targetField?.label}`
                : `${t("Define Dynamic Intake Fields", "አዳዲስ ተለዋዋጭ መስኮችን ፍጠር", "Dirree Jijjiiramaa Qindeessi")} — ${targetType.name}`}
            </h1>
            <p className="text-[11.5px] text-app-light mt-0.5">
              {t(
                "Configure dynamic input types, multilingual translations, validation constraints & visibility protocols.",
                "ተለዋዋጭ የመስክ ዓይነቶችን፣ የትርጉም ቋንቋዎችን፣ የማረጋገጫ ደንቦችንና የመታያ ፕሮቶኮሎችን ያዋቅሩ።",
                "Gosa dirree jijjiiramaa, hiika afaanota adda addaa, seera mirkaneessaa fi mul'ina qindeessaa."
              )}
            </p>
          </div>

          {!isEdit && (
            <div className="flex items-center gap-2 font-mono text-[11.5px]">
              <Layers size={14} className="text-app-accent" />
              <span className="text-app-light/70">{t("QUEUED FIELDS:", "የተዘጋጁ መስኮች፡", "DIRREEWWAN:")}</span>
              <span className="font-black text-white">{fieldsList.length}</span>
            </div>
          )}
        </div>
      </div>

      {/* ── MULTI-FIELD TAB SELECTOR BAR (CREATE MODE ONLY) ── */}
      {!isEdit && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-300 bg-slate-100 p-1.5 rounded-none no-scrollbar">
          {fieldsList.map((fieldItem, idx) => {
            const isActive = idx === activeTabIdx;
            const displayLabel = idx === activeTabIdx && enteredLabel ? enteredLabel : fieldItem.label || `${t("Field", "መስክ", "Dirree")} #${idx + 1}`;
            const displayType = idx === activeTabIdx && selectedType ? selectedType : fieldItem.field_type;

            return (
              <div
                key={idx}
                onClick={() => handleSwitchTab(idx)}
                className={`group flex items-center gap-2 px-3.5 py-2 text-[11.5px] font-bold uppercase tracking-wider cursor-pointer transition-colors border select-none ${
                  isActive
                    ? "bg-white border-app-dark text-app-dark shadow-xs border-b-2 border-b-app-accent"
                    : "bg-slate-200/80 border-slate-300 text-slate-600 hover:bg-white/80"
                }`}
              >
                <span className="font-mono text-[10px] text-app-muted">#{idx + 1}</span>
                <span className="truncate max-w-[140px]">{displayLabel}</span>
                <span className="text-[9.5px] px-1.5 py-0.2 bg-slate-100 text-slate-600 font-mono lowercase border border-slate-200">
                  {displayType}
                </span>

                {fieldsList.length > 1 && (
                  <button
                    type="button"
                    title={t("Remove this field", "ይህን መስክ ሰርዝ", "Dirree kana haqi")}
                    onClick={(e) => handleRemoveFieldTab(idx, e)}
                    className="ml-1 p-0.5 text-slate-400 hover:text-app-accent hover:bg-slate-200 rounded-none transition-colors"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAddAnotherField}
            className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-app-accent hover:text-white bg-white hover:bg-app-accent border border-dashed border-app-accent/60 transition-colors rounded-none cursor-pointer shrink-0 ml-1"
          >
            <Plus size={13} /> {t("Add Another Field", "ሌላ መስክ አክል", "Dirree Dabalataa")}
          </button>
        </div>
      )}

      {/* ── 3. MAIN FORM STRUCTURE ── */}
      <form onSubmit={handleSubmit(onSaveAllFields)} className="space-y-4">
        {/* Section 1: Field Identity & Type */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection
            title={t("1. FIELD IDENTIFICATION & DATA TYPE", "1. የመስክ መለያ እና የመረጃ ዓይነት", "1. EENYUMMAA DIRREE FI GOSA RAGAA")}
            subtitle={t("Define the field identifier, data type, and multilingual labels.", "የመስኩን መለያ፣ የመረጃ ዓይነት እና የትርጉም ስያሜዎችን ይግለጹ።", "Koodii dirree, gosa ragaa fi moggaasa afaanota adda addaa ibsaa.")}
          />

          {/* Machine Key & Type */}
          <FormGrid cols={2}>
            <FormField
              label={
                <div className="flex items-center justify-between w-full">
                  <span>{t("Field Code (Machine Key)", "የመስክ ኮድ (የስርዓት ቁልፍ)", "Koodii Dirree (Furtuu Sirnaa)")}</span>
                  {!isEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setIsCodeEditableMap((prev) => ({
                          ...prev,
                          [activeTabIdx]: !isCurrentCodeEditable,
                        }))
                      }
                      className="text-[10px] font-bold text-app-accent hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {isCurrentCodeEditable ? (
                        <>
                          <Lock size={10} /> {t("Lock Code", "ቆልፍ", "Cufi")}
                        </>
                      ) : (
                        <>
                          <Pencil size={10} /> {t("Edit Code", "ኮድ አርትዕ", "Koodii Gulaali")}
                        </>
                      )}
                    </button>
                  )}
                </div>
              }
              required
              error={errors.field_code?.message}
              hint={
                !isCurrentCodeEditable && !isEdit
                  ? t("Auto-generated from English label. Click 'Edit Code' to customize.", "ከእንግሊዝኛ ስሙ በራሱ የሚመነጭ። ለማበጀት 'ኮድ አርትዕ'ን ይጫኑ።", "Ofumaan kan maddisiifamu. Gulaaluuf 'Koodii Gulaali' cuqqaasaa.")
                  : t("Unique snake_case identifier used in database and API payloads", "በመረጃ ቋት እና በኤፒአይ ውስጥ የሚያገለግል ልዩ መለያ", "Koodii addaa kuusaa ragaa fi API keessatti tajaajilu")
              }
            >
              <div className="relative">
                <FormInput
                  {...register("field_code", {
                    required: t("Field code is required", "የመስክ ኮድ ያስፈልጋል", "Koodiin dirree barbaachisaadha"),
                    pattern: {
                      value: /^[a-z0-9_]+$/,
                      message: "Only lowercase letters, numbers, and underscores allowed",
                    },
                  })}
                  readOnly={!isCurrentCodeEditable && !isEdit}
                  disabled={isEdit}
                  placeholder="e.g. plot_area_sqm"
                  className={`font-mono transition-colors ${
                    !isCurrentCodeEditable || isEdit
                      ? "bg-slate-100/80 text-app-dark border-slate-300 cursor-not-allowed select-all font-bold"
                      : "bg-white text-app-dark border-app-accent focus:ring-1 focus:ring-app-accent font-bold"
                  }`}
                  isError={!!errors.field_code}
                />
                {(!isCurrentCodeEditable || isEdit) && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded-none border border-slate-300 pointer-events-none">
                    {t("Read-Only", "ተነባቢ ብቻ", "Dubbisuuf Qofa")}
                  </span>
                )}
              </div>
            </FormField>

            <FormField label={t("Input Data Type", "የመረጃ ማስገቢያ ዓይነት", "Gosa Ragaa Galfamu")} required error={errors.field_type?.message}>
              <FormSelect {...register("field_type", { required: t("Please select a field type", "እባክዎ የመስክ ዓይነት ይምረጡ", "Moo gosa dirree filadhaa") })}>
                {FIELD_TYPES.map((tItem) => (
                  <option key={tItem.value} value={tItem.value}>
                    {t(tItem.label, tItem.label, tItem.label)}
                  </option>
                ))}
              </FormSelect>
            </FormField>
          </FormGrid>

          {/* Target Group Selector */}
          <div className="pt-2">
            <FormField label={t("Target Schema Section", "የታለመው የስርዓት ክፍል", "Kutaa Qindaa'inaa")} required>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="p-3 border border-slate-300 flex items-center gap-3 cursor-pointer hover:bg-slate-50 transition-colors select-none rounded-none bg-white">
                  <input
                    type="radio"
                    value="property_specs"
                    {...register("target_group")}
                    className="accent-app-accent w-4 h-4"
                  />
                  <div>
                    <span className="text-[12px] font-black text-app-dark block">
                      {t("Property Physical Specifications", "የይዞታው አካላዊ መመዘኛዎች", "Ulaagaalee Caasaa Qabeenyaa")}
                    </span>
                    <span className="text-[10.5px] text-app-muted block">
                      {t("Building, energy, facilities, floor count, permit info", "የህንፃ፣ የኃይል፣ የመገልገያ፣ የወለል እና የፈቃድ መረጃዎች", "Ragaa gamoo, humna ibsaa, bal'ina fi hayyama")}
                    </span>
                  </div>
                </label>

                <label className="p-3 border border-slate-300 flex items-center gap-3 cursor-pointer hover:bg-slate-50 transition-colors select-none rounded-none bg-white">
                  <input
                    type="radio"
                    value="stakeholder_profile"
                    {...register("target_group")}
                    className="accent-app-accent w-4 h-4"
                  />
                  <div>
                    <span className="text-[12px] font-black text-app-dark block">
                      {t("Citizen / Stakeholder Profile", "የዜጋ / የባለድርሻ መገለጫ", "Eenyummaa Jiraattotaa / Abbootii Qabeenyaa")}
                    </span>
                    <span className="text-[10.5px] text-app-muted block">
                      {t("Commercial TIN, enterprise license, agent authorization", "የንግድ ግብር መለያ፣ የድርጅት ፈቃድ፣ የወኪል ማረጋገጫ", "TIN daldalaa, hayyama daldalaa, waraqaa bakkabuummaa")}
                    </span>
                  </div>
                </label>
              </div>
            </FormField>
          </div>

          {/* Row 2: Multilingual Labels (3 Columns Balanced) */}
          <div className="pt-2">
            <FormGrid cols={3}>
              <FormField
                label={t("Official Label (In English *)", "ዋና መጠሪያ ስም (በእንግሊዝኛ *)", "Moggaasa Dirree (Afaan Ingiliffaatiin *)")}
                required
                error={errors.label?.message}
              >
                <FormInput
                  {...register("label", { required: t("Official label is required", "ዋና መጠሪያ ስም ያስፈልጋል", "Moggaasni dirree barbaachisaadha") })}
                  placeholder="e.g. Solar Capacity (kW)"
                  isError={!!errors.label}
                />
              </FormField>

              <FormField
                label={t("Official Label (In Amharic)", "ዋና መጠሪያ ስም (በአማርኛ)", "Moggaasa Dirree (Afaan Amaariffaatiin)")}
                hint={t("Optional Amharic translation", "አማራጭ የአማርኛ ትርጉም", "Hiika Amaariffaa filannoo")}
              >
                <FormInput
                  {...register("label_am")}
                  placeholder="ምሳሌ፦ የፀሐይ ኃይል መጠን (ኪሎዋት)"
                />
              </FormField>

              <FormField
                label={t("Official Label (In Afaan Oromoo)", "ዋና መጠሪያ ስም (በአፋን ኦሮሞ)", "Moggaasa Dirree (Afaan Oromootiin)")}
                hint={t("Optional Afaan Oromoo translation", "አማራጭ የአፋን ኦሮሞ ትርጉም", "Hiika Afaan Oromoo filannoo")}
              >
                <FormInput
                  {...register("label_om")}
                  placeholder="fkn. Hamma Humna Aduu (kW)"
                />
              </FormField>
            </FormGrid>
          </div>
        </div>

        {/* Section 2: Input Placeholders & Guidance Hints */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection
            title={t("2. PLACEHOLDERS & HELPER HINTS", "2. ገላጭ ፍንጮች እና አጋዥ ማብራሪያዎች", "2. IBSA RAGAA FI DEEGGARSA")}
            subtitle={t("Provide multilingual prompt text and field instructions for registration officers.", "ለምዝገባ ባለሙያዎች ባለብዙ ቋንቋ አጋዥ መመሪያዎችን ያዘጋጁ።", "Qajeelfama hojjettoota galmeetiif afaanota adda addaatiin qopheessaa.")}
          />

          <FormGrid cols={3}>
            <FormField label={t("Placeholder (English)", "ገላጭ ጽሑፍ (በእንግሊዝኛ)", "Ibsa Ragaa (Ingiliffa)")}>
              <FormInput {...register("placeholder")} placeholder="e.g. Enter installed solar capacity..." />
            </FormField>

            <FormField label={t("Placeholder (Amharic)", "ገላጭ ጽሑፍ (በአማርኛ)", "Ibsa Ragaa (Amaariffa)")}>
              <FormInput {...register("placeholder_am")} placeholder="ምሳሌ፦ የተገጠመውን የፀሐይ ኃይል መጠን ያስገቡ..." />
            </FormField>

            <FormField label={t("Placeholder (Afaan Oromoo)", "ገላጭ ጽሑፍ (በአፋን ኦሮሞ)", "Ibsa Ragaa (Afaan Oromoo)")}>
              <FormInput {...register("placeholder_om")} placeholder="fkn. Hamma humna aduu galchaa..." />
            </FormField>
          </FormGrid>

          <FormGrid cols={3}>
            <FormField label={t("Help Text (English)", "የእርዳታ ማስታወሻ (በእንግሊዝኛ)", "Gorsa (Ingiliffa)")}>
              <FormInput {...register("help_text")} placeholder="e.g. Specify maximum peak generation output in kW" />
            </FormField>

            <FormField label={t("Help Text (Amharic)", "የእርዳታ ማስታወሻ (በአማርኛ)", "Gorsa (Amaariffa)")}>
              <FormInput {...register("help_text_am")} placeholder="ምሳሌ፦ ከፍተኛውን የኃይል ማመንጨት መጠን በኪሎዋት ይግለጹ" />
            </FormField>

            <FormField label={t("Help Text (Afaan Oromoo)", "የእርዳታ ማስታወሻ (በአፋን ኦሮሞ)", "Gorsa (Afaan Oromoo)")}>
              <FormInput {...register("help_text_om")} placeholder="fkn. Hamma humna olaanaa kW dhaan ibsaa" />
            </FormField>
          </FormGrid>
        </div>

        {/* Section 3: Choice Options (For Select, Radio, Checkbox) */}
        {CHOICE_TYPES.includes(selectedType) && (
          <div className="space-y-4 bg-white p-5 border border-slate-200">
            <FormSection
              title={t("3. CHOICE OPTIONS CATALOG", "3. የምርጫ አማራጮች ዝርዝር", "3. TARREE FILANNOOWWANII")}
              subtitle={t("Enter one option per line. Format: code | English | Amharic | Afaan Oromoo", "በአንድ መስመር አንድ አማራጭ ያስገቡ። ቅርጸት፦ code | English | አማርኛ | Afaan Oromoo", "Sarara tokkotti filannoo tokko galchaa. Haala: code | English | Amharic | Afaan Oromoo")}
            />

            <FormField
              label={t("Options List (Multiline)", "የአማራጮች ዝርዝር (በየመስመሩ)", "Tarree Filannoowwanii")}
              hint={t("Example: solar | Solar Energy | የፀሐይ ኃይል | Humna Aduu", "ምሳሌ፦ solar | Solar Energy | የፀሐይ ኃይል | Humna Aduu", "fkn. solar | Solar Energy | የፀሐይ ኃይል | Humna Aduu")}
            >
              <FormTextarea
                rows={5}
                {...register("optionsStr")}
                placeholder="grid | National Grid | ብሔራዊ የኤሌክትሪክ መስመር | Sarara Elektiriikii&#10;solar | Solar PV Array | የፀሐይ ኃይል ፓነል | Humna Aduu&#10;generator | Backup Diesel Generator | ተጠባባቂ ጄኔሬተር | Jeneereetara"
                className="font-mono text-[12px]"
              />
            </FormField>
          </div>
        )}

        {/* Section 4: Numerical & Text Validation Constraints */}
        {selectedType === "number" && (
          <div className="space-y-4 bg-white p-5 border border-slate-200">
            <FormSection title={t("4. NUMERICAL VALIDATION LIMITS", "4. የቁጥር ማረጋገጫ ወሰኖች", "4. DAANGAA LAKKAA'INSAA")} />

            <FormGrid cols={3}>
              <FormField label={t("Minimum Value", "ዝቅተኛ ዋጋ", "Gatii Xiqqaa")}>
                <FormInput type="number" {...register("num_min")} placeholder="0" />
              </FormField>

              <FormField label={t("Maximum Value", "ከፍተኛ ዋጋ", "Gatii Guddaa")}>
                <FormInput type="number" {...register("num_max")} placeholder="100000" />
              </FormField>

              <FormField label={t("Measurement Unit Label", "የመለኪያ አሃድ", "Safartuu")}>
                <FormInput {...register("num_unit")} placeholder="e.g. m², kW, kVA, birr, units" />
              </FormField>
            </FormGrid>
          </div>
        )}

        {["text", "textarea", "phone", "email"].includes(selectedType) && (
          <div className="space-y-4 bg-white p-5 border border-slate-200">
            <FormSection title={t("4. TEXT LENGTH & REGEX PATTERNS", "4. የጽሑፍ ርዝመት እና የቅርጸት ደንቦች", "4. DHEERINNA BARREEFFAMAA FI SEERA PATTERN")} />

            <FormGrid cols={3}>
              <FormField label={t("Min Length", "ዝቅተኛ ርዝመት", "Dheerinna Xiqqaa")}>
                <FormInput type="number" {...register("text_min_length")} placeholder="0" />
              </FormField>

              <FormField label={t("Max Length", "ከፍተኛ ርዝመት", "Dheerinna Guddaa")}>
                <FormInput type="number" {...register("text_max_length")} placeholder="255" />
              </FormField>

              <FormField label={t("Custom Error Message", "የስህተት መልእክት", "Ergaa Dogoggoraa")} hint={t("Shown when value does not match regex or length", "ደንቡ ሲጣስ ለተጠቃሚ የሚታይ", "Yeroo seera cabsutti kan mul'atu")}>
                <FormInput {...register("text_error_message")} placeholder="e.g. Field must contain uppercase letters only" />
              </FormField>
            </FormGrid>

            <FormGrid cols={3}>
              <div className="md:col-span-2">
                <FormField label={t("Custom Regex Pattern", "ብጁ የቅርጸት ደንብ (Regex)", "Pattern Regex Dhuunfaa")} hint={t("Standard regular expression (e.g. ^[A-Z]+$)", "መደበኛ የሬጌክስ ደንብ", "Seera Regex idilee")}>
                  <FormInput {...register("text_pattern")} placeholder="e.g. ^[A-Z]+$" className="font-mono" />
                </FormField>
              </div>

              <FormField
                label={t("Live Pattern Tester", "የደንብ ፍተሻ", "Qormaata Pattern")}
                hint={t("Type sample text to test your pattern live", "ደንቡን ለመፈተሽ ናሙና ጽሑፍ ያስገቡ", "Pattern mirkaneessuuf fakkeenya galchaa")}
              >
                <div className="relative flex items-center">
                  <FormInput
                    value={testSampleText}
                    onChange={(e) => setTestSampleText(e.target.value)}
                    placeholder={t("Type sample to test...", "ናሙና እሴት ይሞክሩ...", "Fakkeenyaan qoraa...")}
                    className={
                      patternValidation === true
                        ? "border-emerald-500 bg-emerald-50/20 pr-24 font-mono text-[12px]"
                        : patternValidation === false
                        ? "border-red-500 bg-red-50/20 pr-28 font-mono text-[12px]"
                        : "font-mono text-[12px]"
                    }
                  />
                  {patternValidation === true && (
                    <span className="absolute right-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-600 text-white pointer-events-none">
                      ✓ Matches
                    </span>
                  )}
                  {patternValidation === false && (
                    <span className="absolute right-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white pointer-events-none">
                      ✗ No Match
                    </span>
                  )}
                  {patternValidation === "invalid_regex" && (
                    <span className="absolute right-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-amber-600 text-white pointer-events-none">
                      Syntax Error
                    </span>
                  )}
                </div>
              </FormField>
            </FormGrid>

            {/* Regex Presets */}
            <div className="pt-2 border-t border-slate-200">
              <span className="text-[11px] font-black uppercase text-app-dark block mb-2">
                {t("Quick Regex Pattern Presets:", "ፈጣን የቅርጸት አብነቶች፡", "Qophii Pattern Saffisaa:")}
              </span>
              <div className="flex flex-wrap gap-2">
                {REGEX_PRESETS.filter((p) => p.pattern).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setValue("text_pattern", preset.pattern);
                      setValue("text_error_message", preset.message);
                      toast.success(t(`Applied ${preset.label} preset`, `${preset.label} ተተግብሯል`, `${preset.label} hojii irra ooleera`));
                    }}
                    className="px-2.5 py-1 text-[10.5px] font-mono font-bold bg-white border border-slate-300 hover:border-app-dark text-app-dark rounded-none cursor-pointer shadow-2xs transition-colors"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Section 5: File Upload Rules */}
        {["file", "image"].includes(selectedType) && (
          <div className="space-y-4 bg-white p-5 border border-slate-200">
            <FormSection title={t("4. FILE UPLOAD RULES & SIZE LIMITS", "4. የፋይል ጭነት ደንቦችና የመጠን ወሰኖች", "4. SEERA FAAYILAA FI DAANGAA HAMMAA")} />

            <FormGrid cols={3}>
              <div className="md:col-span-2">
                <FormField
                  label={t("Allowed File Extensions (Comma-separated)", "የተፈቀዱ የፋይል ዓይነቶች (በነጠላ ሰረዝ የተለዩ)", "Gosa Faayilaa Hayyamaman (Komaadhaan adda ba'an)")}
                  hint="e.g. pdf, jpg, png, dwg, dxf"
                >
                  <FormInput {...register("file_extensions")} placeholder="pdf, jpg, png, docx" />
                </FormField>
              </div>

              <FormField
                label={t("Maximum File Size (MB)", "ከፍተኛው የፋይል መጠን (ሜጋባይት)", "Hamma Faayilaa Guddaa (MB)")}
                hint={t("Maximum file size threshold allowed in megabytes", "የተፈቀደው ከፍተኛው የፋይል መጠን በሜጋባይት", "Hamma faayilaa guddaa hayyamame MB dhaan")}
              >
                <FormInput type="number" {...register("file_max_mb")} placeholder="e.g. 15" />
              </FormField>
            </FormGrid>
          </div>
        )}

        {/* Section 6: System & Governance Behavior */}
        <div className="space-y-4 bg-white p-5 border border-slate-200">
          <FormSection title={t("5. GOVERNANCE RULES & CITIZEN VISIBILITY", "5. የአስተዳደር ደንቦችና የዜጎች ተደራሽነት", "5. SEERA BULCHIINSAA FI MUL'INA JIRAATTOTAA")} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex items-start gap-3 p-3.5 border border-slate-300 bg-white hover:bg-slate-50 transition-colors rounded-none cursor-pointer shadow-2xs">
              <input
                type="checkbox"
                {...register("is_required")}
                className="mt-0.5 rounded-none border-slate-400 text-app-dark focus:ring-0 cursor-pointer w-4 h-4"
              />
              <div>
                <span className="text-[12px] font-black text-app-dark block">{t("Mandatory Field", "አስገዳጅ መስክ", "Dirree Dirqamaa")}</span>
                <span className="text-[10.5px] text-app-muted">
                  {t("Cannot be left blank during registration", "በምዝገባ ወቅት ባዶ ሊሆን አይችልም", "Yeroo galmee duwwaa ta'uu hin danda'u")}
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 border border-slate-300 bg-white hover:bg-slate-50 transition-colors rounded-none cursor-pointer shadow-2xs">
              <input
                type="checkbox"
                {...register("is_searchable")}
                className="mt-0.5 rounded-none border-slate-400 text-app-dark focus:ring-0 cursor-pointer w-4 h-4"
              />
              <div>
                <span className="text-[12px] font-black text-app-dark block">{t("Searchable & Filterable", "ሊፈለግና ሊጣራ የሚችል", "Barbaadamaa fi Calalmaa")}</span>
                <span className="text-[10.5px] text-app-muted">
                  {t("Included in cadastre search filters and column lists", "በካዳስተር ፍለጋ እና በሰንጠረዥ ዝርዝሮች ውስጥ ይካተታል", "Calaltuu barbaacha fi tarree gabatee keessatti kan dabalamu")}
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 border border-slate-300 bg-white hover:bg-slate-50 transition-colors rounded-none cursor-pointer shadow-2xs">
              <input
                type="checkbox"
                {...register("is_public")}
                className="mt-0.5 rounded-none border-slate-400 text-app-dark focus:ring-0 cursor-pointer w-4 h-4"
              />
              <div>
                <span className="text-[12px] font-black text-app-dark block">{t("Public Citizen Portal", "የዜጎች ይፋዊ መግቢያ", "Poortaalii Jiraattotaa")}</span>
                <span className="text-[10.5px] text-app-muted">
                  {t("Visible to public viewers & QR verification scans", "ለህዝብ እይታ እና ለQR ማረጋገጫ ቅኝቶች ክፍት ነው", "Mul'ata uummataa fi sakatta'iinsa QR tiif banaa kan ta'e")}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Section 7: Fixed Save Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-300 px-6 py-3 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11.5px] text-app-muted">
            <Database size={14} className="text-app-accent" />
            <span>{t("Target Subtype Schema:", "የታለመው ንዑስ ዓይነት ውቅር፡", "Waliigala Qindaa'ina Gosa Qabeenyaa:")}</span>
            <span className="font-mono font-black text-app-dark">
              {mode === "am" && targetType.name_am ? targetType.name_am : mode === "om" && targetType.name_om ? targetType.name_om : targetType.name}
            </span>
            {!isEdit && (
              <span className="ml-2 font-mono text-[11px] font-bold text-app-accent">
                • {t(`Tab ${activeTabIdx + 1} of ${fieldsList.length}`, `መስክ ${activeTabIdx + 1} ከ ${fieldsList.length}`, `Dirree ${activeTabIdx + 1} / ${fieldsList.length}`)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {!isEdit && (
              <button
                type="button"
                onClick={handleAddAnotherField}
                className="flex items-center gap-1.5 px-4 py-2 text-[11.5px] font-black uppercase tracking-wider text-app-dark bg-white border border-slate-300 hover:bg-slate-50 transition-colors rounded-none cursor-pointer shadow-xs"
              >
                <Plus size={13} className="text-app-accent" /> {t("Add Another Field", "ሌላ መስክ ጨምር", "Dirree Dabalataa")}
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate(`/la/dashboard/configuration/property-types/${numericTypeId}/fields`)}
              className="px-4 py-2 text-[11.5px] font-black uppercase tracking-wider text-app-dark bg-white border border-slate-300 hover:bg-slate-50 transition-colors rounded-none cursor-pointer shadow-xs"
            >
              {t("Cancel", "ሰርዝ", "Haqi")}
            </button>

            <button
              type="submit"
              disabled={isSubmittingAll}
              className="flex items-center gap-1.5 px-6 py-2 text-[11.5px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Save size={14} />
              <span>
                {isSubmittingAll
                  ? t("Saving Fields...", "በማስቀመጥ ላይ...", "Olkaa'amaa jira...")
                  : isEdit
                  ? t("Update Custom Field", "መስኩን አሻሽል", "Dirree Fooyyessi")
                  : fieldsList.length > 1
                  ? t(`Save All ${fieldsList.length} Fields`, `ሁሉንም ${fieldsList.length} መስኮች መዝግብ`, `Dirreewwan Hunda (${fieldsList.length}) Galmeessi`)
                  : t("Save Custom Field", "መስኩን መዝግብ", "Dirree Galmeessi")}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
