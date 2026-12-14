import React from "react";
import {
  Trash2,
  Plus,
  Users,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  Search,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  MapPin,
  ShieldCheck,
  Building,
} from "lucide-react";
import toast from "react-hot-toast";
import type { OwnerData, OwnerFiles, StakeholderFormProps } from "./types";
import {
  FormSection,
  FormGrid,
  FormField,
  FormInput,
  FormSelect,
} from "@/components/common/forms";
import { DropzoneUploader } from "@/components/ui/DropzoneUploader";
import FaydaOidcConnectButton from "@/components/common/FaydaOidcConnectButton";
import { BiometricPhotoCard } from "@/components/common/BiometricPhotoCard";
import { useTrilingual } from "@/store/useLanguageStore";
import { usePropertyTypeFullSchema } from "@/hooks/usePropertyCategories";
import {
  ResidencyScenarioSelector,
  type ResidencyScenario,
} from "./ResidencyScenarioSelector";
import { OnSiteResidentSection } from "./OnSiteResidentSection";
import { IntraCityResidentSection } from "./IntraCityResidentSection";
import { ExternalCommuterSection } from "./ExternalCommuterSection";
import { NonResStakeholderSection } from "./NonResStakeholderSection";

export const EMPTY_OWNER_ENTRY: OwnerData = {
  first_name: "",
  middle_name: "",
  last_name: "",
  gender: "",
  date_of_birth: "",
  phone: "",
  fayda_fin: "",
  nationality: "Ethiopian",
  marital_status: "",
  occupation: "",
  mother_name: "",
  birth_place: "",
  kebele: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  ownership_type: "sole",
  ownership_share: "1",
  title_deed_number: "",
  land_holding_certificate_number: "",
  acquisition_method: "purchase",
  work_email: "",
  employee_id: "",
  designation: "Principal",
  attached_resident_id: "",
  external_kebele_id: "",
  commuter_home_city: "",
  is_local_resident: true,
};

export const EMPTY_OWNER_FILES_ENTRY: OwnerFiles = {
  photoFile: null,
  idCardFile: null,
  titleDeedFile: null,
  maritalStatusFile: null,
  ownershipTypeFile: null,
  acquisitionMethodFile: null,
};

interface SingleStakeholderProps {
  index: number;
  ownerData: OwnerData;
  setOwnerData: (d: OwnerData) => void;
  ownerFiles: OwnerFiles;
  setOwnerFiles: (f: OwnerFiles) => void;
  onRemove: () => void;
  showRemove: boolean;
  hasId: boolean;
  setHasId: (hasId: boolean) => void;
  selectedBlock: any;
  propertyTypeId?: number | string;
  generatesResidencyLedger?: boolean;
}

function SingleStakeholderItem({
  index,
  ownerData,
  setOwnerData,
  ownerFiles,
  setOwnerFiles,
  onRemove,
  showRemove,
  hasId,
  setHasId,
  selectedBlock,
  propertyTypeId,
  generatesResidencyLedger = true,
}: SingleStakeholderProps) {
  const { t } = useTrilingual();
  const [scenario, setScenario] = React.useState<ResidencyScenario>(
    (ownerData.residency_scenario as ResidencyScenario) ||
    (ownerData.is_local_resident === false
      ? "external_commuter"
      : ownerData.attached_resident_id && ownerData.kebele !== selectedBlock?.jurisdiction?.name
      ? "intra_city_resident"
      : "on_site_resident")
  );

  React.useEffect(() => {
    if (ownerData.residency_scenario) {
      setScenario(ownerData.residency_scenario as ResidencyScenario);
    }
  }, [ownerData.residency_scenario]);

  React.useEffect(() => {
    const rawClaims = sessionStorage.getItem("fayda_verified_claims");
    if (rawClaims) {
      try {
        const claims = JSON.parse(rawClaims);
        sessionStorage.removeItem("fayda_verified_claims");
        handleFaydaVerified(claims);
      } catch (e) {
        console.error("Failed to parse Fayda claims", e);
      }
    }
  }, []);

  const [finLookupLoading, setFinLookupLoading] = React.useState(false);
  const [lookupStatus, setLookupStatus] = React.useState<
    "idle" | "searching" | "found_with_onsite" | "found_secondary_only" | "not_found"
  >(ownerData.has_primary_domicile ? "found_with_onsite" : "idle");
  const [existingPropertiesList, setExistingPropertiesList] = React.useState<any[]>([]);
  const [resolvedPersonInfo, setResolvedPersonInfo] = React.useState<{
    fullName: string;
    hasPrimary: boolean;
    primaryPropertyCode?: string;
    primaryJurisdiction?: string;
    isCommuter: boolean;
    commuterOrigin?: string;
  } | null>(null);
  const lastFetchedFinRef = React.useRef<string>("");

  const performFinLookup = async (fin: string, force = false) => {
    const cleanFin = fin?.trim();
    if (!cleanFin || cleanFin.length < 3) {
      setLookupStatus("idle");
      setResolvedPersonInfo(null);
      setExistingPropertiesList([]);
      return;
    }

    if (!force && lastFetchedFinRef.current === cleanFin) {
      return;
    }

    setFinLookupLoading(true);
    setLookupStatus("searching");
    lastFetchedFinRef.current = cleanFin;

    try {
      let response = await fetch(`/api/persons/lookup-by-resident-id?resident_id=${encodeURIComponent(cleanFin)}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        response = await fetch(`/api/admin/persons/lookup-by-resident-id?resident_id=${encodeURIComponent(cleanFin)}`, {
          headers: { Accept: "application/json" },
        });
      }

      if (!response.ok) {
        // Case C: Citizen not registered in Gelan DB at all
        setLookupStatus("not_found");
        setResolvedPersonInfo(null);
        setExistingPropertiesList([]);
        return;
      }

      const resData = await response.json();
      if (!resData.data) {
        setLookupStatus("not_found");
        setResolvedPersonInfo(null);
        setExistingPropertiesList([]);
        return;
      }

      const person = resData.data;
      const fullName = `${person.first_name || ""} ${person.middle_name || ""} ${person.last_name || ""}`.trim();
      const primaryProp = person.primary_domicile_property;
      const primaryPropCode = primaryProp?.code || primaryProp?.property_code || (primaryProp ? `PROP #${primaryProp.id}` : undefined);
      const primaryJur = person.actual_primary_jurisdiction || primaryProp?.jurisdiction;
      const existingProps: any[] = person.existing_properties || [];
      const hasOnSitePrimary = Boolean(person.has_primary_domicile);

      setExistingPropertiesList(existingProps);
      setResolvedPersonInfo({
        fullName,
        hasPrimary: hasOnSitePrimary,
        primaryPropertyCode: primaryPropCode,
        primaryJurisdiction: primaryJur,
        isCommuter: Boolean(person.is_commuter),
        commuterOrigin: person.commuter_origin_city,
      });

      const updated: Partial<OwnerData> = {
        first_name: person.first_name || ownerData.first_name,
        middle_name: person.middle_name || ownerData.middle_name,
        last_name: person.last_name || ownerData.last_name,
        phone: person.phone || ownerData.phone,
        gender: person.gender || ownerData.gender,
        date_of_birth: person.date_of_birth || ownerData.date_of_birth,
        fayda_fin: person.fayda_fin || cleanFin,
        mother_name: person.mother_name || person.mothers_name || ownerData.mother_name,
        birth_place: person.place_of_birth || person.birth_place || ownerData.birth_place,
        place_of_birth: person.place_of_birth || person.birth_place || ownerData.place_of_birth,
        marital_status: person.marital_status || ownerData.marital_status || "single",
        nationality: person.nationality || ownerData.nationality || "Ethiopian",
        occupation: person.occupation || ownerData.occupation,
        blood_group: person.blood_group || ownerData.blood_group,
        disability_status: person.disability_status || ownerData.disability_status || "none",
        emergency_contact_name: person.emergency_contact_name || ownerData.emergency_contact_name,
        emergency_contact_phone: person.emergency_contact_phone || ownerData.emergency_contact_phone,
        kebele_id_number: person.kebele_id_number || ownerData.kebele_id_number,
      };

      if (generatesResidencyLedger) {
        if (hasOnSitePrimary) {
          // CASE A: Already has an On-Site primary residency in Gelan
          // Automatically set this parcel as In-City Secondary Holding!
          setLookupStatus("found_with_onsite");
          setScenario("intra_city_resident");
          updated.residency_scenario = "intra_city_resident";
          updated.is_local_resident = true;
          updated.attached_resident_id = person.digital_id || cleanFin;
          updated.has_primary_domicile = true;
          updated.primary_property_id = primaryProp?.id;
          updated.primary_property_code = primaryPropCode;
          updated.kebele = primaryJur || ownerData.kebele;

          toast.success(
            `${fullName}: ${t("Primary domicile on file at", "ዋና መኖሪያ ያለው ይዞታ", "Mana jireenyaa qaba")}: ${primaryPropCode || primaryJur}. ${t("This parcel is set as an In-City Secondary Holding.", "ይህ ይዞታ በከተማ ውስጥ ተጨማሪ ይዞታ ሆኖ ተመዝግቧል።", "Qabeenyi kun dabalataan galmaa'eera.")}`,
            { id: "fayda_auto_match", duration: 5500 }
          );
        } else if (existingProps.length > 0) {
          // CASE B: Found in DB, but ONLY has In-City secondary holdings (NO On-Site residence yet)
          setLookupStatus("found_secondary_only");
          // Prompt user to choose whether they live here or it is secondary
          setScenario("on_site_resident");
          updated.residency_scenario = "on_site_resident";
          updated.is_local_resident = true;
          updated.attached_resident_id = person.digital_id || cleanFin;
          const jur = selectedBlock?.jurisdiction;
          const jurName = (jur?.type === "blokii" || jur?.type === "block" ? jur?.parent?.name : jur?.name) || jur?.name || "";
          updated.kebele = jurName;
        } else if (person.is_commuter) {
          setLookupStatus("not_found");
          setScenario("external_commuter");
          updated.residency_scenario = "external_commuter";
          updated.is_local_resident = false;
          updated.commuter_home_city = person.commuter_origin_city || ownerData.commuter_home_city;
        } else {
          // Citizen in master pool but has 0 properties registered in Gelan yet
          setLookupStatus("not_found");
        }
      } else {
        // Non-residential domain (Authorized Institutional Representative)
        setLookupStatus("found_with_onsite");
        toast.success(
          `${t("Linked Authorized Representative", "ህጋዊ ወኪል ተገናኝቷል", "Bakka Bu'aan Walqabateera")}: ${fullName}`,
          { id: "fayda_rep_match", duration: 4000 }
        );
      }

      setOwnerData({ ...ownerData, ...updated });
    } catch (err: any) {
      console.warn("Fayda FIN lookup error:", err?.message);
      setLookupStatus("not_found");
    } finally {
      setFinLookupLoading(false);
    }
  };

  const handleClearFin = () => {
    lastFetchedFinRef.current = "";
    setLookupStatus("idle");
    setResolvedPersonInfo(null);
    setExistingPropertiesList([]);
    setOwnerData({
      ...ownerData,
      fayda_fin: "",
      attached_resident_id: "",
      has_primary_domicile: false,
      primary_property_id: undefined,
      primary_property_code: undefined,
    });
  };

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (ownerData.fayda_fin && ownerData.fayda_fin.trim().length >= 4) {
        performFinLookup(ownerData.fayda_fin);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [ownerData.fayda_fin]);

  const set = (field: keyof OwnerData, value: any) =>
    setOwnerData({ ...ownerData, [field]: value });

  const handleFaydaVerified = (claims: any) => {
    setOwnerData({
      ...ownerData,
      first_name: claims.first_name || ownerData.first_name,
      middle_name: claims.middle_name || ownerData.middle_name,
      last_name: claims.last_name || ownerData.last_name,
      gender: claims.gender || ownerData.gender,
      date_of_birth: claims.dob || ownerData.date_of_birth,
      phone: claims.phone || ownerData.phone,
      fayda_fin: claims.fayda_fin || ownerData.fayda_fin,
    });
    if (claims.fayda_fin) {
      performFinLookup(claims.fayda_fin, true);
    }
  };

  const handleScenarioChange = (newScenario: ResidencyScenario) => {
    setScenario(newScenario);
    if (newScenario === "on_site_resident") {
      const jur = selectedBlock?.jurisdiction;
      const jurName =
        (jur?.type === "blokii" || jur?.type === "block"
          ? jur?.parent?.name
          : jur?.name) || jur?.name || "";
      const parentJurName =
        jur?.parent?.parent?.name || jur?.parent?.name || "";
      setOwnerData({
        ...ownerData,
        residency_scenario: "on_site_resident",
        is_local_resident: true,
        kebele: jurName,
        commuter_home_city: parentJurName,
      });
    } else if (newScenario === "intra_city_resident") {
      setOwnerData({
        ...ownerData,
        residency_scenario: "intra_city_resident",
        is_local_resident: true,
      });
    } else {
      setOwnerData({
        ...ownerData,
        residency_scenario: "external_commuter",
        is_local_resident: false,
      });
    }
  };

  // Read dynamic field visibility toggles from the database-backed schema
  const { data: fullSchema } = usePropertyTypeFullSchema(
    propertyTypeId ? Number(propertyTypeId) : undefined
  );

  const isVisible = (fieldKey: string) => {
    const lockedRequired = [
      "first_name",
      "middle_name",
      "phone",
      "fayda_fin",
      "last_name",
      "gender",
      "date_of_birth",
      "nationality",
      "mother_name",
      "birth_place",
      "marital_status",
      "ownership_type",
      "acquisition_method",
    ];
    if (lockedRequired.includes(fieldKey)) return true;
    if (!fullSchema) return true;
    const field = fullSchema.stakeholder_identity?.find((f) => f.key === fieldKey);
    if (field) return field.enabled;
    const disabled = fullSchema.disabled_core_fields?.find((f) => f.key === fieldKey);
    if (disabled) return false;
    return true;
  };

  return (
    <div className="space-y-5 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-app-accent text-white flex items-center justify-center font-black text-[10px] rounded-none">
            {index + 1}
          </div>
          <h4 className="text-[12px] font-black text-app-dark uppercase tracking-wide">
            {index === 0
              ? (generatesResidencyLedger ? t("Primary Property Owner / Household Head", "ዋና ባለ ቤት / የቤተሰብ ራስ", "Abbaa Qabeenyaa Jalqabaa / Miseensa Maatii") : t("Authorized Representative / Organization Stakeholder", "ፈቃድ የተሰጠው ወኪል / ድርጅት ባለ ድርሻ", "Bakka Bu'aa Mirga Kenname"))
              : `${t("Joint Co-Owner", "የጋራ ባለ ቤት", "Abbaa Qabeenyaa Waliin")} ${index + 1}`}
          </h4>
        </div>
        {showRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="flex items-center gap-1.5 px-2.5 py-1 text-app-accent hover:bg-app-accent/5 text-[11px] font-bold transition-colors rounded-none cursor-pointer uppercase tracking-wider"
          >
            <Trash2 size={12} /> {t("Remove Co-Owner", "የጋራ ባለ ቤት አስወጣ", "Abbaa Qabeenyaa Waliin Haqi")}
          </button>
        )}
      </div>

      <div className="space-y-4">
        {/* SECTION 1: NATIONAL ID (FAYDA FIN) INTAKE BAR (MANDATORY FIRST STEP) */}
        <div className="bg-slate-50 border border-slate-300 p-3.5 space-y-2.5 rounded-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 bg-app-dark text-white font-black text-[10.5px] flex items-center justify-center">1</span>
              <span className="text-[11.5px] font-black text-app-dark uppercase tracking-wide">
                {t("National ID / Fayda FIN Verification (First Step)", "ብሔራዊ መታወቂያ / ፋይዳ FIN ማረጋገጫ (የመጀመሪያ ደረጃ)", "Mirkaneessa FIN / ID Biyyoolessaa (Tarkaanfii 1ffaa)")}
              </span>
            </div>
            <FaydaOidcConnectButton label={t("Import via Fayda OIDC", "በፋይዳ OIDC አስመጣ", "Fayda OIDC")} />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={ownerData.fayda_fin || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  set("fayda_fin", val);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    performFinLookup(ownerData.fayda_fin || "", true);
                  }
                }}
                placeholder={t("Enter National ID / Fayda FIN (e.g. et-v-123-123)", "ብሔራዊ መታወቂያ / ፋይዳ ቁጥር ያስገቡ", "Lakk. ID Biyyoolessaa / Fayda Galchaa")}
                className="w-full h-10 px-3 bg-white border border-slate-300 text-[12px] font-mono font-bold uppercase text-app-dark focus:outline-none focus:border-app-accent rounded-none"
              />
              {finLookupLoading && (
                <div className="absolute right-3 top-2.5">
                  <Loader2 size={16} className="animate-spin text-app-accent" />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => performFinLookup(ownerData.fayda_fin || "", true)}
              disabled={finLookupLoading || !ownerData.fayda_fin || ownerData.fayda_fin.trim().length < 2}
              className="px-4 h-10 bg-app-dark hover:bg-black text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 rounded-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Search size={14} />
              <span>{t("Verify / Lookup ID", "መታወቂያ አረጋግጥ", "ID Mirkaneessi")}</span>
            </button>

            {ownerData.fayda_fin && (
              <button
                type="button"
                onClick={handleClearFin}
                title={t("Clear ID and reset scenario", "መታወቂያ አጽዳ", "Qulqulleessi")}
                className="px-3 h-10 bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-bold uppercase flex items-center justify-center gap-1 rounded-none cursor-pointer transition-colors"
              >
                <RotateCcw size={13} />
                <span className="hidden sm:inline">{t("Clear", "አጽዳ", "Haqi")}</span>
              </button>
            )}
          </div>
        </div>

        {/* SECTION 2: DYNAMIC RESIDENCY SCENARIO DETERMINATION */}
        {generatesResidencyLedger ? (
          <div className="space-y-3">
            {/* 2.1: Loading State */}
            {finLookupLoading && (
              <div className="p-3 bg-slate-50 border border-slate-300 text-[11.5px] flex items-center gap-2.5 text-app-dark rounded-none">
                <Loader2 size={16} className="animate-spin text-app-accent shrink-0" />
                <span className="font-bold">
                  {t("Querying Gelan Municipal Database for property and residency records...", "የማዘጋጃ ቤት መዝገብ በመፈለግ ላይ...", "Galmee Magaalaa Keessaa Barbaadaa Jira...")}
                </span>
              </div>
            )}

            {/* 2.2: Idle State (No ID yet) */}
            {!finLookupLoading && lookupStatus === "idle" && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 text-[11.5px] flex items-start gap-2.5 text-slate-600 rounded-none">
                <HelpCircle size={16} className="text-app-muted shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-app-dark">
                    {t("Step 1: Enter Citizen's National ID Above", "ደረጃ 1፡ ከላይ የዜጋውን ብሔራዊ መታወቂያ ያስገቡ", "Tarkaanfii 1: Lakk. ID Biyyoolessaa Olitti Galchaa")}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t("The system will inspect municipal records and automatically configure whether this is an On-Site primary domicile, an In-City secondary property, or a commuter profile.", "ስርዓቱ የቀድሞ ይዞታዎችን በመፈተሽ በቦታው ነዋሪ፣ በከተማ ነዋሪ ወይም የውጭ ባለይዞታ መሆኑን ይወስናል።", "Sirnichi qabeenya duraanii ilaaluun haala jireenyaa ofumaan murteessa.")}
                  </p>
                </div>
              </div>
            )}

            {/* 2.3: CASE A — Already has On-Site Primary Residence in Gelan */}
            {!finLookupLoading && lookupStatus === "found_with_onsite" && resolvedPersonInfo && (
              <div className="p-3.5 bg-emerald-50 border-2 border-emerald-500 rounded-none space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={17} className="text-emerald-700 shrink-0" />
                    <span className="font-black text-[12px] text-emerald-950 uppercase tracking-wide">
                      {t("Case A: Primary Residence Already Registered in Gelan", "ጉዳይ ሀ፡ በከተማው ዋና መኖሪያ አስቀድሞ ተመዝግቧል", "Haala A: Manni Jireenyaa Duraa Galmaa'eera")}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-700 text-white text-[10px] font-mono font-bold uppercase rounded-none">
                    {t("In-City Secondary Holding", "በከተማ ውስጥ ተጨማሪ ይዞታ", "Qabeenya Dabalataa Magaalaa")}
                  </span>
                </div>

                <div className="text-[11.5px] text-emerald-900 space-y-1">
                  <p>
                    <span className="font-bold">{t("Citizen Profile:", "የዜጋ መረጃ:", "Ibsa Lammii:")}</span> {resolvedPersonInfo.fullName} (
                    <span className="font-mono font-bold">{ownerData.fayda_fin}</span>)
                  </p>
                  <p>
                    <span className="font-bold">{t("Primary Domicile on File:", "በስርዓቱ የተመዘገበ ዋና መኖሪያ:", "Mana Jireenyaa Duraa:")}</span>{" "}
                    <span className="font-bold underline">{resolvedPersonInfo.primaryPropertyCode || "Primary Property"}</span>{" "}
                    ({resolvedPersonInfo.primaryJurisdiction || "Gelan"}).
                  </p>
                  <p className="text-[11px] text-emerald-800 bg-emerald-100/70 p-2 border-l-2 border-emerald-600 mt-1.5">
                    <strong>{t("System Determination:", "የስርዓት ውሳኔ:", "Murtee Sirnaa:")}</strong>{" "}
                    {t("Under Gelan municipal regulations, each citizen may only maintain ONE primary on-site residence. Because this citizen already holds a primary residence at", "በገላን ማዘጋጃ ቤት ደንብ መሰረት አንድ ዜጋ አንድ ዋና መኖሪያ ብቻ ነው የሚኖረው። ይህ ዜጋ አስቀድሞ ዋና መኖሪያ ስላለው ይህ ይዞታ", "Seera magaalaatiin namni tokko mana jireenyaa duraa tokko qofa qabaata. Kanaaf qabeenyi kun")} <strong>{resolvedPersonInfo.primaryPropertyCode || "their registered home"}</strong>, {t("this parcel is designated as an In-City Secondary Holding. Only the National ID is required (Kebele ID is already verified on file).", "ይህ ይዞታ በከተማ ውስጥ ተጨማሪ ይዞታ ተብሎ ይመዘገባል። ብሔራዊ መታወቂያ ብቻ በቂ ነው (የቀበሌ መታወቂያ በፋይል ውስጥ አለ)።", "qabeenya dabalataa ta'ee galmaa'a. ID Biyyoolessaa qofti gahaadha.")}
                  </p>
                </div>
              </div>
            )}

            {/* 2.4: CASE B — Found in DB, but ONLY has In-City secondary holdings (NO On-Site residence yet) */}
            {!finLookupLoading && lookupStatus === "found_secondary_only" && (
              <div className="p-3.5 bg-amber-50 border-2 border-amber-500 rounded-none space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200 pb-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={17} className="text-amber-700 shrink-0" />
                    <span className="font-black text-[12px] text-amber-950 uppercase tracking-wide">
                      {t("Case B: Existing Property Owner — No Primary Residence on File", "ጉዳይ ለ፡ ነባር ባለይዞታ — ዋና መኖሪያ አልተመዘገበም", "Haala B: Abbaa Qabeenyaa — Manni Duraa Hin Galmoofne")}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-amber-600 text-white text-[10px] font-mono font-bold uppercase rounded-none">
                    {t("Residency Confirmation Required", "የመኖሪያ ማረጋገጫ ያስፈልጋል", "Mirkaneessi Barbaachisa")}
                  </span>
                </div>

                <div className="text-[11.5px] text-amber-900 space-y-1">
                  <p>
                    {t("Citizen profile found for", "የዜጋው መረጃ ተገኝቷል ለ", "Ibsi lammii argameera:")} <strong>{resolvedPersonInfo?.fullName}</strong> ({existingPropertiesList.length} {t("existing property(ies) in Gelan", "ነባር ይዞታዎች በገላን", "qabeenya magaalaa keessatti")}: {existingPropertiesList.map((p) => p.code).join(", ")}).
                  </p>
                  <p className="text-amber-800 font-bold">
                    {t("You do not have any on-site primary residency record yet in the city. Do you live in this property as your primary home?", "በከተማው እስካሁን ምንም የተመዘገበ ዋና መኖሪያ የለዎትም። በዚህ ይዞታ ላይ ይኖራሉ?", "Magaalaa keessatti gandi jireenyaa duraa hin galmoofne. Qabeenya kana irratti ni jiraattaa?")}
                  </p>
                </div>

                {/* Interactive Question Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleScenarioChange("on_site_resident")}
                    className={`p-3 text-left border rounded-none cursor-pointer transition-all ${
                      scenario === "on_site_resident"
                        ? "bg-app-dark text-white border-app-dark shadow-xs"
                        : "bg-white text-app-dark border-amber-300 hover:border-app-dark"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-black uppercase tracking-wide">
                        {t("YES — I LIVE IN THIS PROPERTY", "አዎ — በዚህ ይዞታ እኖራለሁ", "EYYEE — ASIAN JIRAADHA")}
                      </span>
                      {scenario === "on_site_resident" && <CheckCircle2 size={16} className="text-app-success" />}
                    </div>
                    <p className={`text-[10.5px] mt-1 ${scenario === "on_site_resident" ? "text-slate-200" : "text-slate-600"}`}>
                      {t("Designates this parcel as your primary home domicile. Must attach Kebele ID and enter Kebele ID number.", "ይህንን ይዞታ ዋና መኖሪያ ያደርገዋል። የቀበሌ መታወቂያ እና የቀበሌ መታወቂያ ቁጥር ማያያዝ ግዴታ ነው።", "Mana jireenyaa duraa taasisa. ID Gandaa fi lakk. ID gandaa barbaada.")}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleScenarioChange("intra_city_resident")}
                    className={`p-3 text-left border rounded-none cursor-pointer transition-all ${
                      scenario === "intra_city_resident"
                        ? "bg-app-dark text-white border-app-dark shadow-xs"
                        : "bg-white text-app-dark border-amber-300 hover:border-app-dark"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-black uppercase tracking-wide">
                        {t("NO — IN-CITY SECONDARY HOLDING", "አይ — በከተማ ውስጥ ተጨማሪ ይዞታ ነው", "LAKKI — QABEENYA DABALATAATI")}
                      </span>
                      {scenario === "intra_city_resident" && <CheckCircle2 size={16} className="text-app-success" />}
                    </div>
                    <p className={`text-[10.5px] mt-1 ${scenario === "intra_city_resident" ? "text-slate-200" : "text-slate-600"}`}>
                      {t("Registers as another secondary holding in Gelan. Only National ID is required.", "በገላን ሌላ ተጨማሪ ይዞታ ሆኖ ይመዘገባል። ብሔራዊ መታወቂያ ብቻ በቂ ነው።", "Qabeenya dabalataa biraa ta'ee galmaa'a. ID Biyyoolessaa qofti gahaadha.")}
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* 2.5: CASE C — Not Found in Gelan DB / Brand New Citizen */}
            {!finLookupLoading && lookupStatus === "not_found" && (
              <div className="p-3.5 bg-slate-50 border border-slate-300 rounded-none space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert size={17} className="text-slate-700 shrink-0" />
                    <span className="font-black text-[12px] text-app-dark uppercase tracking-wide">
                      {t("Case C: New Citizen Registration — No Prior Records Found", "ጉዳይ ሐ፡ አዲስ ዜጋ — የቀድሞ መዝገብ አልተገኘም", "Haala C: Lammii Haaraa — Galmeen Duraa Hin Argamne")}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-slate-200 text-slate-800 text-[10px] font-mono font-bold uppercase rounded-none">
                    {t("Select Residency Scenario", "የመኖሪያ ሁኔታ ይምረጡ", "Haala Jireenyaa Filadhaa")}
                  </span>
                </div>

                <p className="text-[11.5px] text-slate-700">
                  {t("No previous municipal property or residency records were found for this National ID. Please choose the applicable scenario for this property:", "ለዚህ ብሔራዊ መታወቂያ የቀድሞ የይዞታ ወይም የመኖሪያ መዝገብ አልተገኘም። እባክዎ ለዚህ ይዞታ ተገቢውን ሁኔታ ይምረጡ፡", "Lakk. ID Biyyoolessaa kanaaf galmeen duraa hin argamne. Haala sirrii ta'e filadhaa:")}
                </p>

                {/* 3-Way Scenario Selector */}
                <ResidencyScenarioSelector
                  scenario={scenario}
                  onSelectScenario={handleScenarioChange}
                />
              </div>
            )}

            {/* Active Scenario Subsection Content */}
            {scenario === "on_site_resident" && (
              <OnSiteResidentSection
                ownerData={ownerData}
                setOwnerData={setOwnerData}
                hasId={hasId}
                setHasId={setHasId}
                selectedBlock={selectedBlock}
              />
            )}

            {scenario === "intra_city_resident" && (
              <IntraCityResidentSection
                ownerData={ownerData}
                setOwnerData={setOwnerData}
              />
            )}

            {scenario === "external_commuter" && (
              <ExternalCommuterSection
                ownerData={ownerData}
                setOwnerData={setOwnerData}
                ownerFiles={ownerFiles}
                setOwnerFiles={setOwnerFiles}
              />
            )}
          </div>
        ) : (
          <NonResStakeholderSection
            ownerData={ownerData}
            setOwnerData={setOwnerData}
            ownerFiles={ownerFiles}
            setOwnerFiles={setOwnerFiles}
          />
        )}

        {/* Top Level: Left Biometric Photo + Right Legal Names & Demographics */}
        <div className="flex flex-col lg:flex-row gap-4 items-stretch">
          <div className="w-full sm:w-36 lg:w-40 shrink-0 self-stretch flex flex-col">
            <BiometricPhotoCard
              photoFile={ownerFiles.photoFile}
              onPhotoSelected={(f) => setOwnerFiles({ ...ownerFiles, photoFile: f })}
              className="w-full h-full"
            />
          </div>

          <div className="flex-1 min-w-0 w-full space-y-2.5">
            <FormSection title={t("FULL LEGAL NAME & CITIZEN IDENTITY", "ሙሉ ሕጋዊ ስም እና ዜጋ ማንነት", "MAQAA SEERAA FI EENYUMMAA LAMMII")} />
            <FormGrid cols={3}>
              {isVisible("first_name") && (
                <FormField label={t("First Name", "የራስ ስም", "Maqaa Dura")} required>
                  <FormInput
                    type="text"
                    value={ownerData.first_name || ""}
                    onChange={(e) => set("first_name", e.target.value)}
                    placeholder="e.g. Dawit"
                  />
                </FormField>
              )}

              {isVisible("middle_name") && (
                <FormField label={t("Father's Name (Middle)", "የአባት ስም", "Maqaa Abbaa")} required>
                  <FormInput
                    type="text"
                    value={ownerData.middle_name || ""}
                    onChange={(e) => set("middle_name", e.target.value)}
                    placeholder="e.g. Bekele"
                  />
                </FormField>
              )}

              {isVisible("last_name") && (
                <FormField label={t("Grandfather's Name (Last)", "የአያት ስም", "Maqaa Gurraachaa")}>
                  <FormInput
                    type="text"
                    value={ownerData.last_name || ""}
                    onChange={(e) => set("last_name", e.target.value)}
                    placeholder="e.g. Tadesse"
                  />
                </FormField>
              )}

              {isVisible("gender") && (
                <FormField label={t("Gender", "ፆታ", "Saala")}>
                  <FormSelect
                    value={ownerData.gender || ""}
                    onChange={(e) => set("gender", e.target.value)}
                    aria-label="Gender"
                  >
                    <option value="">{t("Select Gender", "ፆታ ይምረጡ", "Saala Filadhaa")}</option>
                    <option value="male">{t("Male", "ወንድ", "Dhiira")}</option>
                    <option value="female">{t("Female", "ሴት", "Dubartii")}</option>
                  </FormSelect>
                </FormField>
              )}

              {isVisible("date_of_birth") && (
                <FormField label={t("Date of Birth (Fayda Synced)", "የልደት ቀን (ፋይዳ)", "Guyyaa Dhalootaa")}>
                  <FormInput
                    type="date"
                    value={ownerData.date_of_birth || ""}
                    onChange={(e) => set("date_of_birth", e.target.value)}
                  />
                </FormField>
              )}

              {isVisible("phone") && (
                <FormField label={t("Mobile Telephone (Primary)", "ዋና ስልክ ቁጥር", "Lakkoofsa Bilbilaa")}>
                  <FormInput
                    type="text"
                    value={ownerData.phone || ""}
                    onChange={(e) => set("phone", e.target.value)}
                    placeholder="09..."
                  />
                </FormField>
              )}

              {isVisible("fayda_fin") && (
                <FormField label={t("Fayda FIN / National ID Number", "ፋይዳ FIN / ብሔራዊ መታወቂያ", "Fayda FIN / Lakk. ID Biyyoolessa")} required>
                  <div className="h-9 px-3 bg-slate-100 border border-slate-300 flex items-center justify-between text-[11.5px] font-mono font-bold text-app-dark rounded-none">
                    <span className="uppercase">{ownerData.fayda_fin || t("Pending Input Above", "ከላይ ያስገቡ", "Olitti Galchaa")}</span>
                    {ownerData.fayda_fin ? <CheckCircle2 size={13} className="text-app-success shrink-0" /> : null}
                  </div>
                </FormField>
              )}

              {isVisible("nationality") && (
                <FormField label={t("Nationality", "ዜግነት", "Biyyummaa")}>
                  <FormInput
                    type="text"
                    value={ownerData.nationality || "Ethiopian"}
                    onChange={(e) => set("nationality", e.target.value)}
                  />
                </FormField>
              )}
            </FormGrid>
          </div>
        </div>

        {/* Demographics & Civil Registry Details */}
        <div className="space-y-2">
          <FormSection title={t("DEMOGRAPHICS & CIVIL REGISTRY DETAILS", "የሕዝብ ቆጠራ እና ሲቪል ምዝገባ", "IBSA LAMMII FI GALMEE HAWAASAA")} />
          <FormGrid cols={3}>
            {isVisible("mother_name") && (
              <FormField label={t("Mother's Full Legal Name", "የእናት ሙሉ ሕጋዊ ስም", "Maqaa Heeruma Haadha")}>
                <FormInput
                  type="text"
                  value={ownerData.mother_name || ""}
                  onChange={(e) => set("mother_name", e.target.value)}
                  placeholder="e.g. Almaz Kebede"
                />
              </FormField>
            )}

            {isVisible("birth_place") && (
              <FormField label={t("Place of Birth", "የትውልድ ቦታ", "Bakka Dhalootaa")}>
                <FormInput
                  type="text"
                  value={ownerData.birth_place || ""}
                  onChange={(e) => set("birth_place", e.target.value)}
                  placeholder="e.g. Gelan / Addis Ababa"
                />
              </FormField>
            )}

            {isVisible("marital_status") && (
              <FormField label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Fuudhaa Heerumaa")}>
                <FormSelect
                  value={ownerData.marital_status || ""}
                  onChange={(e) => set("marital_status", e.target.value)}
                  aria-label="Marital Status"
                >
                  <option value="">{t("Select Status", "ሁኔታ ይምረጡ", "Haala Filadhaa")}</option>
                  <option value="single">{t("Single", "ያላገባ", "Heeruma Hin Gaggeessin")}</option>
                  <option value="married">{t("Married", "ያገባ / ያገባች", "Fuudhee / Heerumte")}</option>
                  <option value="divorced">{t("Divorced", "የፋቱ", "Gaabbii Fuudhaa")}</option>
                  <option value="widowed">{t("Widowed", "ባሏ / ሚስቱ ሞቶ / ሞታ", "Warraan Du'e")}</option>
                </FormSelect>
              </FormField>
            )}

            {isVisible("occupation") && (
              <FormField label={t("Current Occupation / Trade", "ሥራ / ንግድ", "Hojii / Daldala")}>
                <FormInput
                  type="text"
                  value={ownerData.occupation || ""}
                  onChange={(e) => set("occupation", e.target.value)}
                  placeholder="e.g. Civil Servant / Trader"
                />
              </FormField>
            )}

            <FormField label={t("Blood Group", "የደም ዓይነት", "Gosa Dhiigaa")}>
              <FormSelect
                value={ownerData.blood_group || ""}
                onChange={(e) => set("blood_group", e.target.value)}
                aria-label="Blood Group"
              >
                <option value="">-- {t("Not Specified", "ያልተገለጸ", "Hin Murtoofne")} --</option>
                <option value="A+">A+ (Positive)</option>
                <option value="A-">A- (Negative)</option>
                <option value="B+">B+ (Positive)</option>
                <option value="B-">B- (Negative)</option>
                <option value="AB+">AB+ (Positive)</option>
                <option value="AB-">AB- (Negative)</option>
                <option value="O+">O+ (Positive)</option>
                <option value="O-">O- (Negative)</option>
              </FormSelect>
            </FormField>

            <FormField label={t("Disability Status", "የአካል ጉዳት ሁኔታ", "Haala Miidhama Qaamaa")}>
              <FormSelect
                value={ownerData.disability_status || "none"}
                onChange={(e) => set("disability_status", e.target.value)}
                aria-label="Disability Status"
              >
                <option value="none">{t("None / No Disability", "የለም / አካል ጉዳት የለም", "Homaa Hin Jiru")}</option>
                <option value="visual">{t("Visual Impairment", "የማየት እክል", "Miidhama Agartuu")}</option>
                <option value="hearing">{t("Hearing Impairment", "የመስማት እክል", "Miidhama Dhageettii")}</option>
                <option value="physical">{t("Physical / Mobility", "የእንቅስቃሴ እክል", "Miidhama Qaamaa")}</option>
                <option value="other">{t("Other", "ሌላ", "Biroo")}</option>
              </FormSelect>
            </FormField>
          </FormGrid>
        </div>

        {/* Emergency Contact — Residential Domain Only */}
        {generatesResidencyLedger && (isVisible("emergency_contact_name") || isVisible("emergency_contact_phone")) && (
          <div className="space-y-2">
            <FormSection title={t("EMERGENCY CONTACT SPECIFICATIONS", "የአደጋ ጊዜ ርክክብ", "IBSA QU'ANNOO HATATTAMAA")} />
            <FormGrid cols={3}>
              {isVisible("emergency_contact_name") && (
                <FormField label={t("Emergency Contact Full Name", "የአደጋ ጊዜ ርክክብ ሙሉ ስም", "Maqaa Guutuu Nama Qu'annaa Hatattamaa")}>
                  <FormInput
                    type="text"
                    value={ownerData.emergency_contact_name || ""}
                    onChange={(e) => set("emergency_contact_name", e.target.value)}
                    placeholder="e.g. Martha Tadesse"
                  />
                </FormField>
              )}

              {isVisible("emergency_contact_phone") && (
                <FormField label={t("Emergency Contact Phone Number", "የአደጋ ጊዜ ርክክብ ስልክ", "Lakk. Bilbilaa Hatattamaa")}>
                  <FormInput
                    type="text"
                    value={ownerData.emergency_contact_phone || ""}
                    onChange={(e) => set("emergency_contact_phone", e.target.value)}
                    placeholder="09..."
                  />
                </FormField>
              )}
            </FormGrid>
          </div>
        )}

        {/* Title Deed & Holding Documents */}
        <div className="space-y-2">
          <FormSection title={t("TITLE DEED & HOLDING DOCUMENTS", "የርስት ሰነዶች", "SANADAALEE MIRGA QABIYYEE")} />
          <FormGrid cols={3}>
            {isVisible("ownership_type") && (
              <FormField label={t("Ownership Tenure Model", "የባለ ቤትነት ዓይነት", "Gosa Qabiyyee")}>
                <FormSelect
                  value={ownerData.ownership_type || "sole"}
                  onChange={(e) => {
                    const newType = e.target.value;
                    if (newType === "sole") {
                      setOwnerData({
                        ...ownerData,
                        ownership_type: newType,
                        ownership_share: "1",
                      });
                    } else {
                      set("ownership_type", newType);
                    }
                  }}
                  aria-label="Ownership Tenure Model"
                >
                  <option value="sole">{t("Sole Ownership (100%)", "ሙሉ ባለ ቤትነት (100%)", "Qabiyyee Kophaa (100%)")}</option>
                  <option value="joint">{t("Joint Household Ownership", "የጋራ ቤተሰባዊ ባለ ቤትነት", "Qabiyyee Waliin Maatii")}</option>
                  <option value="co_ownership">{t("Tenancy-in-Common (Fractional)", "ፍርቃዊ ባለ ቤትነት", "Qabiyyee Hirmaannaa")}</option>
                  <option value="government_assigned">{t("Government Entity / Assigned", "መንግሥት የሰጠው", "Mootummaan Kenname")}</option>
                </FormSelect>
              </FormField>
            )}

            {isVisible("ownership_share") && (
              <FormField
                label={t("Ownership Equity Share (0.00 – 1.00)", "የባለ ቤትነት ድርሻ", "Qooda Qabiyyee")}
                hint={
                  ownerData.ownership_type === "sole" || !ownerData.ownership_type
                    ? t("Fixed at 1.00 (100%) for Sole Ownership", "ለሙሉ ባለቤትነት በ 1.00 (100%) የተወሰነ", "Qabiyyee kophaaf 1.00 irratti kan murtaa'e")
                    : undefined
                }
              >
                <FormInput
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="1.00"
                  disabled={ownerData.ownership_type === "sole" || !ownerData.ownership_type}
                  value={
                    ownerData.ownership_type === "sole" || !ownerData.ownership_type
                      ? "1"
                      : (ownerData.ownership_share ?? "1")
                  }
                  onChange={(e) => set("ownership_share", e.target.value)}
                  placeholder="1.00"
                  className={
                    ownerData.ownership_type === "sole" || !ownerData.ownership_type
                      ? "bg-slate-100 text-app-muted cursor-not-allowed font-mono font-bold"
                      : "font-mono font-bold"
                  }
                />
              </FormField>
            )}

            {isVisible("acquisition_method") && (
              <FormField label={t("Title Acquisition Method", "የርስት አሰጣጥ ዘዴ", "Haala Argannoo Mirga Qabiyyee")}>
                <FormSelect
                  value={ownerData.acquisition_method || "purchase"}
                  onChange={(e) => set("acquisition_method", e.target.value)}
                  aria-label="Title Acquisition Method"
                >
                  <option value="purchase">{t("Direct Purchase", "ግዥ", "Bituu")}</option>
                  <option value="inheritance">{t("Inheritance", "ውርስ", "Dhaaluu")}</option>
                  <option value="gift">{t("Gift / Donation", "ስጦታ / ልገሳ", "Kennaa")}</option>
                  <option value="government_allocation">{t("Government Allocation", "የመንግሥት ምደባ", "Ramaddii Mootummaa")}</option>
                  <option value="court_order">{t("Court Decree / Award", "የፍርድ ቤት ውሳኔ", "Murteen Mana Murtii")}</option>
                </FormSelect>
              </FormField>
            )}

            {isVisible("title_deed_number") && (
              <FormField label={t("Official Title Deed Number", "公式 ርስት ቁጥር", "Lakk Waraqaa Mirga Qabiyyee")}>
                <FormInput
                  type="text"
                  value={ownerData.title_deed_number || ""}
                  onChange={(e) => set("title_deed_number", e.target.value)}
                  placeholder="TD-..."
                />
              </FormField>
            )}

            {isVisible("land_holding_certificate_number") && (
              <FormField label={t("Land Holding Certificate No.", "የቦታ ይዞታ ምስክር ወረቀት ቁ.", "Lakk Waraqaa Mirga Lafaa")}>
                <FormInput
                  type="text"
                  value={ownerData.land_holding_certificate_number || ""}
                  onChange={(e) => set("land_holding_certificate_number", e.target.value)}
                  placeholder="LHC-..."
                />
              </FormField>
            )}
          </FormGrid>
        </div>

        {/* Document Uploads (Strict 4-Column Grid + Compact Uniform Labels) */}
        <div className="space-y-2">
          <FormSection title={t("STAKEHOLDER ATTACHMENTS & DOCUMENT UPLOADS", "የባለ ድርሻ ሰነዶች እና ፋይሎች", "SANADAALEE FI GALMEE QABIYYEE")} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between gap-1 truncate">
                <span className="truncate">{t("National ID / Passport Scan", "ብሔራዊ መታወቂያ / ፓስፖርት", "Eenyummaa Biyyoolessa / Paaspoorta")}</span>
                {scenario === "external_commuter" ? (
                  <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase shrink-0">{t("Required", "አስፈላጊ", "Dirqama")}</span>
                ) : (
                  <span className="text-[8.5px] font-mono text-app-muted font-bold uppercase shrink-0">{t("Recommended", "ተመራጭ", "Filatamaa")}</span>
                )}
              </p>
              <DropzoneUploader
                label={t("Upload ID Document", "መታወቂያ አስገቡ", "Sanadaa Eenyummaa Olkaa'i")}
                accept="image/*,.pdf"
                maxSizeMB={5}
                existingFile={ownerFiles.idCardFile}
                onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, idCardFile: f })}
              />
            </div>

            <div>
              <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between gap-1 truncate">
                <span className="truncate">{t("Kebele ID / Release Letter", "የቀበሌ መታወቂያ / መልቀቂያ ደብዳቤ", "Eenyummaa Gandaa / Xalayaa")}</span>
                {scenario === "on_site_resident" || scenario === "external_commuter" ? (
                  <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase shrink-0">{t("Required", "አስፈላጊ", "Dirqama")}</span>
                ) : lookupStatus === "found_with_onsite" ? (
                  <span className="text-[8.5px] font-mono text-app-success font-bold uppercase shrink-0">{t("On File in Gelan", "በፋይል ውስጥ አለ", "Faayila Keessa")}</span>
                ) : (
                  <span className="text-[8.5px] font-mono text-app-muted font-bold uppercase shrink-0">{t("Optional", "አማራጭ", "Filannoo")}</span>
                )}
              </p>
              <DropzoneUploader
                label={
                  scenario === "on_site_resident"
                    ? t("Upload Kebele ID / Release Letter (Required)", "የቀበሌ ሰነድ አስገቡ (ግዴታ)", "Sanadaa Gandaa Olkaa'i (Dirqama)")
                    : lookupStatus === "found_with_onsite"
                    ? t("Kebele ID Already Verified on File", "የቀበሌ መታወቂያ አስቀድሞ ተረጋግጧል", "ID Gandaa Duraan Mirkanaa'e")
                    : t("Upload Kebele Proof / Letter", "የቀበሌ ሰነድ አስገቡ", "Sanadaa Gandaa Olkaa'i")
                }
                accept="image/*,.pdf"
                maxSizeMB={10}
                existingFile={ownerFiles.kebeleClearanceFile || null}
                onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, kebeleClearanceFile: f })}
              />
            </div>

            <div>
              <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between gap-1 truncate">
                <span className="truncate">{t("Title Deed / Land Holding Document", "ርስት ሰነድ / የቦታ ሰነድ", "Sanadaa Mirga Qabiyyee")}</span>
                <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase shrink-0">{t("Required", "አስፈላጊ", "Dirqama")}</span>
              </p>
              <DropzoneUploader
                label={t("Upload Title Deed", "ርስት ሰነድ አስገቡ", "Waraqaa Mirga Olkaa'i")}
                accept="image/*,.pdf"
                maxSizeMB={10}
                existingFile={ownerFiles.titleDeedFile}
                onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, titleDeedFile: f })}
              />
            </div>

            {/* Dynamic Uploader: Marital Status Verification Document */}
            {ownerData.marital_status && ownerData.marital_status !== "single" && (
              <div className="animate-in fade-in duration-200">
                <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between gap-1 truncate">
                  <span className="truncate">
                    {ownerData.marital_status === "married"
                      ? t("Marriage Certificate", "የጋብቻ ምስክር ወረቀት", "Waraqaa Fuudhaa")
                      : ownerData.marital_status === "divorced"
                      ? t("Divorce Decree", "የፍቺ ውሳኔ", "Murtee Gaabbii Fuudhaa")
                      : t("Death Certificate", "የሞት ምስክር ወረቀት", "Waraqaa Du'aa")}
                  </span>
                  <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase shrink-0">{t("Required", "አስፈላጊ", "Dirqama")}</span>
                </p>
                <DropzoneUploader
                  label={`${t("Upload", "አስገቡ", "Olkaa'i")} ${ownerData.marital_status === "married" ? t("Marriage Certificate", "የጋብቻ ምስክር ወረቀት", "Waraqaa Fuudhaa") : ownerData.marital_status === "divorced" ? t("Divorce Decree", "የፍቺ ውሳኔ", "Murtee Gaabbii") : t("Succession Proof", "የወራሽ ማስረጃ", "Ragaa Dhaalaa")}`}
                  accept="image/*,.pdf"
                  maxSizeMB={10}
                  existingFile={ownerFiles.maritalStatusFile || null}
                  onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, maritalStatusFile: f })}
                />
              </div>
            )}

            {/* Dynamic Uploader: Acquisition Method Verification Document */}
            {ownerData.acquisition_method && (
              <div className="animate-in fade-in duration-200">
                <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between gap-1 truncate">
                  <span className="truncate">
                    {ownerData.acquisition_method === "purchase"
                      ? t("Sales Contract Document", "የሽያጭ ውል ሰነድ", "Sanadaa Waliigaltee Gurguurtaa")
                      : ownerData.acquisition_method === "inheritance"
                      ? t("Inheritance Order Document", "የወርስ ትዕዛዝ ሰነድ", "Sanadaa Dhaalaa")
                      : ownerData.acquisition_method === "gift"
                      ? t("Donation Deed Document", "የስጦታ ሰነድ", "Sanadaa Kennaa")
                      : ownerData.acquisition_method === "government_allocation"
                      ? t("Allocation Grant Letter", "የምደባ ደብዳቤ", "Xalayaa Ramaddii")
                      : t("Court Award Document", "የፍርድ ቤት ሰነድ", "Sanadaa Mana Murtii")}
                  </span>
                  <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase shrink-0">{t("Required", "አስፈላጊ", "Dirqama")}</span>
                </p>
                <DropzoneUploader
                  label={`${t("Upload", "አስገቡ", "Olkaa'i")} ${ownerData.acquisition_method === "purchase" ? t("Sales Agreement", "የሽያጭ ውል", "Waliigaltee Gurguurtaa") : ownerData.acquisition_method === "inheritance" ? t("Inheritance Order", "የወርስ ትዕዛዝ", "Ajaja Dhaalaa") : ownerData.acquisition_method === "gift" ? t("Gift Deed", "የስጦታ ሰነድ", "Sanadaa Kennaa") : ownerData.acquisition_method === "government_allocation" ? t("Allocation Letter", "የምደባ ደብዳቤ", "Xalayaa Ramaddii") : t("Court Award", "የፍርድ ቤት ውሳኔ", "Murteen Mana Murtii")}`}
                  accept="image/*,.pdf"
                  maxSizeMB={10}
                  existingFile={ownerFiles.acquisitionMethodFile || null}
                  onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, acquisitionMethodFile: f })}
                />
              </div>
            )}

            {/* Dynamic Uploader: Joint / Co-Ownership Agreement Document */}
            {(ownerData.ownership_type === "joint" || ownerData.ownership_type === "co_ownership") && (
              <div className="animate-in fade-in duration-200">
                <p className="text-[10.5px] font-bold text-app-dark mb-1 flex items-center justify-between gap-1 truncate">
                  <span className="truncate">{t("Co-Ownership Agreement", "የጋራ ባለ ቤትነት ስምምነት", "Waliigaltee Qabiyyee Waliin")}</span>
                  <span className="text-[8.5px] font-mono text-app-accent font-bold uppercase shrink-0">{t("Required", "አስፈላጊ", "Dirqama")}</span>
                </p>
                <DropzoneUploader
                  label={t("Upload Co-Ownership Agreement", "የጋራ ባለ ቤትነት ስምምነት አስገቡ", "Waliigaltee Olkaa'i")}
                  accept="image/*,.pdf"
                  maxSizeMB={10}
                  existingFile={ownerFiles.ownershipTypeFile || null}
                  onFileSelected={(f) => setOwnerFiles({ ...ownerFiles, ownershipTypeFile: f })}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DynamicStakeholderForm({
  ownerEnabled,
  setOwnerEnabled,
  ownerDataList,
  setOwnerDataList,
  ownerFilesList,
  setOwnerFilesList,
  hasId,
  setHasId,
  selectedBlock,
  propertyTypeId,
  generatesResidencyLedger = true,
}: StakeholderFormProps & { generatesResidencyLedger?: boolean }) {
  const { t } = useTrilingual();

  React.useEffect(() => {
    if (ownerDataList.length === 0) {
      setOwnerDataList([{ ...EMPTY_OWNER_ENTRY }]);
      setOwnerFilesList([{ ...EMPTY_OWNER_FILES_ENTRY }]);
    }
  }, [ownerDataList.length, setOwnerDataList, setOwnerFilesList]);

  const primaryOwnershipType = ownerDataList[0]?.ownership_type || "sole";
  const allowCoOwners = primaryOwnershipType === "joint" || primaryOwnershipType === "co_ownership";

  const addOwner = () => {
    setOwnerDataList([...ownerDataList, { ...EMPTY_OWNER_ENTRY, ownership_type: primaryOwnershipType }]);
    setOwnerFilesList([...ownerFilesList, { ...EMPTY_OWNER_FILES_ENTRY }]);
  };

  const removeOwner = (idx: number) => {
    setOwnerDataList(ownerDataList.filter((_, i) => i !== idx));
    setOwnerFilesList(ownerFilesList.filter((_, i) => i !== idx));
  };

  const updateOwner = (idx: number, data: OwnerData) => {
    setOwnerDataList(ownerDataList.map((d, i) => (i === idx ? data : d)));
  };

  const updateFiles = (idx: number, files: OwnerFiles) => {
    setOwnerFilesList(ownerFilesList.map((f, i) => (i === idx ? files : f)));
  };

  return (
    <div className="bg-white border border-slate-200 mt-4 rounded-none shadow-xs">
      {/* Container Header with Enable/Disable Checkbox */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2">
          <Users size={14} className="text-app-accent" />
          <h2 className="text-[12px] font-black text-app-dark uppercase tracking-wide">
            {generatesResidencyLedger
              ? t("Primary Property Owner & Household Head Intake", "ዋና ባለ ቤት እና የቤተሰብ ራስ ቅበላ", "Fudhannoo Abbaa Qabeenyaa Jalqabaa")
              : t("Primary Stakeholder & Organization Representative Intake", "ዋና ባለ ድርሻ እና ድርጅት ወኪል ቅበላ", "Fudhannoo Bakka Bu'aa Ogansiisa")}
          </h2>
        </div>
        <label className="flex items-center gap-2 text-[11px] font-bold text-app-dark cursor-pointer select-none">
          <input
            type="checkbox"
            checked={ownerEnabled}
            onChange={(e) => setOwnerEnabled(e.target.checked)}
            className="w-3.5 h-3.5 accent-app-accent rounded-none cursor-pointer"
          />
          <span>{t("Register Stakeholder Now", "ባለ ድርሻ አሁን ያስመዝግቡ", "Qondaaltota Amma Galmeessi")}</span>
        </label>
      </div>

      {ownerEnabled && (
        <div className="p-4 space-y-6">
          {ownerDataList.map((owner, idx) => (
            <SingleStakeholderItem
              key={idx}
              index={idx}
              ownerData={owner}
              setOwnerData={(d) => updateOwner(idx, d)}
              ownerFiles={ownerFilesList[idx] || EMPTY_OWNER_FILES_ENTRY}
              setOwnerFiles={(f) => updateFiles(idx, f)}
              onRemove={() => removeOwner(idx)}
              showRemove={ownerDataList.length > 1}
              hasId={hasId}
              setHasId={setHasId}
              selectedBlock={selectedBlock}
              propertyTypeId={propertyTypeId}
              generatesResidencyLedger={generatesResidencyLedger}
            />
          ))}

          {/* Add Co-Owner Button: Strictly conditional on Joint or Co-Ownership */}
          {generatesResidencyLedger && allowCoOwners && (
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={addOwner}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-bold text-white bg-app-accent hover:bg-app-accent-dark rounded-none cursor-pointer uppercase tracking-wider transition-colors shadow-xs"
              >
                <Plus size={13} className="text-white" />
                <span>{t("Add Joint Co-Owner", "የጋራ ባለ ቤት ጨምር", "Abbaa Qabeenyaa Waliin Dabaluu")}</span>
              </button>
              <span className="text-[10px] font-mono text-app-muted uppercase">
                {t("Enforced by", "ተፈፃሚ ሁኔታ", "Kan Humnaa")} {primaryOwnershipType === "joint" ? t("Joint Ownership", "የጋራ ባለ ቤትነት", "Qabiyyee Waliin") : t("Tenancy-in-Common", "ፍርቃዊ ባለ ቤትነት", "Qabiyyee Hirmaannaa")}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DynamicStakeholderForm;
