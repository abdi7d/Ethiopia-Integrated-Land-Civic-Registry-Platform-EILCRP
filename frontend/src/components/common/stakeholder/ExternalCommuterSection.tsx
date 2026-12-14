import React from "react";
import { Globe } from "lucide-react";
import { FormField, FormInput } from "@/components/common/forms";
import { DropzoneUploader } from "@/components/ui/DropzoneUploader";
import type { OwnerData, OwnerFiles } from "./types";
import { useTrilingual } from "@/store/useLanguageStore";

interface ExternalCommuterSectionProps {
  ownerData: OwnerData;
  setOwnerData: (data: OwnerData) => void;
  ownerFiles: OwnerFiles;
  setOwnerFiles: (files: OwnerFiles) => void;
}

export const ExternalCommuterSection: React.FC<ExternalCommuterSectionProps> = ({
  ownerData,
  setOwnerData,
  ownerFiles,
  setOwnerFiles,
}) => {
  const { t } = useTrilingual();
  const set = (field: keyof OwnerData, value: any) =>
    setOwnerData({ ...ownerData, [field]: value });

  return (
    <div className="space-y-3 bg-white border border-slate-200 p-3.5 rounded-none">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <Globe size={16} className="text-app-accent" />
          <span className="text-[11.5px] font-black text-app-dark uppercase tracking-wider">
            {t("External Commuter", "ከውጭ የሚመጣ ተመላላሽ", "Imalaa Qabeenyaa")}
          </span>
        </div>
        <span className="text-[9.5px] font-black uppercase px-2 py-0.5 bg-slate-100 text-app-dark border border-slate-300">
          {t("External Origin", "ከውጭ የመጣ", "Madda Alaa")}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <FormField label={t("Origin Region / City", "የመነሻ ክልል / ከተማ", "Naannoo / Magaalaa Maddaa")} required>
          <FormInput
            type="text"
            value={ownerData.commuter_home_city || ""}
            onChange={(e) => set("commuter_home_city", e.target.value)}
            placeholder="e.g. Addis Ababa / Oromia Regional State"
          />
        </FormField>

        <FormField label={t("Origin Sub-City / Woreda", "የመነሻ ክፍለ ከተማ / ወረዳ", "Kutaa Magaalaa / Aanaa Maddaa")}>
          <FormInput
            type="text"
            value={ownerData.birth_place || ""}
            onChange={(e) => set("birth_place", e.target.value)}
            placeholder="e.g. Bole Sub-City"
          />
        </FormField>

        <FormField label={t("Origin Kebele / External Resident ID #", "የመነሻ ቀበሌ / የውጭ መታወቂያ ቁጥር", "Ganda Maddaa / Lakk. ID Alaa")}>
          <FormInput
            type="text"
            value={ownerData.external_kebele_id || ""}
            onChange={(e) => set("external_kebele_id", e.target.value)}
            placeholder="e.g. Kebele 03 / FIN-90812"
          />
        </FormField>
      </div>

      <div className="pt-2 border-t border-slate-200">
        <p className="text-[11px] font-bold text-app-dark mb-1">
          {t("External Origin ID Card / Passport Scan", "የውጭ መታወቂያ / ፓስፖርት ቅጂ", "Kaardii Eenyummaa / Paaspoorta Alaa")}
        </p>
        <DropzoneUploader
          label={t("Upload External Resident ID / Passport", "የውጭ መታወቂያ / ፓስፖርት ያስገቡ", "ID Alaa / Paaspoorta Olkaa'i")}
          accept="image/*,.pdf"
          maxSizeMB={5}
          existingFile={ownerFiles.idCardFile}
          onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, idCardFile: f })}
        />
      </div>
    </div>
  );
};

