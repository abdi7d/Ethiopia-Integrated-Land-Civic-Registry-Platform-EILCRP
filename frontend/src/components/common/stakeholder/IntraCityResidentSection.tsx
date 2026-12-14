import React, { useState, useEffect, useRef } from "react";
import { MapPin, Search, CheckCircle2, Loader2 } from "lucide-react";
import { FormField, FormInput } from "@/components/common/forms";
import type { OwnerData } from "./types";
import toast from "react-hot-toast";
import { useTrilingual } from "@/store/useLanguageStore";

interface IntraCityResidentSectionProps {
  ownerData: OwnerData;
  setOwnerData: (data: OwnerData) => void;
}

export const IntraCityResidentSection: React.FC<IntraCityResidentSectionProps> = ({
  ownerData,
  setOwnerData,
}) => {
  const { t } = useTrilingual();
  const [loading, setLoading] = useState(false);
  const [linkedPersonName, setLinkedPersonName] = useState<string>("");
  const lastFetchedIdRef = useRef<string>("");

  const set = (field: keyof OwnerData, value: any) =>
    setOwnerData({ ...ownerData, [field]: value });

  // Core backend lookup function
  const performLookup = async (residentId: string, force = false) => {
    const cleanId = residentId?.trim();
    if (!cleanId || cleanId.length < 2) return;

    if (!force && lastFetchedIdRef.current === cleanId) {
      return; // Prevent duplicate infinite lookup loops
    }

    setLoading(true);
    lastFetchedIdRef.current = cleanId;

    try {
      let response = await fetch(`/api/persons/lookup-by-resident-id?resident_id=${encodeURIComponent(cleanId)}`, {
        headers: {
          "Accept": "application/json",
        },
      });

      if (!response.ok) {
        response = await fetch(`/api/admin/persons/lookup-by-resident-id?resident_id=${encodeURIComponent(cleanId)}`, {
          headers: {
            "Accept": "application/json",
          },
        });
      }

      const resData = await response.json();

      if (!response.ok || !resData.data) {
        setLinkedPersonName("");
        return;
      }

      const person = resData.data;
      const fullName = `${person.first_name} ${person.middle_name} ${person.last_name}`.trim();
      const primaryKebele = person.actual_primary_jurisdiction || "Gelan Kebele 02 (Primary Home)";

      setLinkedPersonName(fullName);

      // Auto-fill owner demographic data, mother's name, marital status, place of birth & sync primary resident jurisdiction from backend DB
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
        emergency_contact_name: person.emergency_contact_name || ownerData.emergency_contact_name,
        emergency_contact_phone: person.emergency_contact_phone || ownerData.emergency_contact_phone,
        kebele: primaryKebele,
        is_local_resident: false,
        residency_scenario: "intra_city_resident",
      });

      toast.success(`${t("Resolved Resident Profile", "የነዋሪ መረጃ ተገኝቷል", "Ibsi Jiraataa Argame")}: ${fullName}! ${t("Primary Residence", "ዋና መኖሪያ", "Mana Jireenyaa Duraa")}: ${primaryKebele}`, {
        id: "resident_lookup_toast",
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

  // Debounced auto-lookup on typing attached_resident_id
  useEffect(() => {
    const timer = setTimeout(() => {
      if (ownerData.attached_resident_id) {
        performLookup(ownerData.attached_resident_id);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [ownerData.attached_resident_id]);

  return (
    <div className="space-y-3 bg-white border border-slate-200 p-3.5 rounded-none">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <MapPin size={16} className="text-app-accent" />
          <span className="text-[11.5px] font-black text-app-dark uppercase tracking-wider">
            {t("Intra-City Residency (Absentee Title Owner)", "ከተማ ውስጥ ነዋሪ (በሌላ ቀበሌ ያለ ባለቤት)", "Jiraataa Magaalaa Keessaa")}
          </span>
        </div>
        <span className="text-[9.5px] font-black uppercase px-2 py-0.5 bg-slate-100 text-app-dark border border-slate-300">
          {t("Cross-Kebele Resident", "የሌላ ቀበሌ ነዋሪ", "Jiraataa Ganda Biraa")}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField label={t("National ID (Fayda FIN) or Resident ID", "ብሔራዊ መታወቂያ (ፋይዳ) ወይም የነዋሪ መታወቂያ", "Lakk. Eenyummaa Fayda / ID Jiraataa")} required>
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
            {t("Resolved Primary Home Residence", "የተረጋገጠ ዋና መኖሪያ", "Bakka Jireenyaa Mirkanaa'e")}
          </label>
          <div className="h-9 px-3 bg-white border border-slate-300 flex items-center justify-between rounded-none">
            <div className="flex items-center gap-2 min-w-0">
              {linkedPersonName ? (
                <>
                  <CheckCircle2 size={13} className="text-app-success shrink-0" />
                  <span className="text-[11.5px] font-black text-app-dark truncate">
                    {linkedPersonName}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">({ownerData.kebele || t("Kebele Record", "የቀበሌ መዝገብ", "Galmee Gandaa")})</span>
                </>
              ) : (
                <span className="text-[11px] font-mono text-slate-400 italic">
                  {t("Enter Resident ID to auto-resolve identity", "መታወቂያ በማስገባት መረጃውን ያግኙ", "ID Jiraataa galchuun mirkaneessi")}
                </span>
              )}
            </div>
            <span className="text-[8.5px] font-mono font-bold text-slate-400 uppercase shrink-0">
              {t("Auto-Synced", "በራስ-ሰር የተገናኘ", "Ofumaan Walqabate")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

