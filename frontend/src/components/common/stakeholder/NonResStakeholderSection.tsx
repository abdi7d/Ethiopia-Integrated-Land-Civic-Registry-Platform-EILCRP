import React, { useState, useEffect, useRef } from "react";
import { Building2, MapPin, Globe, Search, CheckCircle2, Loader2 } from "lucide-react";
import { FormField, FormInput, FormGrid } from "@/components/common/forms";
import { DropzoneUploader } from "@/components/ui/DropzoneUploader";
import type { OwnerData, OwnerFiles } from "./types";
import toast from "react-hot-toast";
import { useTrilingual } from "@/store/useLanguageStore";

interface NonResStakeholderSectionProps {
  ownerData: OwnerData;
  setOwnerData: (data: OwnerData) => void;
  ownerFiles: OwnerFiles;
  setOwnerFiles: (files: OwnerFiles) => void;
}

export const NonResStakeholderSection: React.FC<NonResStakeholderSectionProps> = ({
  ownerData,
  setOwnerData,
  ownerFiles,
  setOwnerFiles,
}) => {
  const { t } = useTrilingual();
  const [loading, setLoading] = useState(false);
  const [linkedPersonName, setLinkedPersonName] = useState<string>("");
  const lastFetchedIdRef = useRef<string>("");

  const isLocal = ownerData.is_local_resident !== false;

  const set = (field: keyof OwnerData, value: any) =>
    setOwnerData({ ...ownerData, [field]: value });

  const performLookup = async (residentId: string, force = false) => {
    const cleanId = residentId?.trim();
    if (!cleanId || cleanId.length < 2) return;

    if (!force && lastFetchedIdRef.current === cleanId) {
      return;
    }

    setLoading(true);
    lastFetchedIdRef.current = cleanId;

    try {
      let response = await fetch(`/api/persons/lookup-by-resident-id?resident_id=${encodeURIComponent(cleanId)}`, {
        headers: { "Accept": "application/json" },
      });

      if (!response.ok) {
        response = await fetch(`/api/admin/persons/lookup-by-resident-id?resident_id=${encodeURIComponent(cleanId)}`, {
          headers: { "Accept": "application/json" },
        });
      }

      const resData = await response.json();

      if (!response.ok || !resData.data) {
        setLinkedPersonName("");
        return;
      }

      const person = resData.data;
      const fullName = `${person.first_name} ${person.middle_name} ${person.last_name}`.trim();
      const primaryKebele = person.actual_primary_jurisdiction || "Gelan Resident Profile";

      setLinkedPersonName(fullName);

      setOwnerData({
        ...ownerData,
        attached_resident_id: person.digital_id || cleanId,
        first_name: person.first_name || ownerData.first_name,
        middle_name: person.middle_name || ownerData.middle_name,
        last_name: person.last_name || ownerData.last_name,
        phone: person.phone || ownerData.phone,
        gender: person.gender || ownerData.gender,
        date_of_birth: person.date_of_birth || ownerData.date_of_birth,
        fayda_fin: person.fayda_fin || ownerData.fayda_fin,
        mother_name: person.mother_name || person.mothers_name || ownerData.mother_name,
        birth_place: person.place_of_birth || person.birth_place || ownerData.birth_place,
        place_of_birth: person.place_of_birth || person.birth_place || ownerData.place_of_birth,
        marital_status: person.marital_status || ownerData.marital_status || "single",
        nationality: person.nationality || ownerData.nationality || "Ethiopian",
        occupation: person.occupation || ownerData.occupation,
        blood_group: person.blood_group || ownerData.blood_group,
        disability_status: person.disability_status || ownerData.disability_status || "none",
        photo_path: person.photo_path || ownerData.photo_path,
        kebele: primaryKebele,
        is_local_resident: true,
      });

      toast.success(`${t("Linked Resident Profile", "የተገናኘ የነዋሪ መረጃ", "Ibsi Jiraataa Walqabate")}: ${fullName}!`, {
        id: "nonres_resident_lookup_toast",
        duration: 5000,
        style: {
          background: "#12131a",
          color: "#ffffff",
          borderRadius: "0px",
          borderLeft: "4px solid #059669",
        },
      });
    } catch (err: any) {
      console.warn("Resident lookup error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isLocal && ownerData.attached_resident_id) {
        performLookup(ownerData.attached_resident_id);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [ownerData.attached_resident_id, isLocal]);

  return (
    <div className="space-y-4">
      {/* 2-Way Stakeholder Origin Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 select-none">
        <button
          type="button"
          onClick={() => {
            setOwnerData({
              ...ownerData,
              is_local_resident: true,
              residency_scenario: "intra_city_resident",
            });
          }}
          className={`py-2 px-3 border transition-all cursor-pointer rounded-none flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-center ${
            isLocal
              ? "border-app-accent text-app-accent bg-app-accent/5 border-l-[3.5px]"
              : "border-app-muted/30 text-app-muted bg-transparent hover:border-app-muted hover:text-app-dark"
          }`}
        >
          <MapPin size={13} className={isLocal ? "text-app-accent" : "text-app-muted"} />
          <span>{t("City Resident Stakeholder (National ID / Fayda)", "የከተማ ነዋሪ ባለድርሻ (ብሔራዊ መታወቂያ / ፋይዳ)", "Jiraataa Magaalaa (Fayda / ID)")}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setOwnerData({
              ...ownerData,
              is_local_resident: false,
              residency_scenario: "external_commuter",
            });
          }}
          className={`py-2 px-3 border transition-all cursor-pointer rounded-none flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-center ${
            !isLocal
              ? "border-app-accent text-app-accent bg-app-accent/5 border-l-[3.5px]"
              : "border-app-muted/30 text-app-muted bg-transparent hover:border-app-muted hover:text-app-dark"
          }`}
        >
          <Globe size={13} className={!isLocal ? "text-app-accent" : "text-app-muted"} />
          <span>{t("External / Commuter Stakeholder", "የውጭ / ተመላላሽ ባለድርሻ", "Qondaaltota Alaa")}</span>
        </button>
      </div>

      {/* Scenario A: Local Gelan Resident Link */}
      {isLocal && (
        <div className="space-y-3 bg-white border border-slate-200 p-3.5 rounded-none">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-app-accent" />
              <span className="text-[11.5px] font-black text-app-dark uppercase tracking-wider">
                {t("Authorized Resident Stakeholder Link", "የተፈቀደለት ነዋሪ ባለድርሻ ትስስር", "Hidhaa Qondaaltota Jiraataa")}
              </span>
            </div>
            <span className="text-[9.5px] font-black uppercase px-2 py-0.5 bg-emerald-50 text-app-success border border-emerald-200">
              {t("Verified Citizen Profile", "የተረጋገጠ የዜጋ መረጃ", "Ibsa Lammummaa Mirkanaa'e")}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label={t("Representative National ID (Fayda FIN) or Resident ID", "የወኪሉ ብሔራዊ መታወቂያ (ፋይዳ) ወይም የነዋሪ መታወቂያ", "Lakk. Fayda FIN / ID Bakka Bu'aa")} required>
              <div className="relative">
                <FormInput
                  type="text"
                  value={ownerData.attached_resident_id || ""}
                  onChange={(e) => set("attached_resident_id", e.target.value)}
                  placeholder="e.g. et-v-123-123 or ET-RS-..."
                  className="pr-20 font-mono font-bold uppercase"
                />
                <button
                  type="button"
                  onClick={() => performLookup(ownerData.attached_resident_id || "", true)}
                  disabled={loading || !ownerData.attached_resident_id}
                  className="absolute right-1 top-1 bottom-1 px-3 bg-app-dark hover:bg-app-dark/90 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer rounded-none disabled:opacity-40"
                >
                  {loading ? (
                    <Loader2 size={12} className="animate-spin text-white" />
                  ) : (
                    <Search size={12} />
                  )}
                  <span>{t("Verify", "አረጋግጥ", "Mirkaneessi")}</span>
                </button>
              </div>
            </FormField>

            <div>
              <label className="text-[10px] font-black text-app-muted uppercase tracking-wider block mb-1">
                {t("Resolved Citizen Profile", "የተረጋገጠ የዜጋ መረጃ", "Ibsa Lammummaa Mirkanaa'e")}
              </label>
              <div className="h-9 px-3 bg-white border border-slate-300 flex items-center justify-between rounded-none">
                <div className="flex items-center gap-2 min-w-0">
                  {linkedPersonName ? (
                    <>
                      <CheckCircle2 size={13} className="text-app-success shrink-0" />
                      <span className="text-[11.5px] font-black text-app-dark truncate">
                        {linkedPersonName}
                      </span>
                    </>
                  ) : (
                    <span className="text-[11px] font-mono text-slate-400 italic">
                      {t("Enter Resident ID to auto-link", "መታወቂያ በማስገባት ያገናኙ", "ID galchuun walqabsiisi")}
                    </span>
                  )}
                </div>
                <span className="text-[8.5px] font-mono font-bold text-slate-400 uppercase shrink-0">
                  {t("Auto-Linked", "በራስ-ሰር የተገናኘ", "Ofumaan Walqabate")}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scenario B: External / Commuter Stakeholder */}
      {!isLocal && (
        <div className="space-y-3 bg-slate-50 border border-slate-200 p-3.5 rounded-none">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <Globe size={16} className="text-app-accent" />
              <span className="text-[11.5px] font-black text-app-dark uppercase tracking-wider">
                {t("External Stakeholder / Commuter Representative", "የውጭ ባለድርሻ / ተመላላሽ ወኪል", "Qondaaltota Alaa / Bakka Bu'aa")}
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
                placeholder="e.g. Addis Ababa"
              />
            </FormField>

            <FormField label={t("Origin Kebele / External ID #", "የመነሻ ቀበሌ / የውጭ መታወቂያ", "Ganda Maddaa / Lakk. ID Alaa")}>
              <FormInput
                type="text"
                value={ownerData.external_kebele_id || ""}
                onChange={(e) => set("external_kebele_id", e.target.value)}
                placeholder="e.g. W03 / National ID"
              />
            </FormField>

            <div>
              <p className="text-[10px] font-black text-app-muted uppercase tracking-wider block mb-1">
                {t("ID Document Scan", "የመታወቂያ ቅጂ", "Sanadaa Eenyummaa")}
              </p>
              <DropzoneUploader
                label={t("Upload ID / Passport", "መታወቂያ / ፓስፖርት ያስገቡ", "ID / Paaspoorta Olkaa'i")}
                accept="image/*,.pdf"
                maxSizeMB={5}
                existingFile={ownerFiles.idCardFile}
                onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, idCardFile: f })}
              />
            </div>
          </div>
        </div>
      )}

      {/* Institutional & Professional Profile Attributes */}
      <div className="bg-white border border-slate-200 p-3.5 rounded-none space-y-3">
        <span className="text-[11px] font-black text-app-dark uppercase tracking-wider block border-b border-slate-100 pb-1.5">
          {t("Role & Institutional Assignment", "የኃላፊነት ሚና እና ተቋማዊ ምደባ", "Gahee Hojii fi Ramaddii Dhaabbataa")}
        </span>
        <FormGrid cols={3}>
          <FormField label={t("Organization / Operating Brand", "የድርጅት / ተቋም ስም", "Maqaa Dhaabbataa")} required>
            <FormInput
              type="text"
              value={ownerData.organization_name || ""}
              onChange={(e) => set("organization_name", e.target.value)}
              placeholder="e.g. Gelan Secondary School / Commercial Bank"
            />
          </FormField>

          <FormField label={t("Designation / Official Role", "የሥራ ኃላፊነት", "Gahee Hojii")} required>
            <FormInput
              type="text"
              value={ownerData.designation || ""}
              onChange={(e) => set("designation", e.target.value)}
              placeholder="e.g. Principal / General Manager / Authorized Officer"
            />
          </FormField>

          <FormField label={t("Official Work Email", "ይፋዊ የሥራ ኢሜይል", "Imeelii Hojii")} required>
            <FormInput
              type="email"
              value={ownerData.work_email || ""}
              onChange={(e) => set("work_email", e.target.value)}
              placeholder="e.g. principal@institution.et"
            />
          </FormField>

          <FormField label={t("Staff Registry / Employee ID", "የሠራተኛ መታወቂያ ቁጥር", "Lakk. Eenyummaa Hojjetaa")}>
            <FormInput
              type="text"
              value={ownerData.employee_id || ""}
              onChange={(e) => set("employee_id", e.target.value)}
              placeholder="e.g. EMP-9021"
            />
          </FormField>
        </FormGrid>

        {/* Appointment / Authorization Letter Upload */}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between">
            <span>{t("Official Appointment / Delegation Letter", "የሹመት / ውክልና ደብዳቤ", "Xalayaa Muudamaa / Bakka Bu'iinsaa")}</span>
            <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase">{t("Required", "አስፈላጊ", "Dirqama")}</span>
          </p>
          <DropzoneUploader
            label={t("Upload Appointment Letter (PDF/Image)", "የሹመት ደብዳቤ አስገቡ", "Xalayaa Muudamaa Olkaa'i")}
            accept="image/*,.pdf"
            maxSizeMB={10}
            existingFile={ownerFiles.appointmentLetterFile || null}
            onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, appointmentLetterFile: f })}
          />
        </div>
      </div>
    </div>
  );
};

