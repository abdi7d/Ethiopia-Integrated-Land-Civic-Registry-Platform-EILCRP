import * as React from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  Users,
  User,
  Briefcase,
  Home,
  Save,
  ChevronLeft,
  IdCard,
  ShieldCheck,
  Building2,
  Phone,
  Calendar,
  Layers,
  MapPin,
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import { residentApi, type Resident } from "../../../../api/residents";
import { propertyApi, type Property } from "../../../../api/properties";
import { useSubmitResidentRequest } from "../../../../hooks/useResidents";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import OdaaLoader from "@/components/common/OdaaLoader";
import {
  FormSection,
  FormGrid,
  FormField as CommonFormField,
  FormInput,
  FormSelect,
} from "@/components/common/forms";
import { BiometricPhotoCard } from "@/components/common/BiometricPhotoCard";
import { DropzoneUploader } from "@/components/ui/DropzoneUploader";
import { useTrilingual } from "@/store/useLanguageStore";
import api from "../../../../api";

export interface OnSiteResidentData {
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  phone: string;
  fayda_fin: string;
  kebele_id_number?: string;
  previous_kebele_name?: string;
  nationality: string;
  marital_status: string;
  mother_name: string;
  birth_place: string;
  occupation: string;
  blood_group: string;
  disability_status: string;
  tenancy_type: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  ownership_share: string;
}

export interface OnSiteResidentFiles {
  photoFile: File | null;
  idCardFile: File | null;
  kebeleClearanceFile?: File | null;
  titleDeedFile: File | null;
  acquisitionMethodFile: File | null;
  maritalStatusFile: File | null;
}

const DEFAULT_RESIDENT_DATA: OnSiteResidentData = {
  first_name: "",
  middle_name: "",
  last_name: "",
  gender: "male",
  date_of_birth: "",
  phone: "",
  fayda_fin: "",
  kebele_id_number: "",
  previous_kebele_name: "",
  nationality: "Ethiopian",
  marital_status: "single",
  mother_name: "",
  birth_place: "",
  occupation: "",
  blood_group: "",
  disability_status: "none",
  tenancy_type: "permanent",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  ownership_share: "1",
};

const DEFAULT_RESIDENT_FILES: OnSiteResidentFiles = {
  photoFile: null,
  idCardFile: null,
  kebeleClearanceFile: null,
  titleDeedFile: null,
  acquisitionMethodFile: null,
  maritalStatusFile: null,
};

export default function ResidentFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = Boolean(id);
  const residentId = id;
  const { t } = useTrilingual();

  const [loading, setLoading] = React.useState(false);
  const [properties, setProperties] = React.useState<Property[]>([]);

  // Top Level: Land Holding & Draft Link
  const [draftApplicationCode, setDraftApplicationCode] = React.useState("");
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<number | "">("");
  const [ownershipStructure, setOwnershipStructure] = React.useState("sole");
  const [titleDeedNumber, setTitleDeedNumber] = React.useState("");
  const [landHoldingCertificateNumber, setLandHoldingCertificateNumber] = React.useState("");
  const [acquisitionMethod, setAcquisitionMethod] = React.useState("purchase");

  // On-Site Residents List (Single Owner = 1, Joint Co-Ownership = multiple)
  const [residents, setResidents] = React.useState<OnSiteResidentData[]>([DEFAULT_RESIDENT_DATA]);
  const [residentFiles, setResidentFiles] = React.useState<OnSiteResidentFiles[]>([DEFAULT_RESIDENT_FILES]);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const submitRequestMut = useSubmitResidentRequest();

  // Fetch properties for cadastral dropdown
  React.useEffect(() => {
    propertyApi.getAll({ per_page: 200 }).then((res) => {
      setProperties(res.data);
    }).catch(() => {});
  }, []);

  // Core function to load and auto-fill owner profile from property draft
  const loadDraftDataForProperty = async (propId: number) => {
    try {
      let ownerData: any = null;
      let propObj: any = null;

      // 1. Try verification crosscheck endpoint
      try {
        const res = await api.get(`/admin/verification/crosscheck/${propId}`);
        const draftOwners = res.data?.draft_owners || [];
        ownerData = draftOwners[0]?.owner_data || res.data?.property?.owner_data;
        propObj = res.data?.property;
      } catch (e) {
        // Fallback to property detail
        try {
          const res = await api.get(`/admin/properties/${propId}`);
          propObj = res.data?.data || res.data;
          const draftOwners = propObj?.draft_owners || [];
          ownerData = draftOwners[0]?.owner_data || propObj?.owner_data;
        } catch {}
      }

      if (ownerData) {
        if (ownerData.ownership_type) setOwnershipStructure(ownerData.ownership_type);
        if (ownerData.acquisition_method) setAcquisitionMethod(ownerData.acquisition_method);
        if (ownerData.title_deed_number) setTitleDeedNumber(ownerData.title_deed_number);
        if (ownerData.land_holding_certificate_number) setLandHoldingCertificateNumber(ownerData.land_holding_certificate_number);

        if (ownerData.first_name) {
          setResidents((prev) => [{
            ...prev[0],
            first_name: ownerData.first_name || prev[0].first_name,
            middle_name: ownerData.middle_name || prev[0].middle_name,
            last_name: ownerData.last_name || prev[0].last_name,
            phone: ownerData.phone || prev[0].phone,
            gender: ownerData.gender || prev[0].gender,
            date_of_birth: ownerData.date_of_birth || prev[0].date_of_birth,
            fayda_fin: ownerData.fayda_fin || prev[0].fayda_fin,
            kebele_id_number: ownerData.kebele_id_number || ownerData.external_kebele_id || prev[0].kebele_id_number,
            previous_kebele_name: ownerData.previous_kebele_name || ownerData.commuter_home_city || prev[0].previous_kebele_name,
            nationality: ownerData.nationality || prev[0].nationality || "Ethiopian",
            mother_name: ownerData.mother_name || ownerData.mothers_name || prev[0].mother_name,
            birth_place: ownerData.birth_place || ownerData.place_of_birth || prev[0].birth_place,
            occupation: ownerData.occupation || prev[0].occupation,
            marital_status: ownerData.marital_status || prev[0].marital_status,
            blood_group: ownerData.blood_group || prev[0].blood_group,
            disability_status: ownerData.disability_status || prev[0].disability_status,
            emergency_contact_name: ownerData.emergency_contact_name || prev[0].emergency_contact_name,
            emergency_contact_phone: ownerData.emergency_contact_phone || prev[0].emergency_contact_phone,
            ownership_share: ownerData.ownership_share ? String(ownerData.ownership_share) : prev[0].ownership_share || "1",
            tenancy_type: ownerData.tenancy_type || prev[0].tenancy_type || "permanent",
          }]);
        }

        toast.success(`✓ Auto-filled Draft Application (ID #${propId}) data`, {
          id: "app_code_autofill_toast",
          duration: 4000,
          style: {
            background: "var(--color-app-dark, #003049)",
            color: "#ffffff",
            borderRadius: "0px",
            borderLeft: "4px solid var(--color-app-success, #059669)",
          },
        });
        return true;
      }
    } catch (err) {
      console.warn("Failed to auto-fill draft property details", err);
    }
    return false;
  };

  // Auto-fill ownership structure, acquisition method, and jurisdiction when draft application code changes
  const handleDraftCodeChange = async (code: string) => {
    setDraftApplicationCode(code);
    const cleanCode = code.trim().toLowerCase();
    if (!cleanCode) return;

    // 1. Find matching property in loaded properties list
    let propId: number | null = null;
    const matchedProp = properties.find((p: any) => 
      p.full_code?.toLowerCase() === cleanCode || 
      `app-${String(p.id).padStart(6, '0')}`.toLowerCase() === cleanCode ||
      String(p.id) === cleanCode
    );

    if (matchedProp) {
      propId = matchedProp.id;
      setSelectedPropertyId(matchedProp.id);
    } else {
      // Extract numeric property ID from APP-000032 or numeric string
      const match = cleanCode.match(/\d+/);
      if (match) {
        propId = parseInt(match[0], 10);
      }
    }

    if (propId) {
      setSelectedPropertyId(propId);
      await loadDraftDataForProperty(propId);
    }
  };

  const handlePropertySelectChange = async (propIdVal: number | "") => {
    setSelectedPropertyId(propIdVal);
    if (propIdVal) {
      setDraftApplicationCode(`APP-${String(propIdVal).padStart(6, '0')}`);
      await loadDraftDataForProperty(Number(propIdVal));
    }
  };

  const [searchParams] = useSearchParams();
  React.useEffect(() => {
    const propIdParam = searchParams.get('property_id');
    const draftCodeParam = searchParams.get('draft_code') || searchParams.get('application_code');
    if (propIdParam) {
      handlePropertySelectChange(Number(propIdParam));
    } else if (draftCodeParam) {
      handleDraftCodeChange(draftCodeParam);
    }
  }, [searchParams]);

  // When selectedPropertyId changes, auto-fill ownership structure & acquisition method from selected property
  React.useEffect(() => {
    if (!selectedPropertyId) return;
    const prop = properties.find((p: any) => p.id === Number(selectedPropertyId)) as any;
    if (prop) {
      if (prop.ownership_structure) setOwnershipStructure(prop.ownership_structure);
      if (prop.acquisition_method) setAcquisitionMethod(prop.acquisition_method);
      if (prop.title_deed_number) setTitleDeedNumber(prop.title_deed_number);
    }
  }, [selectedPropertyId, properties]);

  // When Ownership Structure changes, adjust default shares and co-owner slots
  const handleOwnershipStructureChange = (newStructure: string) => {
    setOwnershipStructure(newStructure);
    if (newStructure === "sole" || newStructure === "government_assigned") {
      setResidents((prev) => [
        { ...prev[0], ownership_share: "1" }
      ]);
      setResidentFiles((prev) => [prev[0]]);
    } else if (newStructure === "joint" && residents.length < 2) {
      setResidents([
        { ...residents[0], ownership_share: "0.5" },
        { ...DEFAULT_RESIDENT_DATA, ownership_share: "0.5" }
      ]);
      setResidentFiles([residentFiles[0] || DEFAULT_RESIDENT_FILES, DEFAULT_RESIDENT_FILES]);
    }
  };

  // Add another on-site co-owner
  const addCoOwner = () => {
    const nextCount = residents.length + 1;
    const equalShare = (1 / nextCount).toFixed(2);
    setResidents([
      ...residents.map((r) => ({ ...r, ownership_share: equalShare })),
      { ...DEFAULT_RESIDENT_DATA, ownership_share: equalShare }
    ]);
    setResidentFiles([...residentFiles, DEFAULT_RESIDENT_FILES]);
  };

  // Remove an on-site co-owner
  const removeCoOwner = (idx: number) => {
    if (residents.length <= 1) return;
    const filtered = residents.filter((_, i) => i !== idx);
    const filteredFiles = residentFiles.filter((_, i) => i !== idx);
    const equalShare = (1 / filtered.length).toFixed(2);
    setResidents(filtered.map((r) => ({ ...r, ownership_share: equalShare })));
    setResidentFiles(filteredFiles);
  };

  // Update resident field
  const updateResidentField = (idx: number, field: keyof OnSiteResidentData, value: string) => {
    setResidents((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  // Update resident file
  const updateResidentFile = (idx: number, fileKey: keyof OnSiteResidentFiles, file: File | null) => {
    setResidentFiles((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [fileKey]: file };
      return copy;
    });
  };

  // If edit mode, fetch resident details
  React.useEffect(() => {
    if (!residentId) return;
    setLoading(true);
    residentApi
      .getById(residentId)
      .then((res: any) => {
        const r = res.resident || res.data || res;
        setSelectedPropertyId(r.property_id || "");
        setOwnershipStructure(r.ownership_type || "sole");
        setTitleDeedNumber(r.title_deed_number || "");
        setLandHoldingCertificateNumber(r.land_holding_certificate_number || "");
        setAcquisitionMethod(r.acquisition_method || "purchase");
        setDraftApplicationCode(r.draft_application_code || "");
        setResidents([
          {
            first_name: r.first_name || "",
            middle_name: r.father_name || "",
            last_name: r.grandfather_name || "",
            gender: r.gender || "male",
            date_of_birth: r.date_of_birth ? r.date_of_birth.split("T")[0] : "",
            phone: r.phone_number || "",
            fayda_fin: r.id_number || "",
            nationality: r.nationality || "Ethiopian",
            marital_status: r.marital_status || "single",
            mother_name: r.mother_name || "",
            birth_place: r.birth_place || "",
            occupation: r.occupation || "",
            blood_group: (r as any).blood_group || "",
            disability_status: (r as any).disability_status || "none",
            tenancy_type: r.tenancy_type || "permanent",
            emergency_contact_name: r.emergency_contact_name || "",
            emergency_contact_phone: r.emergency_contact_phone || "",
            ownership_share: r.ownership_share ? String(r.ownership_share) : "1",
          },
        ]);
      })
      .catch(() => {
        toast.error("Failed to load resident details");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [residentId]);

  const handleSubmitAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isEdit && residentId) {
        const r0 = residents[0];
        const payload: any = {
          first_name: r0.first_name,
          father_name: r0.middle_name,
          grandfather_name: r0.last_name,
          nationality: r0.nationality,
          date_of_birth: r0.date_of_birth,
          gender: r0.gender,
          marital_status: r0.marital_status,
          blood_group: r0.blood_group,
          disability_status: r0.disability_status,
          tenancy_type: r0.tenancy_type,
          occupation: r0.occupation,
          id_number: r0.fayda_fin,
          fayda_fin: r0.fayda_fin,
          phone_number: r0.phone,
          phone: r0.phone,
          property_id: selectedPropertyId || null,
          ownership_type: ownershipStructure,
          ownership_share: r0.ownership_share,
          title_deed_number: titleDeedNumber,
          land_holding_certificate_number: landHoldingCertificateNumber,
          acquisition_method: acquisitionMethod,
          emergency_contact_name: r0.emergency_contact_name,
          emergency_contact_phone: r0.emergency_contact_phone,
          mother_name: r0.mother_name,
          birth_place: r0.birth_place,
        };

        await residentApi.update(residentId, payload);
        await queryClient.invalidateQueries({ queryKey: ["residents"] });
        await queryClient.invalidateQueries({ queryKey: ["resident", residentId] });
        toast.success("Resident profile updated successfully");
        navigate(`/la/dashboard/residents/${residentId}`);
        return;
      } else {
        // Process each on-site resident registration
        for (let i = 0; i < residents.length; i++) {
          const r = residents[i];
          const files = residentFiles[i] || DEFAULT_RESIDENT_FILES;

          const payload: any = {
            type: "owner",
            request_type: i === 0 ? "add_owner" : "add_co_owner",
            first_name: r.first_name,
            middle_name: r.middle_name,
            last_name: r.last_name,
            gender: r.gender || "male",
            date_of_birth: r.date_of_birth,
            phone: r.phone,
            fayda_fin: r.fayda_fin,
            kebele_id_number: r.kebele_id_number || undefined,
            previous_kebele_name: r.previous_kebele_name || undefined,
            external_kebele_id: r.kebele_id_number || undefined,
            nationality: r.nationality || "Ethiopian",
            marital_status: r.marital_status,
            blood_group: r.blood_group || undefined,
            disability_status: r.disability_status || "none",
            mother_name: r.mother_name || undefined,
            birth_place: r.birth_place || undefined,
            occupation: r.occupation || undefined,
            tenancy_type: r.tenancy_type || "permanent",
            emergency_contact_name: r.emergency_contact_name || undefined,
            emergency_contact_phone: r.emergency_contact_phone || undefined,
            property_id: selectedPropertyId || null,
            ownership_type: ownershipStructure,
            ownership_share: r.ownership_share,
            title_deed_number: titleDeedNumber || undefined,
            land_holding_certificate_number: landHoldingCertificateNumber || undefined,
            acquisition_method: acquisitionMethod || undefined,
            draft_application_code: draftApplicationCode || undefined,
          };

          let finalPayload: any = payload;
          const hasAnyFile = files.photoFile || files.idCardFile || files.kebeleClearanceFile || files.titleDeedFile || files.acquisitionMethodFile || files.maritalStatusFile;

          if (hasAnyFile) {
            finalPayload = new FormData();
            Object.keys(payload).forEach((key) => {
              if (payload[key] !== null && payload[key] !== undefined) {
                finalPayload.append(key, payload[key]);
              }
            });
            if (files.photoFile) finalPayload.append("photo", files.photoFile);
            if (files.idCardFile) finalPayload.append("id_card", files.idCardFile);
            if (files.kebeleClearanceFile) {
              finalPayload.append("kebele_clearance_file", files.kebeleClearanceFile);
              finalPayload.append("kebele_id_doc", files.kebeleClearanceFile);
            }
            if (files.titleDeedFile) finalPayload.append("title_deed_file", files.titleDeedFile);
            if (files.acquisitionMethodFile) finalPayload.append("acquisition_method_file", files.acquisitionMethodFile);
            if (files.maritalStatusFile) finalPayload.append("marital_status_file", files.maritalStatusFile);
          }

          await submitRequestMut.mutateAsync(finalPayload);
        }

        await queryClient.invalidateQueries({ queryKey: ["residents"] });
        await queryClient.refetchQueries({ queryKey: ["residents"] });

        toast.success(
          residents.length > 1
            ? `${residents.length} On-Site Co-Owners submitted to Verification Hub!`
            : "Citizen resident registration submitted to Verification Hub!"
        );
        navigate("/la/dashboard/residents");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to submit registration");
    } finally {
      setIsSubmitting(false);
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", code: "dash", onClick: () => navigate("/la/dashboard") },
    { label: "Residency & IDs", code: "residency", onClick: () => navigate("/la/dashboard/residents") },
    { label: "Residents Registry", code: "residents", onClick: () => navigate("/la/dashboard/residents") },
    { label: isEdit ? "Edit Profile" : "Register On-Site Resident", code: "form", isLast: true },
  ];

  if (loading) {
    return (
      <div className="w-full max-w-full space-y-4 pb-12">
        <Breadcrumb items={breadcrumbs} onBack={() => navigate("/la/dashboard/residents")} canBack={true} />
        <OdaaLoader size="lg" message={t("Loading Citizen Profile Data...", "የዜጋው መረጃ በመጫን ላይ...", "Daataa Namootaa Fe'aa Jira...")} />
      </div>
    );
  }

  return (
    <div className="w-full max-w-full space-y-4 pb-12 text-[12px]">
      {/* ── 1. BREADCRUMB ── */}
      <Breadcrumb
        items={breadcrumbs}
        onBack={() => navigate("/la/dashboard/residents")}
        canBack={true}
      />

      {/* ── 2. PAGE HEADER BANNER (BORDERLESS HEADER) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-1">
        <div>
          <h1 className="text-[14px] font-black tracking-wider uppercase leading-none text-app-dark">
            {isEdit
              ? t("EDIT RESIDENT PROFILE", "የነዋሪ መገለጫ አርትዕ", "Pirofaayilii Jiraataa Gulaali")
              : t("REGISTER ON-SITE RESIDENTS & CO-OWNERS", "በይዞታው የሚኖሩ ነዋሪዎችንና ተባባሪ ባለቤቶችን መመዝገቢያ", "Jiraattota Qabeenya Irra Jiraatan Galmeessi")}
          </h1>
          
        </div>
      </div>

      <form onSubmit={handleSubmitAll} className="space-y-6">
        {/* ── 3. TOP SECTION: LAND HOLDING, OWNERSHIP STRUCTURE & DRAFT LINK (BORDERLESS) ── */}
        <div className="space-y-3.5">
          {/* <FormSection title={t("LAND HOLDING, OWNERSHIP STRUCTURE & DRAFT APPLICATION", "የመሬት ይዞታ፣ የባለቤትነት መዋቅር እና ረቂቅ ማመልከቻ", "Qabiyyaa Lafaa, Caasaa Abbummaa fi Iyyannoo Ragaa")} /> */}

          <FormGrid cols={3}>
            <CommonFormField
              label={t("Draft Application Code", "የረቂቅ ማመልከቻ ኮድ", "Koodii Iyyannoo Waraqaa")}
              hint="e.g. APP-000013"
              colSpan={1}
            >
              <FormInput
                value={draftApplicationCode}
                onChange={(e) => handleDraftCodeChange(e.target.value)}
                placeholder="e.g. APP-000013"
                className="font-mono uppercase font-black"
              />
            </CommonFormField>

            <CommonFormField label={t("Linked Cadastral Property", "የተገናኘ ካዳስተር ይዞታ", "Qabeenya Kaadaastaraa")} colSpan={1}>
              <FormSelect
                value={selectedPropertyId}
                onChange={(e) => handlePropertySelectChange(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">-- {t("Select Linked Property", "የተገናኘ ይዞታ ይምረጡ", "Qabeenya Filadhaa")} --</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_code || `Property #${p.id}`}
                  </option>
                ))}
              </FormSelect>
            </CommonFormField>

            <CommonFormField label={t("Ownership Structure", "የባለቤትነት መዋቅር", "Caasaa Abbummaa")} required colSpan={1}>
              <FormSelect
                value={ownershipStructure}
                onChange={(e) => handleOwnershipStructureChange(e.target.value)}
              >
                <option value="sole">{t("Sole Ownership (100%)", "የግል ባለቤትነት (100%)", "Abbummaa Qophaa (100%)")}</option>
                <option value="joint">{t("Joint Co-Ownership (Spouse/Family)", "የጋራ ባለቤትነት (የትዳር አጋር/ቤተሰብ)", "Abbummaa Waliinii (Abbaa/Haadha Manaa)")}</option>
                <option value="communal">{t("Communal / Customary", "የማህበረሰብ / ባህላዊ", "Hawaasummaa / Aadaa")}</option>
                <option value="government_assigned">{t("Government / Municipal Allocation", "የመንግስት / የማዘጋጃ ቤት ምደባ", "Ramaddii Mootummaa")}</option>
              </FormSelect>
            </CommonFormField>

            <CommonFormField label={t("Acquisition Method", "የይዞታ ማግኛ ዘዴ", "Mala Qabeenya Argannoo")} colSpan={1}>
              <FormSelect
                value={acquisitionMethod}
                onChange={(e) => setAcquisitionMethod(e.target.value)}
              >
                <option value="purchase">{t("Purchase / Sales Contract", "ግዢ / የሽያጭ ውል", "Bittaa / Waliigaltee Gurgurta")}</option>
                <option value="inheritance">{t("Inheritance / Succession", "ውርስ", "Dhaala")}</option>
                <option value="gift">{t("Gift / Donation", "ስጦታ", "Kennaa")}</option>
                <option value="government_grant">{t("Government Grant / Allocation", "የመንግስት ስጦታ / ምደባ", "Badhaasa / Ramaddii Mootummaa")}</option>
                <option value="court_order">{t("Court Decree / Transfer", "የፍርድ ቤት ውሳኔ / ዝውውር", "Murtee Mana Murtiitiin")}</option>
              </FormSelect>
            </CommonFormField>

            <CommonFormField label={t("Title Deed Certificate Number", "የይዞታ ማረጋገጫ ካርታ ቁጥር", "Lakk. WRQ")} colSpan={1}>
              <FormInput
                value={titleDeedNumber}
                onChange={(e) => setTitleDeedNumber(e.target.value)}
                placeholder="e.g. TD-2026-90812"
                className="font-mono"
              />
            </CommonFormField>

            <CommonFormField label={t("Land Holding Certifica", "የመሬት ይዞታ ምስክር ወረቀት ቁጥር", "Lakk. RQL")} colSpan={1}>
              <FormInput
                value={landHoldingCertificateNumber}
                onChange={(e) => setLandHoldingCertificateNumber(e.target.value)}
                placeholder="e.g. LHC-00452-GL"
                className="font-mono"
              />
            </CommonFormField>
          </FormGrid>
        </div>

        {/* ── 4. DYNAMIC ON-SITE CO-OWNER RESIDENT FORMS (BORDERLESS) ── */}
        {residents.map((resident, idx) => {
          const files = residentFiles[idx] || DEFAULT_RESIDENT_FILES;
          const isPrimary = idx === 0;

          return (
            <div
              key={idx}
              className="space-y-5 pt-2"
            >
              {/* Co-Owner Card Header (If multiple co-owners) */}
              {(residents.length > 1 || !isPrimary) && (
                <div className="py-2 flex items-center justify-between border-b border-app-muted/20">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-app-accent text-white flex items-center justify-center font-black text-[10.5px] rounded-none">
                      {idx + 1}
                    </div>
                    <h3 className="text-[12.5px] font-black text-app-dark uppercase tracking-wide">
                      {isPrimary
                        ? t("Primary On-Site Resident / Household Head", "ዋና በይዞታው ነዋሪ / የቤተሰብ ኃላፊ", "Jiraataa Jalqabaa / Mataa Maatii")
                        : t(`On-Site Joint Co-Owner Resident ${idx + 1}`, `ተባባሪ ባለቤት ነዋሪ ${idx + 1}`, `Jiraataa Abbaa Qabeenyaa Waliinii ${idx + 1}`)}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                      <span>{t("Ownership Share:", "የይዞታ ድርሻ:", "Dorshaa Qabeenyaa:")}</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="1.0"
                        value={resident.ownership_share}
                        onChange={(e) => updateResidentField(idx, "ownership_share", e.target.value)}
                        disabled={ownershipStructure === "sole" || ownershipStructure === "government_assigned"}
                        className="w-16 h-7 px-2 border border-app-muted/40 text-[11px] font-mono font-bold text-center bg-white"
                      />
                    </div>

                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => removeCoOwner(idx)}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-app-accent-dark hover:bg-app-accent-dark/10 transition-colors"
                      >
                        <Trash2 size={12} /> {t("Remove Co-Owner", "ተባባሪ ባለቤትን ሰርዝ", "Haqi")}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 1. Full Legal Name, Biometric Identity & Contact */}
              <div className="flex flex-col lg:flex-row items-stretch gap-4">
                {/* Compact Biometric Viewfinder Frame */}
                <div className="w-full sm:w-36 lg:w-44 shrink-0 self-stretch flex flex-col">
                  <BiometricPhotoCard
                    photoFile={files.photoFile}
                    onPhotoSelected={(file) => updateResidentFile(idx, "photoFile", file)}
                    className="w-full h-full"
                  />
                </div>

                {/* 3-Column Legal Names, Demographics & Contact */}
                <div className="flex-1 w-full">
                  <FormGrid cols={3}>
                    <CommonFormField label={t("First Name", "የመጀመሪያ ስም", "Maqaa")} required colSpan={1}>
                      <FormInput
                        value={resident.first_name}
                        onChange={(e) => updateResidentField(idx, "first_name", e.target.value)}
                        placeholder="e.g. Ephrem"
                        required
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Father's Name", "የአባት ስም", "Maqaa Abbaa")} required colSpan={1}>
                      <FormInput
                        value={resident.middle_name}
                        onChange={(e) => updateResidentField(idx, "middle_name", e.target.value)}
                        placeholder="e.g. Niguse"
                        required
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Grandfather's Name", "የአያት ስም", "Maqaa Akaakayyuu")} colSpan={1}>
                      <FormInput
                        value={resident.last_name}
                        onChange={(e) => updateResidentField(idx, "last_name", e.target.value)}
                        placeholder="e.g. Gonfa"
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Gender", "ጾታ", "Saala")} required colSpan={1}>
                      <FormSelect
                        value={resident.gender}
                        onChange={(e) => updateResidentField(idx, "gender", e.target.value)}
                      >
                        <option value="male">{t("Male", "ወንድ", "Dhiira")}</option>
                        <option value="female">{t("Female", "ሴት", "Dhalaa")}</option>
                      </FormSelect>
                    </CommonFormField>

                    <CommonFormField label={t("Date of Birth", "የትውልድ ቀን", "Guyyaa Dhalootaa")} required colSpan={1}>
                      <FormInput
                        type="date"
                        value={resident.date_of_birth}
                        onChange={(e) => updateResidentField(idx, "date_of_birth", e.target.value)}
                        required
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Mother's Full Name", "የእናት ሙሉ ስም", "Maqaa Haadhaa Guutuu")} colSpan={1}>
                      <FormInput
                        value={resident.mother_name}
                        onChange={(e) => updateResidentField(idx, "mother_name", e.target.value)}
                        placeholder="e.g. Almaz Bekele"
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Place of Birth", "የትውልድ ቦታ", "Iddoo Dhalootaa")} colSpan={1}>
                      <FormInput
                        value={resident.birth_place}
                        onChange={(e) => updateResidentField(idx, "birth_place", e.target.value)}
                        placeholder="e.g. Addis Ababa"
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Nationality", "ዜግነት", "Lammummaa")} required colSpan={1}>
                      <FormInput
                        value={resident.nationality}
                        onChange={(e) => updateResidentField(idx, "nationality", e.target.value)}
                        placeholder="e.g. Ethiopian"
                        defaultValue="Ethiopian"
                        required
                      />
                    </CommonFormField>

                    <CommonFormField label={t("Phone Number (Mobile)", "ስልክ ቁጥር", "Lakk. Bilbilaa")} required colSpan={1}>
                      <FormInput
                        value={resident.phone}
                        onChange={(e) => updateResidentField(idx, "phone", e.target.value)}
                        placeholder="+251 9XX XXX XXX"
                        required
                      />
                    </CommonFormField>
                  </FormGrid>
                </div>
              </div>

              {/* 2. Demographics, National ID, Health & Emergency Contacts */}
              <FormGrid cols={3}>
                <CommonFormField label={t("National ID (Fayda FIN)", "ብሔራዊ መታወቂያ", "Eenyummaa Biyyooleessaa")} colSpan={1}>
                  <FormInput
                    value={resident.fayda_fin}
                    onChange={(e) => updateResidentField(idx, "fayda_fin", e.target.value)}
                    placeholder="e.g. FIN-8891-2304"
                    className="font-mono uppercase"
                  />
                </CommonFormField>

                <CommonFormField label={t("Kebele ID / Release Letter Ref #", "የቀበሌ መታወቂያ / መልቀቂያ ቁጥር", "Lakk. Eenyummaa Gandaa / Xalayaa")} colSpan={1}>
                  <FormInput
                    value={resident.kebele_id_number || ""}
                    onChange={(e) => updateResidentField(idx, "kebele_id_number", e.target.value)}
                    placeholder="e.g. KEB-02-9912 or REF-2026/88"
                    className="font-mono uppercase"
                  />
                </CommonFormField>

                <CommonFormField label={t("Previous Kebele / Origin City", "የቀድሞ ቀበሌ / የመጣበት ከተማ", "Ganda Duraanii / Magaalaa")} colSpan={1}>
                  <FormInput
                    value={resident.previous_kebele_name || ""}
                    onChange={(e) => updateResidentField(idx, "previous_kebele_name", e.target.value)}
                    placeholder="e.g. Woreda 03 Kebele 05 or Addis Ababa"
                  />
                </CommonFormField>

                <CommonFormField label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Fuudhaa fi Heerumaa")} required colSpan={1}>
                  <FormSelect
                    value={resident.marital_status}
                    onChange={(e) => updateResidentField(idx, "marital_status", e.target.value)}
                  >
                    <option value="single">{t("Single", "ያላገባ/ች", "Qeentee")}</option>
                    <option value="married">{t("Married", "ያገባ/ች", "Kan Fuudhe/Heerumte")}</option>
                    <option value="divorced">{t("Divorced", "የተፋታ/ች", "Kan Hike/Hiikte")}</option>
                    <option value="widowed">{t("Widowed", "ባል/ሚስት የሞተበት/ባት", "Kan Abbaan/Haati Manaa Du'e/te")}</option>
                  </FormSelect>
                </CommonFormField>

                <CommonFormField label={t("Occupation / Profession", "የሥራ ሙያ", "Hojii / Ogummaa")} colSpan={1}>
                  <FormInput
                    value={resident.occupation}
                    onChange={(e) => updateResidentField(idx, "occupation", e.target.value)}
                    placeholder="e.g. Civil Engineer, Teacher"
                  />
                </CommonFormField>

                <CommonFormField label={t("Blood Group", "የደም ዓይነት", "Gosa Dhiigaa")} colSpan={1}>
                  <FormSelect
                    value={resident.blood_group || ""}
                    onChange={(e) => updateResidentField(idx, "blood_group", e.target.value)}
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
                </CommonFormField>

                <CommonFormField label={t("Disability Status", "የአካል ጉዳት ሁኔታ", "Haala Miidhama Qaamaa")} colSpan={1}>
                  <FormSelect
                    value={resident.disability_status || "none"}
                    onChange={(e) => updateResidentField(idx, "disability_status", e.target.value)}
                  >
                    <option value="none">{t("None / No Disability", "የለም / ጉዳት የሌለበት", "Hin Jiru")}</option>
                    <option value="visual">{t("Visual Impairment", "የማየት እክል", "Miidhama Argannoo")}</option>
                    <option value="hearing">{t("Hearing Impairment", "የመስማት እክል", "Miidhama Dhageettii")}</option>
                    <option value="physical">{t("Physical / Mobility", "የአካል እንቅስቃሴ እክል", "Miidhama Qaamaa")}</option>
                    <option value="intellectual">{t("Intellectual / Speech", "የአእምሮ / የመናገር", "Miidhama Sammuu / Dubbii")}</option>
                    <option value="multiple">{t("Multiple Disabilities", "የተደራረበ አካል ጉዳት", "Miidhama Dachaa")}</option>
                  </FormSelect>
                </CommonFormField>

                <CommonFormField label={t("Residency Type (Locked)", "የነዋሪነት ሁኔታ (የተቆለፈ)", "Gosa Jiraattummaa")} colSpan={1}>
                  <div className="flex items-center gap-2 h-9 px-3 border border-slate-200 bg-slate-100 text-app-dark font-bold text-[11px] rounded-none">
                    <span className="w-2 h-2 rounded-full bg-app-success inline-block"></span>
                    <span>{t("Permanent Resident / Owner", "ቋሚ ነዋሪ / ባለቤት", "Jiraataa Dhaabbataa / Abbaa Qabeenyaa")}</span>
                  </div>
                </CommonFormField>

                <CommonFormField label={t("Emergency Contact Name", "የአደጋ ጊዜ ተጠሪ ስም", "Maqaa Nama Yeroo Balaa")} colSpan={1}>
                  <FormInput
                    value={resident.emergency_contact_name}
                    onChange={(e) => updateResidentField(idx, "emergency_contact_name", e.target.value)}
                    placeholder="Full Emergency Contact Name"
                  />
                </CommonFormField>

                <CommonFormField label={t("Emergency Contact Phone", "የአደጋ ጊዜ ተጠሪ ስልክ", "Bilbila Nama Yeroo Balaa")} colSpan={1}>
                  <FormInput
                    value={resident.emergency_contact_phone}
                    onChange={(e) => updateResidentField(idx, "emergency_contact_phone", e.target.value)}
                    placeholder="+251 9XX XXX XXX"
                  />
                </CommonFormField>
              </FormGrid>

              {/* 3. Supporting Verification Documents */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                <div>
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    {t("National ID / Passport Scan", "ብሔራዊ መታወቂያ / ፓስፖርት ቅጂ", "Koppii Eenyummaa / Paaspoortii")}
                  </p>
                  <DropzoneUploader
                    label={t("Upload ID Document", "መታወቂያ ጫን", "Waraqaa Eenyummaa Olfe'i")}
                    accept="image/*,.pdf"
                    maxSizeMB={5}
                    existingFile={files.idCardFile}
                    onFileSelected={(f) => updateResidentFile(idx, "idCardFile", f)}
                  />
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    {t("Kebele ID / Clearance Letter", "የቀበሌ መታወቂያ / መልቀቂያ ደብዳቤ", "Waraqaa Gandaa / Xalayaa")}
                  </p>
                  <DropzoneUploader
                    label={t("Upload Kebele Proof / Letter", "የቀበሌ ሰነድ / መልቀቂያ ጫን", "Waraqaa Gandaa / Xalayaa Olfe'i")}
                    accept="image/*,.pdf"
                    maxSizeMB={10}
                    existingFile={files.kebeleClearanceFile || null}
                    onFileSelected={(f) => updateResidentFile(idx, "kebeleClearanceFile", f)}
                  />
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    {t("Title Deed / Land Holding Scan", "የይዞታ ማረጋገጫ ካርታ ቅጂ", "Koppii Ragaa Qabiyyaa Lafaa")}
                  </p>
                  <DropzoneUploader
                    label={t("Upload Title Deed", "ካርታ ጫን", "Ragaa Qabiyyaa Olfe'i")}
                    accept="image/*,.pdf"
                    maxSizeMB={10}
                    existingFile={files.titleDeedFile}
                    onFileSelected={(f) => updateResidentFile(idx, "titleDeedFile", f)}
                  />
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    {t("Sales Contract / Acquisition Proof", "የሽያጭ ውል / የማግኛ ማረጋገጫ", "Waliigaltee Gurgurtaa / Ragaa Argannoo")}
                  </p>
                  <DropzoneUploader
                    label={t("Upload Acquisition Proof", "የማግኛ ሰነድ ጫን", "Ragaa Argannoo Olfe'i")}
                    accept="image/*,.pdf"
                    maxSizeMB={10}
                    existingFile={files.acquisitionMethodFile}
                    onFileSelected={(f) => updateResidentFile(idx, "acquisitionMethodFile", f)}
                  />
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                    {resident.marital_status === "married"
                      ? t("Marriage Certificate Proof", "የጋብቻ ምስክር ወረቀት", "Waraqaa Ragaa Gaa'elaa")
                      : resident.marital_status === "divorced"
                      ? t("Divorce Decree Ruling", "የፍቺ ውሳኔ ሰነድ", "Murtee Hiikkaa")
                      : t("Marital Status / Court Proof", "የጋብቻ ሁኔታ ሰነድ", "Ragaa Haala Fuudhaa")}
                  </p>
                  <DropzoneUploader
                    label={
                      resident.marital_status === "married"
                        ? t("Upload Marriage Certificate", "የጋብቻ ምስክር ወረቀት ጫን", "Waraqaa Gaa'elaa Olfe'i")
                        : resident.marital_status === "divorced"
                        ? t("Upload Divorce Decree", "የፍቺ ውሳኔ ጫን", "Murtee Hiikkaa Olfe'i")
                        : t("Upload Marital Proof", "የጋብቻ ሰነድ ጫን", "Ragaa Fuudhaa Olfe'i")
                    }
                    accept="image/*,.pdf"
                    maxSizeMB={10}
                    existingFile={files.maritalStatusFile}
                    onFileSelected={(f) => updateResidentFile(idx, "maritalStatusFile", f)}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Add Co-Owner Button for Joint Ownership */}
        {ownershipStructure === "joint" && !isEdit && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={addCoOwner}
              className="flex items-center gap-1.5 px-4 py-2 bg-white border border-app-muted/40 text-app-dark font-black uppercase tracking-wider text-[11px] hover:bg-slate-100 rounded-none cursor-pointer transition-colors shadow-xs"
            >
              <Plus size={13} className="text-app-accent" />
              <span>Add Another On-Site Joint Co-Owner</span>
            </button>
          </div>
        )}

        {/* ── 5. STICKY SUBMIT FOOTER BAR (CLEAN, NO CONTAINER BOX) ── */}
        <div className="py-4 border-t border-app-muted/30 flex items-center justify-between">
          <p className="text-[11px] text-app-muted font-medium">
            All submitted on-site resident records and document scans are audited within the Land Administration Hub.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/la/dashboard/residents")}
              className="px-5 py-2.5 border border-app-muted/40 text-app-dark font-black uppercase tracking-wider text-[11px] hover:bg-slate-100 rounded-none cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-app-accent hover:bg-app-accent-dark text-white font-black uppercase tracking-wider text-[11px] rounded-none cursor-pointer transition-colors shadow-xs"
            >
              <Save size={14} />
              <span>
                {isSubmitting
                  ? "Saving..."
                  : isEdit
                  ? "Save Profile Changes"
                  : residents.length > 1
                  ? `Submit ${residents.length} On-Site Registrations`
                  : "Submit Registration"}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
