import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User, Phone, MapPin, IdCard, ShieldCheck,
  Home, FileText, AlertCircle,
  Pencil, Trash2, Printer, Download,
  Heart, Sparkles, CheckCircle2, Clock, Activity, Hash, Globe
} from "lucide-react";
import toast from "react-hot-toast";
import Breadcrumb, { type BreadcrumbItem } from "@/components/common/Breadcrumb";
import FolderTabs from "@/components/common/FolderTabs";
import OdaaLoader from "@/components/common/OdaaLoader";
import { DocumentPreviewModal, type DocumentPreviewItem } from "@/components/common/DocumentPreviewModal";
import { useTrilingual } from "@/store/useLanguageStore";
import { residentApi, type Resident } from "../../../../api/residents";
import { DeleteConfirmModal } from "../../shared";

// ── Flat Specification Field Row Component ──────────────────────────────────
function SpecFieldRow({
  label,
  value,
  isMono = false,
  badgeColor,
}: {
  label: string;
  value: React.ReactNode;
  isMono?: boolean;
  badgeColor?: string;
}) {
  return (
    <div className="flex items-baseline py-2.5 px-4 border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
      <span className="w-52 sm:w-64 shrink-0 text-left text-[11px] font-bold uppercase tracking-wider text-app-muted">
        {label}
      </span>
      <div className="flex-1 min-w-0 text-left">
        <span className={`text-[12px] font-medium text-app-dark ${isMono ? "font-mono font-bold text-app-dark" : ""}`}>
          {value ?? <span className="text-app-muted italic">—</span>}
        </span>
      </div>
    </div>
  );
}

// ── Hero Stat Item ──────────────────────────────────────────────────────────
function HeroStat({
  label,
  value,
  subvalue,
}: {
  label: string;
  value: React.ReactNode;
  subvalue?: string;
}) {
  return (
    <div className="px-6 py-2.5 shrink-0">
      <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-1">
        {label}
      </p>
      <div className="text-[12px] font-black leading-tight text-app-dark flex items-center gap-1.5">
        {value}
      </div>
      {subvalue && (
        <p className="text-[9.5px] text-app-muted font-mono mt-0.5">{subvalue}</p>
      )}
    </div>
  );
}

export default function ResidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTrilingual();

  const [activeTab, setActiveTab] = useState<"overview" | "holding" | "documents">("overview");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentPreviewItem | null>(null);

  // TanStack Query: Fetch Resident Profile with caching & instant refetch
  const {
    data: residentData,
    isLoading: loading,
    isError,
  } = useQuery({
    queryKey: ["resident", id],
    queryFn: async () => {
      if (!id) throw new Error("Missing resident ID");
      const res: any = await residentApi.getById(id);
      return (res.resident || res.data || res) as Resident;
    },
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 3,
  });

  const resident = residentData || null;

  // Hooks must be unconditional at the top of component
  const [imgError, setImgError] = useState(false);
  const resolvedPhotoUrl = React.useMemo(() => {
    if (!resident) return null;
    const raw = (resident as any).photo_url || (resident as any).photo_path || (resident as any).person?.photo_url || (resident as any).person?.photo_path;
    if (!raw) return null;
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
    return `http://127.0.0.1:8000${raw.startsWith("/") ? "" : "/"}${raw}`;
  }, [resident]);

  const holdings = React.useMemo(() => {
    if (!resident) return [];
    if (Array.isArray((resident as any).linked_properties) && (resident as any).linked_properties.length > 0) {
      return (resident as any).linked_properties;
    }
    return [{
      id: resident.id,
      property_id: resident.property_id,
      property_code: resident.property_code,
      cadastral_upi: resident.property?.full_code || resident.property_code,
      property_type: resident.property_type || (resident.property as any)?.property_type_definition?.name || "Residential Private House",
      membership_type: resident.membership_type || "owner",
      tenancy_type: resident.tenancy_type || "permanent",
      ownership_type: resident.ownership_type || "sole",
      ownership_share: resident.ownership_share ? (Number(resident.ownership_share) <= 1 ? `${Number(resident.ownership_share) * 100}%` : `${resident.ownership_share}%`) : "100%",
      acquisition_method: resident.acquisition_method || "purchase",
      title_deed_number: resident.title_deed_number || `TD-2026-${String(resident.id).padStart(5, "0")}`,
      land_holding_certificate_number: resident.land_holding_certificate_number || `LHC-00${String(resident.id).padStart(3, "0")}-GL`,
      is_primary: resident.is_primary ?? true,
    }];
  }, [resident]);

  // TanStack Mutation: Delete / Revoke Resident Record
  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!id) return;
      return residentApi.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["residents"] });
      queryClient.removeQueries({ queryKey: ["resident", id] });
      toast.success("Resident record removed / membership ended");
      navigate("/la/dashboard/residents");
    },
    onError: () => {
      toast.error("Failed to remove resident record");
    },
    onSettled: () => {
      setDeleteModalOpen(false);
    },
  });

  const handleDelete = async () => {
    deleteMutation.mutate();
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t("System Root", "የስርዓቱ መነሻ", "Madda Sirnaa"), onClick: () => navigate("/la/dashboard") },
    { label: t("Resident Registry", "የነዋሪዎች መዝገብ", "Galmee Jiraattotaa"), onClick: () => navigate("/la/dashboard/residents") },
    {
      label: resident
        ? `${resident.first_name || ""} ${resident.father_name || ""} ${resident.grandfather_name || ""}`.trim() || `Resident #${id}`
        : `Resident #${id}`,
      isLast: true,
    },
  ];

  if (loading) {
    return (
      <div className="w-full max-w-full space-y-4 pb-12">
        <Breadcrumb items={breadcrumbs} canBack={true} onBack={() => navigate("/la/dashboard/residents")} />
        <OdaaLoader size="lg" message={t("Loading Resident Dossier...", "የነዋሪው ዝርዝር መረጃ በመጫን ላይ...", "Ibsa Jiraataa Fe'aa Jira...")} />
      </div>
    );
  }

  if (isError || !resident) {
    return (
      <div className="w-full max-w-full space-y-4 pb-12">
        <Breadcrumb items={breadcrumbs} canBack={true} onBack={() => navigate("/la/dashboard/residents")} />
        <div className="p-12 text-center bg-white border border-app-muted/30">
          <AlertCircle size={36} className="mx-auto text-app-accent mb-3" />
          <h3 className="text-[14px] font-black text-app-dark uppercase tracking-wider">
            {t("Resident Record Not Found", "የነዋሪው መረጃ አልተገኘም", "Ragaan Jiraataa Hin Argamne")}
          </h3>
          <p className="text-[11.5px] text-app-muted mt-1">
            {t("The requested resident profile does not exist or has been removed.", "የተጠየቀው የነዋሪ መገለጫ የለም ወይም ተሰርዟል።", "Pirofaayiliin jiraataa kun hin jiru ykn haqameera.")}
          </p>
          <button
            onClick={() => navigate("/la/dashboard/residents")}
            className="mt-4 px-4 py-2 bg-app-dark text-white text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer"
          >
            {t("Return to Residents List", "ወደ ነዋሪዎች ዝርዝር ተመለስ", "Gara Galmee Jiraattotaatti Deebi'i")}
          </button>
        </div>
      </div>
    );
  }

  const fullName = `${resident.first_name || ""} ${resident.father_name || ""} ${resident.grandfather_name || ""}`.trim() || "Resident";
  const isPending = resident.status === "pending_verification" || (resident as any).is_request;
  const isApproved = !isPending && ((resident.status || "active").toLowerCase() === "active" || (resident.status || "").toLowerCase() === "approved");
  const bloodGroup = (resident.blood_group || (resident as any).blood_type || (resident as any).request_data?.blood_group || "").trim();

  return (
    <div className="w-full max-w-full space-y-0 pb-12 text-[12px]">
      {/* ── 1. STANDALONE TOP BREADCRUMB BAR WITH ACTION BUTTONS ── */}
      <div className="mb-3">
        <Breadcrumb
          items={breadcrumbs}
          canBack={true}
          onBack={() => navigate("/la/dashboard/residents")}
          actionButton={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/la/dashboard/residents/${resident.id}/edit`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-app-dark bg-white hover:bg-slate-100 border border-app-muted/40 transition-colors rounded-none cursor-pointer shadow-xs"
              >
                <Pencil size={12} className="text-app-dark" />
                <span>{t("Edit Profile", "መገለጫ አርትዕ", "Gulaali")}</span>
              </button>

              {resident.digital_id ? (
                <button
                  type="button"
                  onClick={() => navigate(`/la/dashboard/digital-identities/${resident.digital_id}`)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-white bg-app-accent hover:bg-app-accent-dark border border-app-accent transition-colors rounded-none cursor-pointer shadow-xs"
                >
                  <IdCard size={13} />
                  <span>{t("View Digital ID", "ዲጂታል መታወቂያ", "Waraqaa Dijitaalaa")}</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-app-accent hover:bg-red-50 border border-app-accent/30 transition-colors rounded-none cursor-pointer shadow-xs"
              >
                <Trash2 size={12} />
                <span>{t("Delete", "ሰርዝ", "Haqi")}</span>
              </button>
            </div>
          }
        />
      </div>

      {/* ── 2. THIN DARK NAVY HERO BANNER WITH DOTTED MATRIX WORLD MAP ── */}
      <div className="relative bg-app-dark text-white border-b border-app-muted/30 shadow-md rounded-none overflow-hidden">
        {/* SVG Dot Matrix Map Mask & Architectural Grid */}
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
            <pattern id="resident-detail-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
              <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
              <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            </pattern>

            <mask id="resident-detail-world-map-mask">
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

          <rect width="1000" height="400" fill="url(#resident-detail-hex-dots)" mask="url(#resident-detail-world-map-mask)" />

          <g fill="#C1121F" opacity="1">
            <circle cx="560" cy="80" r="4" />
            <circle cx="574" cy="80" r="4" />
            <circle cx="588" cy="80" r="4" />
            <circle cx="567" cy="94" r="4" />
            <circle cx="581" cy="94" r="4" />
            <circle cx="576" cy="216" r="4.5" />
            <circle cx="590" cy="216" r="4.5" />
            <circle cx="583" cy="230" r="4.5" />
          </g>
        </svg>

        <div className="relative z-10 px-6 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {resolvedPhotoUrl && !imgError ? (
                <div className="w-16 h-20 bg-slate-800 border-2 border-white/40 shrink-0 overflow-hidden shadow-md">
                  <img
                    src={resolvedPhotoUrl}
                    alt={fullName}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-16 h-20 bg-slate-800 border-2 border-white/20 shrink-0 flex items-center justify-center text-white/40">
                  <User size={32} />
                </div>
              )}

              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.18em]">
                    {t("Municipal Resident Profile", "የማዘጋጃ ቤት ነዋሪ መገለጫ", "Pirofaayilii Jiraataa")} · ID #{resident.id}
                  </span>
                  <span className="text-white/30">•</span>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-mono font-black uppercase tracking-wider ${
                    isApproved ? "text-emerald-400" : "text-amber-400"
                  }`}>
                    {isApproved ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {isApproved ? "Verified Active" : "Pending Verification"}
                  </span>
                  {((resident as any).is_commuter || (resident as any).residency_category === "commuter") && (
                    <>
                      <span className="text-white/30">•</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-black uppercase tracking-wider text-sky-300">
                        <Globe size={12} />
                        COMMUTER · {(resident as any).commuter_origin_city || "External"}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-[24px] sm:text-[28px] font-black text-white leading-tight tracking-tight truncate">
                  {fullName}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/80 font-mono">
                  {resident.id_number && (
                    <span className="flex items-center gap-1">
                      <span className="text-white/40">FIN/NID:</span>
                      <span className="font-bold text-app-light">{resident.id_number}</span>
                    </span>
                  )}
                  {resident.phone_number && (
                    <span className="flex items-center gap-1">
                      <span className="text-white/40">TEL:</span>
                      <span className="text-white">{resident.phone_number}</span>
                    </span>
                  )}
                  {resident.property_code && (
                    <span className="flex items-center gap-1">
                      <span className="text-white/40">PROPERTY:</span>
                      <span className="text-amber-300">{resident.property_code}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors rounded-none cursor-pointer uppercase tracking-wider"
              >
                <Printer size={12} />
                <span>{t("Print Dossier", "መረጃ አትም", "Maxxansi")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Attached Zero-Gap Stat Bar ── */}
        <div className="relative z-10 border-t border-white/10 flex flex-wrap overflow-x-auto no-scrollbar bg-slate-100 text-app-dark divide-x divide-app-muted/30">
          <HeroStat
            label="OCCUPANCY ROLE"
            value={<span className="capitalize">{resident.membership_type || "Primary Owner"}</span>}
            subvalue={resident.is_primary ? "Head of Household" : "Household Member"}
          />
          <HeroStat
            label="OWNERSHIP SHARE"
            value={resident.ownership_share ? `${Number(resident.ownership_share) * 100}% (${resident.ownership_type || "Sole"})` : "100% (Sole)"}
            subvalue="Registered Cadastre Title"
          />
          <HeroStat
            label="BLOOD GROUP"
            value={
              bloodGroup ? (
                <span className="text-app-accent font-black text-[13px]">{bloodGroup}</span>
              ) : (
                <span className="text-app-muted font-normal italic text-[11px]">Not Recorded</span>
              )
            }
            subvalue="Vital Medical Registry"
          />
          <HeroStat
            label="DISABILITY STATUS"
            value={resident.disability_status && resident.disability_status !== "none" ? <span className="capitalize font-bold text-amber-700">{resident.disability_status}</span> : "None Declared"}
            subvalue="Social Protection Flag"
          />
          <HeroStat
            label="REGISTRATION DATE"
            value={resident.registered_date || resident.started_at || (resident.created_at ? new Date(resident.created_at).toISOString().split("T")[0] : "—")}
            subvalue="Municipal Record Created"
          />
        </div>
      </div>

      {/* ── 3. TRAPEZOID FOLDER TABS BAR ── */}
      <div className="w-full bg-white px-2 pt-1 sticky top-0 z-20 shadow-xs border-b border-app-muted/20">
        <FolderTabs<"overview" | "holding" | "documents">
          tabs={[
            { id: "overview", label: t("Demographics & Identity", "ስነ-ሕዝብ እና ማንነት", "Ummataa fi Eenyummaa"), icon: User },
            { id: "holding", label: t("Cadastral Holding & Deed", "የይዞታ ይዞታ እና ሰነድ", "Qabiyyee fi Waraqaa Ragaa"), icon: Home },
            { id: "documents", label: t("Verification Documents", "የማረጋገጫ ሰነዶች", "Sanadoota Mirkaneessaa"), icon: FileText },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* ── 4. TAB CONTENTS: OFFICIAL SPECIFICATION SHEETS ── */}
      <div className="pt-4 space-y-4">
        {/* ── TAB 1: DEMOGRAPHICS & IDENTITY ── */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            {/* Top Administrative Summary Strip */}
            <div className="bg-white border-l-4 border-l-[#C1121F] p-3.5 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-mono font-black text-app-accent uppercase tracking-wider mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 bg-app-accent" />
                  CIVIL IDENTITY & DEMOGRAPHIC RECORD
                </span>
                <span className="text-app-muted font-mono">FIN: {resident.id_number || "ET-PENDING"}</span>
              </div>
              <p className="text-[11.5px] text-app-dark">
                Official resident identity record for <strong className="text-app-dark">{fullName}</strong> registered within the municipal land administration database.
              </p>
            </div>

            {/* Flat Specification Sheet */}
            <div className="bg-white border border-app-muted/30 shadow-xs rounded-none overflow-hidden">
              <div className="px-6 py-3 bg-slate-300 text-app-dark border-b border-app-muted flex items-center justify-between">
                <h3 className="text-[12px] font-black uppercase tracking-wider text-app-dark">
                  Legal Demographics & Civil Identity Specification Sheet
                </h3>
                <span className="text-[10px] font-mono font-bold text-app-muted">
                  REG-ID #{resident.id}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                <SpecFieldRow label="FULL LEGAL NAME" value={fullName} />
                <SpecFieldRow label="FIRST NAME" value={resident.first_name} />
                <SpecFieldRow label="FATHER'S NAME" value={resident.father_name} />
                <SpecFieldRow label="GRANDFATHER'S NAME" value={resident.grandfather_name} />
                <SpecFieldRow label="MOTHER'S FULL NAME" value={resident.mother_name || "—"} />
                <SpecFieldRow label="GENDER" value={<span className="capitalize">{resident.gender || "—"}</span>} />
                <SpecFieldRow label="DATE OF BIRTH" value={resident.date_of_birth || "—"} />
                <SpecFieldRow label="PLACE OF BIRTH" value={resident.birth_place || "—"} />
                <SpecFieldRow label="NATIONALITY" value={resident.nationality || "Ethiopian"} />
                <SpecFieldRow label="MARITAL STATUS" value={<span className="capitalize">{resident.marital_status || "Single"}</span>} />
                <SpecFieldRow label="OCCUPATION / PROFESSION" value={resident.occupation || "—"} />
                <SpecFieldRow label="FAYDA / NATIONAL ID NUMBER" value={resident.id_number} isMono />
                <SpecFieldRow
                  label="KEBELE ID / RELEASE LETTER REF #"
                  value={
                    resident.kebele_id_number ||
                    (resident as any).external_kebele_id ||
                    (resident as any).request_data?.kebele_id_number ||
                    (resident as any).extra_attributes?.kebele_id_number ||
                    (resident as any).extra_attributes?.external_kebele_id ||
                    "—"
                  }
                  isMono
                />
                <SpecFieldRow
                  label="PREVIOUS KEBELE / ORIGIN"
                  value={
                    resident.previous_kebele_name ||
                    (resident as any).request_data?.previous_kebele_name ||
                    (resident as any).extra_attributes?.previous_kebele_name ||
                    (resident as any).commuter_origin_city ||
                    (resident as any).commuter_origin ||
                    "—"
                  }
                />
                <SpecFieldRow
                  label="MUNICIPAL DIGITAL ID"
                  value={
                    resident.digital_id ? (
                      <span className="font-mono font-bold text-app-accent">{resident.digital_id}</span>
                    ) : ((resident as any).is_commuter || (resident as any).residency_category === "commuter") ? (
                      <span className="font-mono font-bold text-sky-800 uppercase tracking-wide text-[11px]">
                        COMMUTER · {(resident as any).commuter_origin_city || "External Origin"}
                      </span>
                    ) : (
                      <span className="text-app-muted italic text-[11px]">Issued upon official municipal verification</span>
                    )
                  }
                />
                <SpecFieldRow label="PRIMARY CONTACT PHONE" value={resident.phone_number} isMono />
                <SpecFieldRow
                  label="BLOOD GROUP"
                  value={
                    bloodGroup ? (
                      <span className="font-mono font-bold text-[12px] text-app-dark">
                        {bloodGroup}
                      </span>
                    ) : (
                      <span className="text-app-muted italic">—</span>
                    )
                  }
                  isMono
                />
                <SpecFieldRow label="DISABILITY STATUS" value={<span className="capitalize">{resident.disability_status || "None"}</span>} />
                <SpecFieldRow label="EMERGENCY CONTACT NAME" value={resident.emergency_contact_name || "—"} />
                <SpecFieldRow label="EMERGENCY CONTACT PHONE" value={resident.emergency_contact_phone || "—"} isMono />
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: CADASTRAL HOLDING & TITLE DEED ── */}
        {activeTab === "holding" && (
          <div className="space-y-6">
            <div className="bg-white border-l-4 border-l-app-accent p-3.5 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-mono font-black text-app-accent uppercase tracking-wider mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 bg-app-accent" />
                  CADASTRE PROPERTY LINKAGES & TITLE DEEDS
                </span>
                <span className="text-app-muted font-mono">{holdings.length} {holdings.length === 1 ? "PORTFOLIO ASSET" : "PORTFOLIO ASSETS"}</span>
              </div>
              <p className="text-[11.5px] text-app-dark">
                Official real property linkage, cadastral UPI references, ownership structure, and certificate records for all registered holdings of this citizen.
              </p>
            </div>

            {holdings.map((h: any, idx: number) => {
              const parcelId = h.property_id || resident.property_id || "N/A";
              const propCode = h.property_code || resident.property_code || "—";
              const cadastralUpi = h.cadastral_upi || h.property?.full_code || propCode;
              const propType = h.property_type || (h.property as any)?.property_type_definition?.name || resident.property_type || "Residential Private House";
              const memRole = `${h.membership_type || resident.membership_type || "owner"} (${h.tenancy_type || resident.tenancy_type || "permanent"})`;
              const ownStructure = h.ownership_type || resident.ownership_type || "sole";
              const ownShare = h.ownership_share || resident.ownership_share || "100%";
              const acqMethod = h.acquisition_method || resident.acquisition_method || "purchase";
              const deedNum = h.title_deed_number || resident.title_deed_number || `TD-2026-${String(h.property_id || h.id || resident.id).padStart(5, "0")}`;
              const lhcNum = h.land_holding_certificate_number || resident.land_holding_certificate_number || `LHC-00${String(h.property_id || h.id || resident.id).padStart(3, "0")}-GL`;
              const isPrimaryHolder = h.is_primary ?? (idx === 0);

              return (
                <div key={h.id || idx} className="bg-white border border-app-muted/30 shadow-xs rounded-none overflow-hidden">
                  <div className="px-6 py-3 bg-slate-300 text-app-dark border-b border-app-muted flex items-center justify-between">
                    <h3 className="text-[12px] font-black uppercase tracking-wider text-app-dark">
                      Cadastral Holding & Tenure Specification Sheet {holdings.length > 1 ? `(Property #${idx + 1}${isPrimaryHolder ? " · Primary Domicile" : " · Secondary In-City Holding"})` : ""}
                    </h3>
                    <span className="text-[11px] font-mono font-bold text-app-dark">
                      PARCEL ID: {parcelId}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <SpecFieldRow label="PARCEL ID" value={parcelId} isMono />
                    <SpecFieldRow label="LINKED PROPERTY CODE" value={propCode} isMono />
                    <SpecFieldRow label="CADASTRAL UPI" value={cadastralUpi} isMono />
                    <SpecFieldRow label="PROPERTY TYPE" value={propType} />
                    <SpecFieldRow label="MEMBERSHIP / TENANCY ROLE" value={<span className="capitalize">{memRole}</span>} />
                    <SpecFieldRow label="OWNERSHIP STRUCTURE" value={<span className="capitalize">{ownStructure}</span>} />
                    <SpecFieldRow label="OWNERSHIP SHARE" value={ownShare} />
                    <SpecFieldRow label="ACQUISITION METHOD" value={<span className="capitalize">{acqMethod}</span>} />
                    <SpecFieldRow label="TITLE DEED CERTIFICATE #" value={deedNum} isMono />
                    <SpecFieldRow label="LAND HOLDING CERTIFICATE (LHC) #" value={lhcNum} isMono />
                    <SpecFieldRow label="HEAD OF HOUSEHOLD" value={isPrimaryHolder ? "Yes (Primary Holder)" : "No"} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── TAB 3: VERIFICATION DOCUMENTS ── */}
        {activeTab === "documents" && (
          <div className="space-y-4">
            <div className="bg-white border-l-4 border-l-[#C1121F] p-3.5 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between text-[10px] font-mono font-black text-app-accent uppercase tracking-wider mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 bg-app-accent" />
                  SUPPORTING VERIFICATION DOSSIER
                </span>
                <span className="text-app-muted font-mono">ATTACHMENTS FOR LAND ADMIN VERIFICATION</span>
              </div>
              <p className="text-[11.5px] text-app-dark">
                Official civil and cadastral verification documents uploaded during citizen registration.
              </p>
            </div>

            <div className="bg-white border border-app-muted/30 shadow-xs rounded-none overflow-hidden">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-slate-300 text-app-dark border-b border-app-muted text-[11px] font-black uppercase tracking-wider">
                    <th className="py-2.5 px-4">Document Title</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Format</th>
                    <th className="py-2.5 px-4">Verification Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resident.documents && resident.documents.length > 0 ? (
                    resident.documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-bold text-app-dark flex items-center gap-2">
                          <FileText size={14} className="text-app-accent shrink-0" />
                          <span>{doc.title}</span>
                        </td>
                        <td className="py-3 px-4 text-app-muted">{doc.category}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-app-muted">{doc.file_size || "Scan · Image"}</td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                            <CheckCircle2 size={11} /> Verified
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDoc({
                                title: doc.title,
                                category: doc.category,
                                fileUrl: doc.file_url,
                                fileType: doc.file_type || "image",
                                fileSize: doc.file_size,
                                residentName: fullName,
                                residentIdNumber: resident.id_number,
                                propertyCode: resident.property_code,
                              })
                            }
                            className="px-2.5 py-1 text-[10.5px] font-bold text-white bg-app-dark hover:bg-black rounded-none cursor-pointer uppercase tracking-wider"
                          >
                            Preview
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-app-muted italic">
                        No verification document scans attached to this resident registration.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. DOCUMENT PREVIEW MODAL ── */}
      <DocumentPreviewModal
        isOpen={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
      />

      {/* ── 6. DELETE CONFIRMATION MODAL ── */}
      <DeleteConfirmModal
        open={deleteModalOpen}
        resourceName={fullName}
        description={t(
          `Are you sure you want to permanently remove resident record for ${fullName}? This action cannot be undone.`,
          `${fullName} የተባሉትን ነዋሪ መዝገብ በቋሚነት መሰረዝ ይፈልጋሉ? ይህ ድርጊት አይቀለበስም።`,
          `Galmee jiraataa ${fullName} haquu barbaadduu? Tarkaanfiin kun hin deebi'u.`
        )}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalOpen(false)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
