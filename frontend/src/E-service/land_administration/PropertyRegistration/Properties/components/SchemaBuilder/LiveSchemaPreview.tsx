import React, { useState, useMemo } from "react";
import { CheckCircle2, Eye, SlidersHorizontal, AlertCircle, Building2, User, ShieldCheck, FileText, Send } from "lucide-react";
import type { PropertyTypeFieldDef, PropertyTypeFullSchema } from "@/api/propertyCategories";
import {
  FormSection,
  FormGrid,
  FormField,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/common/forms";

interface LiveSchemaPreviewProps {
  fields: PropertyTypeFieldDef[];
  schema?: PropertyTypeFullSchema | null;
  subtypeName: string;
}

export default function LiveSchemaPreview({
  fields,
  schema,
  subtypeName,
}: LiveSchemaPreviewProps) {
  const [formData, setFormData] = useState<Record<string, any>>({
    ownership_type: "sole",
    acquisition_method: "purchase",
    nationality: "Ethiopian",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submittedData, setSubmittedData] = useState<Record<string, any> | null>(null);

  const isResidential = schema?.domain === "residential";

  // Active Physical Specs (Section 1)
  const activePhysicalSpecs = useMemo(() => {
    if (!schema?.physical_specs) {
      return [
        { key: "land_area_sqm",         label: "Land Area (m²)",         type: "number", required: true,  placeholder: "e.g. 250.0" },
        { key: "total_floors",           label: "Total Floors",           type: "number", required: false, placeholder: "e.g. 2 (G+1)" },
        { key: "basement_floors",        label: "Basement Floors",        type: "number", required: false, placeholder: "e.g. 0 or 1" },
        { key: "year_of_construction",   label: "Year of Construction",   type: "select", required: true,  options: Array.from({ length: 2026 - 1800 + 1 }, (_, i) => String(2026 - i)) },
        { key: "structure_type",         label: "Structure Type",         type: "select", required: true,  options: ["Reinforced Concrete", "Masonry", "Steel Frame", "Timber", "Other"] },
        { key: "physical_condition",     label: "Physical Condition",     type: "select", required: true,  options: ["Good", "Fair", "Poor"] },
        { key: "water_utility_id",       label: "Water Utility Meter ID", type: "text",   required: false, placeholder: "e.g. W-40012-GL" },
        { key: "electricity_utility_id", label: "Electricity Account ID", type: "text",   required: false, placeholder: "e.g. E-80045-GL" },
      ];
    }
    return schema.physical_specs
      .filter((f) => f.enabled)
      .map((f) => {
        if (f.key === "land_area_sqm" || f.key === "total_floors" || f.key === "basement_floors") {
          return { key: f.key, label: f.label, type: "number", required: f.locked, placeholder: f.key === "land_area_sqm" ? "e.g. 250.0" : "0" };
        }
        if (f.key === "year_of_construction") {
          return { key: f.key, label: f.label, type: "select", required: f.locked, options: Array.from({ length: 2026 - 1800 + 1 }, (_, i) => String(2026 - i)) };
        }
        if (f.key === "structure_type") {
          return { key: f.key, label: f.label, type: "select", required: f.locked, options: ["Reinforced Concrete", "Masonry", "Steel Frame", "Timber", "Other"] };
        }
        if (f.key === "physical_condition") {
          return { key: f.key, label: f.label, type: "select", required: f.locked, options: ["Good", "Fair", "Poor"] };
        }
        return { key: f.key, label: f.label, type: "text", required: f.locked, placeholder: f.desc || "" };
      });
  }, [schema?.physical_specs]);

  // Active Stakeholder Identity Fields (Section 2)
  const activeStakeholderFields = useMemo(() => {
    if (!schema?.stakeholder_identity) return [];
    return schema.stakeholder_identity.filter((f) => f.enabled);
  }, [schema?.stakeholder_identity]);

  // Active Custom Dynamic Fields (Section 1.B / 2.B)
  const activeCustomFields = useMemo(() => {
    return fields.filter((f) => f.is_active !== false);
  }, [fields]);

  const handleInputChange = (fieldKey: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldKey]: value }));
    if (formErrors[fieldKey]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};

    // Validate Physical Specs
    activePhysicalSpecs.forEach((f) => {
      const val = formData[f.key];
      if (f.required && (val === undefined || val === null || val === "")) {
        errors[f.key] = `${f.label} is required`;
      }
    });

    // Validate Locked Stakeholder Fields
    activeStakeholderFields.forEach((f) => {
      const val = formData[f.key];
      if (f.locked && (val === undefined || val === null || val === "")) {
        errors[f.key] = `${f.label} is required`;
      }
    });

    // Validate Custom Fields
    activeCustomFields.forEach((f) => {
      const val = formData[f.field_code];
      if (f.is_required && (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0))) {
        errors[f.field_code] = `${f.label} is required`;
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setSubmittedData({
        _timestamp: new Date().toISOString(),
        subtype: subtypeName,
        domain: schema?.domain || "residential",
        physical_specifications: Object.fromEntries(
          activePhysicalSpecs.map((f) => [f.key, formData[f.key] ?? null])
        ),
        stakeholder_identity: Object.fromEntries(
          activeStakeholderFields.map((f) => [f.key, formData[f.key] ?? null])
        ),
        domain_business_logic: Object.fromEntries(
          (schema?.domain_fields?.fields || []).map((f) => [f.key, formData[f.key] ?? null])
        ),
        custom_dynamic_attributes: Object.fromEntries(
          activeCustomFields.map((f) => [f.field_code, formData[f.field_code] ?? null])
        ),
      });
    } else {
      setSubmittedData(null);
    }
  };

  const totalEnabledCount =
    activePhysicalSpecs.length +
    activeStakeholderFields.length +
    (schema?.domain_fields?.fields?.length || 0) +
    activeCustomFields.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#edf2f4] pb-3 flex-wrap gap-2">
        <div>
          <h4 className="text-[13.5px] font-black uppercase tracking-wider text-app-dark">
            Simulated Registration Form — {subtypeName}
          </h4>
          <p className="text-[11px] text-app-muted font-semibold">
            Real-time interactive rendering of all 4 active schema sections ({totalEnabledCount} enabled fields).
          </p>
        </div>
        <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 border ${
          isResidential
            ? "bg-emerald-50 text-app-success border-emerald-300"
            : "bg-blue-50 text-blue-700 border-blue-300"
        }`}>
          {isResidential ? "Residential Domain Form" : "Non-Residential Domain Form"} ({totalEnabledCount} Fields Active)
        </span>
      </div>

      {Object.keys(formErrors).length > 0 && (
        <div className="p-3 bg-red-50/80 border-l-[3.5px] border-l-[#C1121F] text-app-accent-dark flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0 text-app-accent" />
          <span className="text-[11.5px] font-bold">
            Form validation failed: {Object.keys(formErrors).length} required field(s) need attention below.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ══ 1. PHYSICAL SPECIFICATIONS ══ */}
        <FormSection
          title={`1. Cadastre & Physical Specifications (${activePhysicalSpecs.length} Active)`}
          icon={<Building2 size={15} className="text-app-dark" />}
          badge={
            <span className="text-[10px] font-mono text-app-dark font-bold uppercase tracking-wider bg-slate-100 px-2 py-0.5 border border-slate-300">
              Parcel Specs
            </span>
          }
        >
          <FormGrid cols={4}>
            {activePhysicalSpecs.map((cf) => {
              const val = formData[cf.key] ?? "";
              const err = formErrors[cf.key];

              return (
                <FormField key={cf.key} label={cf.label} required={cf.required} error={err}>
                  {cf.type === "number" && (
                    <FormInput
                      type="number"
                      step="any"
                      value={val}
                      isError={!!err}
                      onChange={(e) => handleInputChange(cf.key, e.target.value)}
                      placeholder={cf.placeholder}
                    />
                  )}
                  {cf.type === "text" && (
                    <FormInput
                      type="text"
                      value={val}
                      isError={!!err}
                      onChange={(e) => handleInputChange(cf.key, e.target.value)}
                      placeholder={cf.placeholder}
                    />
                  )}
                  {cf.type === "select" && (
                    <FormSelect
                      value={val}
                      isError={!!err}
                      onChange={(e) => handleInputChange(cf.key, e.target.value)}
                      options={[
                        { value: "", label: `Select ${cf.label}...` },
                        ...(cf.options || []).map((opt) => ({ value: opt, label: opt })),
                      ]}
                    />
                  )}
                </FormField>
              );
            })}
          </FormGrid>
        </FormSection>

        {/* ══ 2. STAKEHOLDER LEGAL IDENTITY ══ */}
        {activeStakeholderFields.length > 0 && (
          <FormSection
            title={
              isResidential
                ? `2. Citizen Owner & Household Head Identity (${activeStakeholderFields.length} Active)`
                : `2. Authorized Representative & Role Identity (${activeStakeholderFields.length} Active)`
            }
            icon={<User size={15} className="text-app-success" />}
            divider={true}
            badge={
              <span className="text-[10px] font-mono text-app-success font-bold uppercase tracking-wider bg-emerald-50 px-2 py-0.5 border border-emerald-200">
                {isResidential ? "Citizen Owner" : "Representative Profile"}
              </span>
            }
          >
            <FormGrid cols={4}>
              {activeStakeholderFields.map((f) => {
                const val = formData[f.key] ?? "";
                const err = formErrors[f.key];

                // Select types
                if (f.key === "gender") {
                  return (
                    <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                      <FormSelect
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        options={[
                          { value: "", label: "Select Gender..." },
                          { value: "male", label: "Male" },
                          { value: "female", label: "Female" },
                        ]}
                      />
                    </FormField>
                  );
                }

                if (f.key === "marital_status") {
                  return (
                    <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                      <FormSelect
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        options={[
                          { value: "", label: "Select Status..." },
                          { value: "single", label: "Single" },
                          { value: "married", label: "Married" },
                          { value: "divorced", label: "Divorced" },
                          { value: "widowed", label: "Widowed" },
                        ]}
                      />
                    </FormField>
                  );
                }

                if (f.key === "ownership_type") {
                  return (
                    <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                      <FormSelect
                        value={val || "sole"}
                        isError={!!err}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        options={[
                          { value: "sole", label: "Sole Ownership (100%)" },
                          { value: "joint", label: "Joint Household Ownership" },
                          { value: "co_ownership", label: "Tenancy-in-Common (Fractional)" },
                          { value: "government_assigned", label: "Government Entity / Assigned" },
                        ]}
                      />
                    </FormField>
                  );
                }

                if (f.key === "acquisition_method") {
                  return (
                    <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                      <FormSelect
                        value={val || "purchase"}
                        isError={!!err}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        options={[
                          { value: "purchase", label: "Direct Purchase" },
                          { value: "inheritance", label: "Inheritance" },
                          { value: "gift", label: "Gift / Donation" },
                          { value: "government_allocation", label: "Government Allocation" },
                          { value: "court_order", label: "Court Decree / Award" },
                        ]}
                      />
                    </FormField>
                  );
                }

                // Date types
                if (f.key === "date_of_birth") {
                  return (
                    <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                      <FormInput
                        type="date"
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                      />
                    </FormField>
                  );
                }

                // Email types
                if (f.key === "work_email") {
                  return (
                    <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                      <FormInput
                        type="email"
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        placeholder="e.g. principal@institution.et"
                      />
                    </FormField>
                  );
                }

                // File upload fields (mock preview in simulator)
                if (f.key.endsWith("_doc")) {
                  return (
                    <FormField key={f.key} label={f.label} error={err}>
                      <div className="h-9 px-3 bg-slate-50 border border-dashed border-slate-300 flex items-center justify-between text-[11px] text-app-muted cursor-pointer hover:border-app-accent">
                        <span className="truncate">Simulated File Upload ({f.label})</span>
                        <FileText size={12} className="text-app-muted shrink-0" />
                      </div>
                    </FormField>
                  );
                }

                // Standard text
                return (
                  <FormField key={f.key} label={f.label} required={f.locked} error={err}>
                    <FormInput
                      type="text"
                      value={val}
                      isError={!!err}
                      onChange={(e) => handleInputChange(f.key, e.target.value)}
                      placeholder={f.desc || `Enter ${f.label.toLowerCase()}...`}
                    />
                  </FormField>
                );
              })}
            </FormGrid>
          </FormSection>
        )}

        {/* ══ 3. DOMAIN BUSINESS LOGIC ══ */}
        {schema?.domain_fields?.fields && schema.domain_fields.fields.length > 0 && (
          <FormSection
            title={`3. Domain Business Logic — ${schema.domain_fields.label}`}
            icon={<ShieldCheck size={15} className="text-blue-600" />}
            divider={true}
            badge={
              <span className="text-[10px] font-mono text-blue-700 font-bold uppercase tracking-wider bg-blue-50 px-2 py-0.5 border border-blue-300">
                System Enforced
              </span>
            }
          >
            <FormGrid cols={4}>
              {schema.domain_fields.fields.map((f) => {
                const val = formData[f.key] ?? "";
                const err = formErrors[f.key];

                if (f.key === "residency_scenario" || f.key === "stakeholder_scenario") {
                  return (
                    <FormField key={f.key} label={f.label} required error={err}>
                      <FormSelect
                        value={val || (isResidential ? "on_site_resident" : "intra_city_resident")}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        options={
                          isResidential
                            ? [
                                { value: "on_site_resident", label: "On-Site Resident (Lives in this parcel)" },
                                { value: "intra_city_resident", label: "Intra-City Resident (Other Gelan Kebele)" },
                                { value: "external_commuter", label: "External Commuter (Outside Gelan)" },
                              ]
                            : [
                                { value: "intra_city_resident", label: "City Resident Stakeholder (Gelan ID)" },
                                { value: "external_commuter", label: "External / Commuter Stakeholder" },
                              ]
                        }
                      />
                    </FormField>
                  );
                }

                return (
                  <FormField key={f.key} label={f.label} required error={err}>
                    <FormInput
                      type="text"
                      value={val}
                      onChange={(e) => handleInputChange(f.key, e.target.value)}
                      placeholder={f.desc || `Enter ${f.label.toLowerCase()}...`}
                    />
                  </FormField>
                );
              })}
            </FormGrid>
          </FormSection>
        )}

        {/* ══ 4. DYNAMIC INTAKE ATTRIBUTES ══ */}
        {activeCustomFields.length > 0 && (
          <FormSection
            title={`4. Dynamic Subtype Intake Attributes (${activeCustomFields.length} Configured)`}
            icon={<SlidersHorizontal size={15} className="text-app-accent" />}
            divider={true}
            badge={
              <span className="text-[10px] font-mono text-app-accent font-bold uppercase tracking-wider bg-red-50 px-2 py-0.5 border border-app-accent/30">
                Custom Dynamic
              </span>
            }
          >
            <FormGrid cols={4}>
              {activeCustomFields.map((field) => {
                const val = formData[field.field_code] ?? "";
                const err = formErrors[field.field_code];
                const isTextarea = field.field_type === "textarea";

                return (
                  <FormField
                    key={field.id || field.field_code}
                    label={field.label}
                    required={field.is_required}
                    error={err}
                    hint={field.help_text || undefined}
                    colSpan={isTextarea ? "full" : 1}
                  >
                    {["text", "phone", "email"].includes(field.field_type) && (
                      <FormInput
                        type={field.field_type === "email" ? "email" : field.field_type === "phone" ? "tel" : "text"}
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(field.field_code, e.target.value)}
                        placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                      />
                    )}

                    {field.field_type === "number" && (
                      <FormInput
                        type="number"
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(field.field_code, e.target.value)}
                        placeholder={field.placeholder || "0"}
                      />
                    )}

                    {field.field_type === "textarea" && (
                      <FormTextarea
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(field.field_code, e.target.value)}
                        placeholder={field.placeholder || "Enter description..."}
                        rows={3}
                      />
                    )}

                    {field.field_type === "select" && (
                      <FormSelect
                        value={val}
                        isError={!!err}
                        onChange={(e) => handleInputChange(field.field_code, e.target.value)}
                        options={[
                          { value: "", label: `Select ${field.label}...` },
                          ...(field.options || []).map((opt) =>
                            typeof opt === "string" ? { value: opt, label: opt } : opt
                          ),
                        ]}
                      />
                    )}
                  </FormField>
                );
              })}
            </FormGrid>
          </FormSection>
        )}

        {/* Action button */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#edf2f4]">
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 text-[12px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark transition-colors rounded-none cursor-pointer shadow-xs"
          >
            <Send size={13} />
            Run Live Validation &amp; Inspect Simulated Intake Payload
          </button>
        </div>
      </form>

      {/* Submitted Payload Inspector */}
      {submittedData && (
        <div className="p-4 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-none border border-emerald-500/40 space-y-2">
          <div className="flex items-center justify-between text-white border-b border-slate-700 pb-2">
            <span className="font-bold flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 size={14} /> Intake Schema Validation Passed (Valid Government Form)
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              Payload Snapshot ({Object.keys(formData).length} Captured Attributes)
            </span>
          </div>
          <pre className="overflow-x-auto max-h-96 text-[10.5px] leading-relaxed">
            {JSON.stringify(submittedData, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
