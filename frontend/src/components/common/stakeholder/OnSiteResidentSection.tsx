import React from "react";
import { ShieldCheck } from "lucide-react";
import { FormField, FormInput } from "@/components/common/forms";
import type { OwnerData } from "./types";
import { useTrilingual } from "@/store/useLanguageStore";

interface OnSiteResidentSectionProps {
  ownerData: OwnerData;
  setOwnerData: (data: OwnerData) => void;
  hasId?: boolean;
  setHasId?: (hasId: boolean) => void;
  selectedBlock: any;
}

export const OnSiteResidentSection: React.FC<OnSiteResidentSectionProps> = ({
  ownerData,
  setOwnerData,
  selectedBlock,
}) => {
  const { t } = useTrilingual();

  const residentBlock = selectedBlock?.name
    ? `${selectedBlock.name}${selectedBlock.code ? ` (${selectedBlock.code})` : ""}`
    : t("Pending Location Selection", "ቦታ ያልተመረጠ", "Bakka Hin Filamne");

  const upperJurisdiction = React.useMemo(() => {
    if (!selectedBlock) {
      return t("Pending Location Selection", "ቦታ ያልተመረጠ", "Bakka Hin Filamne");
    }
    const jur = selectedBlock.jurisdiction;
    if (!jur) {
      return t("Unassigned Jurisdiction", "ያልተመደበ አስተዳደር", "Bulchiinsa Hin Ramadamne");
    }

    // If the jurisdiction node is terminal (blokii/block), the upper level is its parent
    if (jur.type === "blokii" || jur.type === "block") {
      if (jur.parent?.name) {
        return jur.parent.name;
      }
      if (jur.full_path) {
        const parts = jur.full_path.split("→").map((p: string) => p.trim());
        if (parts.length >= 2) {
          return parts[parts.length - 2];
        }
      }
      return jur.name;
    }

    // Otherwise, the jurisdiction attached to the block is already the upper level (e.g. Kebele, Got, Woreda)
    return jur.name;
  }, [selectedBlock, t]);

  const set = (field: keyof OwnerData, value: any) =>
    setOwnerData({ ...ownerData, [field]: value });

  return (
    <div className="space-y-3 bg-white border border-slate-200 p-3.5 rounded-none">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-app-accent" />
          <span className="text-[11.5px] font-black text-app-dark uppercase tracking-wider">
            {t("On-Site Household Residency", "በቦታው ቤተሰብ", "Maatii Bakka Jiru")}
          </span>
        </div>
        <span className="text-[9.5px] font-black uppercase px-2 py-0.5 bg-app-success/10 text-app-success border border-app-success/30">
          {t("Full Household Privileges", "ሙሉ የቤተሰብ መብት", "Mirga Maatii Guutuu")}
        </span>
      </div>

      {/* Read-Only Dynamic Jurisdiction Badges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-black text-app-muted uppercase tracking-wider block mb-1">
            {t("Terminal Jurisdiction (Auto-Inherited)", "ተርሚናል አስተዳደር (በራስ-ሰር የተወሰደ)", "Kutaa Xumuraa (Ofumaan Kan Fudhatame)")}
          </label>
          <div className="h-9 px-3 bg-white border border-slate-300 flex items-center justify-between rounded-none">
            <span className="text-[11.5px] font-bold text-app-dark truncate">{residentBlock}</span>
            <span className="text-[8.5px] font-mono font-bold text-app-muted uppercase shrink-0 ml-2">{t("Read-Only", "አዘኵ አይᆙለቅ", "Dubbifamu Qofa")}</span>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black text-app-muted uppercase tracking-wider block mb-1">
            {t("Jurisdiction", "አስተዳደር / ግዛት", "Bulchiinsa")}
          </label>
          <div
            className="h-9 px-3 bg-white border border-slate-300 flex items-center justify-between rounded-none"
            title={selectedBlock?.jurisdiction?.full_path || undefined}
          >
            <span className="text-[11.5px] font-bold text-app-dark truncate">{upperJurisdiction}</span>
            <span className="text-[8.5px] font-mono font-bold text-app-muted uppercase shrink-0 ml-2">{t("Read-Only", "አዘኵ አይᆙለቅ", "Dubbifamu Qofa")}</span>
          </div>
        </div>
      </div>

      {/* Kebele ID / Previous Kebele Clearance Reference */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
        <FormField label={t("Kebele ID / Release Letter Ref #", "የቀበሌ መታወቂያ / መልቀቂያ ቁጥር", "Lakk. Eenyummaa Gandaa / Xalayaa")}>
          <FormInput
            type="text"
            value={ownerData.kebele_id_number || ""}
            onChange={(e) => set("kebele_id_number", e.target.value)}
            placeholder="e.g. KEB-02-9912 or REF-2026/88"
            className="font-mono uppercase"
          />
        </FormField>
        <FormField label={t("Previous Kebele / Origin Jurisdiction", "የቀድሞ ቀበሌ / የመጣበት አስተዳደር", "Ganda Duraanii / Madda")}>
          <FormInput
            type="text"
            value={ownerData.previous_kebele_name || ""}
            onChange={(e) => set("previous_kebele_name", e.target.value)}
            placeholder="e.g. Woreda 03 Kebele 05 or Addis Ababa Bole"
          />
        </FormField>
      </div>
    </div>
  );
};
