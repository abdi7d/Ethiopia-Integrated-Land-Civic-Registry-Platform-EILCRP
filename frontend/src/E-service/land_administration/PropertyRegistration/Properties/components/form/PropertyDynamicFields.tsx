import * as React from "react";
import type { PropertyTypeFieldDef } from "@/api/propertyCategories";
import {
  FormField,
  FormGrid,
  FormInput,
  FormSelect,
  FormTextarea,
  FormSection,
} from "@/components/common/forms";
import { useTrilingual } from "@/store/useLanguageStore";

export interface DynamicFieldInputProps {
  field: PropertyTypeFieldDef;
  value: unknown;
  onChange: (val: unknown) => void;
  error?: string;
}

export function DynamicFieldInput({ field, value, onChange, error: externalError }: DynamicFieldInputProps) {
  const { mode, t } = useTrilingual();
  const [internalError, setInternalError] = React.useState<string | null>(null);

  const validateValue = React.useCallback((val: unknown) => {
    const rules = (field.validation_rules as Record<string, any>) || {};
    const str = String(val ?? "").trim();

    if (field.is_required && (!str || (Array.isArray(val) && val.length === 0))) {
      return `${field.label} is required`;
    }

    if (!str) return null;

    if (rules.min_length !== undefined && str.length < Number(rules.min_length)) {
      return rules.message || `${field.label} must be at least ${rules.min_length} characters`;
    }

    if (rules.max_length !== undefined && str.length > Number(rules.max_length)) {
      return rules.message || `${field.label} cannot exceed ${rules.max_length} characters`;
    }

    if (rules.pattern) {
      try {
        const regex = new RegExp(rules.pattern);
        if (!regex.test(str)) {
          return rules.message || `${field.label} format is invalid`;
        }
      } catch (e) {
        console.error("Invalid regex pattern on field:", field.field_code, rules.pattern);
      }
    }

    if (field.field_type === "number") {
      const num = Number(str);
      if (isNaN(num)) return `${field.label} must be a number`;
      if (rules.min !== undefined && num < Number(rules.min)) {
        return rules.message || `${field.label} must be at least ${rules.min}`;
      }
      if (rules.max !== undefined && num > Number(rules.max)) {
        return rules.message || `${field.label} cannot exceed ${rules.max}`;
      }
    }

    if (field.field_type === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(str)) {
        return rules.message || "Must be a valid email address (e.g. name@domain.com)";
      }
    }

    return null;
  }, [field]);

  const handleChange = (newVal: unknown) => {
    onChange(newVal);
    if (internalError || externalError) {
      setInternalError(validateValue(newVal));
    }
  };

  const handleBlur = () => {
    setInternalError(validateValue(value));
  };

  const activeError = externalError || internalError || undefined;

  const displayLabel = React.useMemo(() => {
    if (mode === "am" && field.label_am) return field.label_am;
    if (mode === "om" && field.label_om) return field.label_om;
    if (mode === "en_am" && field.label_am) return `${field.label} (${field.label_am})`;
    if (mode === "en_om" && field.label_om) return `${field.label} (${field.label_om})`;
    return field.label;
  }, [field.label, field.label_am, field.label_om, mode]);

  const displayPlaceholder = React.useMemo(() => {
    if (mode === "am" && field.placeholder_am) return field.placeholder_am;
    if (mode === "om" && field.placeholder_om) return field.placeholder_om;
    return field.placeholder ?? `${t("Enter", "ያስገቡ", "Galchaa")} ${displayLabel.toLowerCase()}...`;
  }, [field.placeholder, field.placeholder_am, field.placeholder_om, displayLabel, mode, t]);

  const displayHelp = React.useMemo(() => {
    if (mode === "am" && field.help_text_am) return field.help_text_am;
    if (mode === "om" && field.help_text_om) return field.help_text_om;
    return field.help_text ?? undefined;
  }, [field.help_text, field.help_text_am, field.help_text_om, mode]);

  if (field.field_type === "boolean") {
    return (
      <FormField label={displayLabel} hint={displayHelp} error={activeError}>
        <div className={`h-[42px] px-3.5 border-[1.5px] ${activeError ? 'border-red-500 bg-red-50/20' : 'border-app-muted bg-white'} flex items-center gap-3 rounded-none`}>
          <input
            type="checkbox"
            id={`bool-${field.field_code}`}
            checked={Boolean(value)}
            onChange={(e) => handleChange(e.target.checked)}
            onBlur={handleBlur}
            className="w-4 h-4 accent-app-accent cursor-pointer rounded-none"
          />
          <label htmlFor={`bool-${field.field_code}`} className="text-[12px] font-bold text-app-dark cursor-pointer uppercase">
            {Boolean(value) ? t("Yes / Enabled", "አዎ / ነቅቷል", "Eeyyee / Dandeessifame") : t("No / Disabled", "አይ / ተሰናክሏል", "Lakki / Dandeessifamee Miti")}
          </label>
        </div>
      </FormField>
    );
  }

  if (field.field_type === "select" || field.field_type === "radio") {
    return (
      <FormField label={displayLabel} required={field.is_required} hint={displayHelp} error={activeError}>
        <FormSelect
          value={String(value ?? "")}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          aria-label={displayLabel}
          isError={Boolean(activeError)}
        >
          <option value="">{t("Select", "ይምረጡ", "Filadhaa")} {displayLabel}...</option>
          {(field.options ?? []).map((opt) => {
            const optLabel =
              mode === "am" && opt.label_am
                ? opt.label_am
                : mode === "om" && opt.label_om
                ? opt.label_om
                : mode === "en_am" && opt.label_am
                ? `${opt.label} (${opt.label_am})`
                : mode === "en_om" && opt.label_om
                ? `${opt.label} (${opt.label_om})`
                : opt.label;
            return (
              <option key={opt.value} value={opt.value}>
                {optLabel}
              </option>
            );
          })}
        </FormSelect>
      </FormField>
    );
  }

  if (field.field_type === "textarea") {
    return (
      <FormField label={displayLabel} required={field.is_required} hint={displayHelp} error={activeError}>
        <FormTextarea
          value={String(value ?? "")}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          placeholder={displayPlaceholder}
          rows={3}
          isError={Boolean(activeError)}
        />
      </FormField>
    );
  }

  if (field.field_type === "multiselect" || field.field_type === "checkbox") {
    return (
      <FormField label={displayLabel} required={field.is_required} hint={displayHelp} error={activeError}>
        <div className={`p-3 border-[1.5px] ${activeError ? 'border-red-500 bg-red-50/20' : 'border-app-muted bg-white'} space-y-2 rounded-none`}>
          {(field.options ?? []).map((opt) => {
            const selected = Array.isArray(value) ? (value as string[]).includes(opt.value) : false;
            const optLabel =
              mode === "am" && opt.label_am
                ? opt.label_am
                : mode === "om" && opt.label_om
                ? opt.label_om
                : mode === "en_am" && opt.label_am
                ? `${opt.label} (${opt.label_am})`
                : mode === "en_om" && opt.label_om
                ? `${opt.label} (${opt.label_om})`
                : opt.label;
            return (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer text-[12px] font-bold text-app-dark">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={(e) => {
                    const cur = Array.isArray(value) ? [...(value as string[])] : [];
                    handleChange(e.target.checked ? [...cur, opt.value] : cur.filter((v) => v !== opt.value));
                  }}
                  onBlur={handleBlur}
                  className="w-4 h-4 accent-app-accent rounded-none cursor-pointer"
                />
                <span>{optLabel}</span>
              </label>
            );
          })}
        </div>
      </FormField>
    );
  }

  return (
    <FormField label={displayLabel} required={field.is_required} hint={displayHelp} error={activeError}>
      <FormInput
        type={field.field_type === "number" ? "number" : field.field_type === "date" ? "date" : field.field_type === "email" ? "email" : "text"}
        value={String(value ?? "")}
        onChange={(e) => handleChange(field.field_type === "number" ? (e.target.value ? Number(e.target.value) : "") : e.target.value)}
        onBlur={handleBlur}
        placeholder={displayPlaceholder}
        className={field.field_type === "number" ? "font-mono" : ""}
        isError={Boolean(activeError)}
      />
    </FormField>
  );
}

export interface DynamicSectionProps {
  title?: string;
  title_am?: string | null;
  title_om?: string | null;
  fields: PropertyTypeFieldDef[];
  dynamicData: Record<string, unknown>;
  setDynamicField: (code: string, val: unknown) => void;
  errors?: Record<string, string>;
}

export function DynamicSection({
  title,
  title_am,
  title_om,
  fields,
  dynamicData,
  setDynamicField,
  errors,
}: DynamicSectionProps) {
  const { mode } = useTrilingual();

  if (fields.length === 0) return null;

  const displayTitle = React.useMemo(() => {
    if (!title) return undefined;
    if (mode === "am" && title_am) return title_am;
    if (mode === "om" && title_om) return title_om;
    if (mode === "en_am" && title_am) return `${title} (${title_am})`;
    if (mode === "en_om" && title_om) return `${title} (${title_om})`;
    return title;
  }, [title, title_am, title_om, mode]);

  return (
    <div className="space-y-3.5">
      {displayTitle && <FormSection title={displayTitle.toUpperCase()} />}
      <FormGrid cols={3}>
        {fields.map((field) => {
          const isWide = field.field_type === "textarea";
          return (
            <div key={field.field_code} className={isWide ? "col-span-1 md:col-span-3" : "col-span-1"}>
              <DynamicFieldInput
                field={field}
                value={dynamicData[field.field_code]}
                onChange={(val) => setDynamicField(field.field_code, val)}
                error={errors?.[field.field_code] || errors?.[`dynamic_data.${field.field_code}`]}
              />
            </div>
          );
        })}
      </FormGrid>
    </div>
  );
}

export default DynamicSection;

