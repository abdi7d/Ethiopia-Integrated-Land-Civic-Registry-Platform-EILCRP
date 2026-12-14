import * as React from "react";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { FormSection, FormGrid, FormField, FormInput, FormSelect } from "@/components/common/forms";
import { useTrilingual } from "@/store/useLanguageStore";

import { usePropertyTypeFullSchema } from "@/hooks/usePropertyCategories";

export interface PropertyStructuralSectionProps {
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  propertyTypeId?: number | string;
}

export function PropertyStructuralSection({
  register,
  errors,
  propertyTypeId,
}: PropertyStructuralSectionProps) {
  const { t } = useTrilingual();
  const currentYear = new Date().getFullYear();

  // Read dynamic field visibility toggles from the database-backed schema
  const { data: fullSchema } = usePropertyTypeFullSchema(
    propertyTypeId ? Number(propertyTypeId) : undefined
  );

  const isVisible = (fieldKey: string) => {
    if (!fullSchema) return true;
    const field = fullSchema.physical_specs?.find((f) => f.key === fieldKey);
    if (field) return field.enabled;
    // Check if it's disabled in disabled_core_fields
    const disabled = fullSchema.disabled_core_fields?.find((f) => f.key === fieldKey);
    if (disabled) return false;
    return true;
  };

  return (
    <div className="space-y-4">
      <FormSection title={`2. ${t("CORE STRUCTURAL & UTILITY DETAILS", "ዋና መዋቅራዊ እና የመገልገያ መረጃዎች", "IBSI IJAARSA FI TAJAAJILAA")}`} />

      <FormGrid cols={3}>
        {/* Row 1 */}
        {isVisible("land_area_sqm") && (
          <FormField label={t("Total Plot Area (m²)", "ጠቅላላ የቦታ ስፋት (ካ.ሜ)", "Bal'ina Lafaa (m²)")} error={errors.land_area_sqm?.message as string}>
            <FormInput
              type="number"
              step="any"
              min={0}
              {...register("land_area_sqm", {
                min: { value: 0, message: t("Cannot be negative", "ከዜሮ በታች መሆን አይችልም", "Ziroo gadi ta'uu hin danda'u") },
              })}
              placeholder="e.g. 250.0"
            />
          </FormField>
        )}

        {isVisible("total_floors") && (
          <FormField label={t("Floors Above Ground", "ከምድር በላይ ፎቆች", "Darii Lafarraa")} error={errors.total_floors?.message as string}>
            <FormInput
              type="number"
              min={0}
              step={1}
              {...register("total_floors", {
                min: { value: 0, message: t("Cannot be negative", "ከዜሮ በታች መሆን አይችልም", "Ziroo gadi ta'uu hin danda'u") },
              })}
              placeholder="e.g. 2 (G+1)"
            />
          </FormField>
        )}

        {isVisible("basement_floors") && (
          <FormField label={t("Basement Floors", "የምድር ቤት ፎቆች", "Darii Jalaa")} error={errors.basement_floors?.message as string}>
            <FormInput
              type="number"
              min={0}
              step={1}
              {...register("basement_floors", {
                min: { value: 0, message: t("Cannot be negative", "ከዜሮ በታች መሆን አይችልም", "Ziroo gadi ta'uu hin danda'u") },
              })}
              placeholder="e.g. 0 or 1"
            />
          </FormField>
        )}

        {isVisible("year_of_construction") && (
          <FormField label={t("Year of Construction", "የተገነባበት ዓመት", "Bara Ijaarsaa")} error={errors.year_of_construction?.message as string}>
            <FormSelect
              {...register("year_of_construction", {
                validate: (val) => {
                  if (!val) return true;
                  const year = parseInt(val);
                  return (year >= 1800 && year <= currentYear) || `${t("Must be", "መሆን አለበት", "Ta'uu qaba")} 1800-${currentYear}`;
                },
              })}
              aria-label="Year of Construction"
            >
              <option value="">{t("Select Year", "ዓመት ይምረጡ", "Bara Filadhaa")}</option>
              {Array.from({ length: currentYear - 1800 + 1 }, (_, i) => {
                const y = currentYear - i;
                return (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                );
              })}
            </FormSelect>
          </FormField>
        )}

        {/* Row 2 */}
        {isVisible("structure_type") && (
          <FormField label={t("Structure / Construction Type", "የግንባታ ዓይነት", "Gosa Ijaarsaa")}>
            <FormSelect {...register("structure_type")} aria-label="Structure Type">
              <option value="">{t("Select structure type", "የግንባታ ዓይነት ይምረጡ", "Gosa ijaarsaa filadhaa")}</option>
              <option value="reinforced_concrete">{t("Reinforced Concrete (RC Frame)", "የተጠናከረ ኮንክሪት (RC)", "Konkirittii Cimaa")}</option>
              <option value="steel_frame">{t("Structural Steel Frame", "የብረት ማዕቀፍ", "Sibiila")}</option>
              <option value="stone_masonry">{t("Stone / Brick Masonry", "የድንጋይ / ጡብ ግንባታ", "Dhagaa / Xuubii")}</option>
              <option value="timber_cis">{t("Timber Frame & CIS", "የእንጨት እና ቆርቆሮ", "Muka fi Qorqoorroo")}</option>
              <option value="prefabricated">{t("Prefabricated / Modular", "ቀድሞ የተዘጋጀ (Prefab)", "Prefabricated")}</option>
              <option value="other">{t("Other / Mixed Structure", "ሌላ / ድብልቅ", "Kan Biraa")}</option>
            </FormSelect>
          </FormField>
        )}

        {isVisible("physical_condition") && (
          <FormField label={t("Physical Condition", "አካላዊ ሁኔታ", "Haala Ijaarsaa")}>
            <FormSelect {...register("physical_condition")} aria-label="Physical Condition">
              <option value="new">{t("New / Excellent", "አዲስ / እጅግ በጣም ጥሩ", "Haaraa / Baay'ee Gaarii")}</option>
              <option value="good">{t("Good / Standard", "ጥሩ / ደረጃውን የጠበቀ", "Gaarii")}</option>
              <option value="fair">{t("Fair / Functional", "መካከለኛ / አገልግሎት የሚሰጥ", "Giddugaleessa")}</option>
              <option value="needs_maintenance">{t("Needs Maintenance / Renovation", "ጥገና የሚያስፈልገው", "Suphaa Barbaada")}</option>
              <option value="dilapidated">{t("Dilapidated / Derelict", "ያረጀ / የወደቀ", "Dullomaa")}</option>
            </FormSelect>
          </FormField>
        )}

        <FormField label={t("Construction Status", "የግንባታ ደረጃ", "Sadarkaa Ijaarsaa")}>
          <FormSelect {...register("construction_status")} aria-label="Construction Status">
            <option value="completed">{t("Completed & Habitable", "የተጠናቀቀ እና አገልግሎት የሚሰጥ", "Xumurame")}</option>
            <option value="under_construction">{t("Under Construction", "በግንባታ ላይ", "Ijaaramaa Jira")}</option>
            <option value="renovation">{t("Under Major Renovation", "በእድሳት ላይ", "Haaromsamaa Jira")}</option>
            <option value="planned">{t("Planned / Permitted", "የታቀደ / ፈቃድ የተሰጠው", "Karoorfame")}</option>
          </FormSelect>
        </FormField>

        {isVisible("water_utility_id") && (
          <FormField label={t("Water Connection ID", "የውሃ ቆጣሪ ቁጥር", "Lakk Bishaanii")} error={errors.water_utility_id?.message as string}>
            <FormInput
              type="text"
              {...register("water_utility_id", {
                maxLength: { value: 50, message: t("Max 50 characters", "ከ 50 ፊደላት መብለጥ የለበትም", "Herrega 50 hin caalu") },
              })}
              placeholder="e.g. W-90812-A"
            />
          </FormField>
        )}

        {/* Row 3 */}
        {isVisible("electricity_utility_id") && (
          <FormField label={t("Electricity Account ID", "የመብራት ቆጣሪ ቁጥር", "Lakk Ibsaa")} error={errors.electricity_utility_id?.message as string}>
            <FormInput
              type="text"
              {...register("electricity_utility_id", {
                maxLength: { value: 50, message: t("Max 50 characters", "ከ 50 ፊደላት መብለጥ የለበትም", "Herrega 50 hin caalu") },
              })}
              placeholder="e.g. E-44510-X"
            />
          </FormField>
        )}
      </FormGrid>
    </div>
  );
}

export default PropertyStructuralSection;
