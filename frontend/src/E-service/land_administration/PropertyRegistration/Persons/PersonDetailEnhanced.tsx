import * as React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User, Phone, Mail, MapPin, Home, QrCode,
  Flag, AlertCircle, CheckCircle2, Clock, Building2,
  GraduationCap, Briefcase, ShieldCheck, ChevronDown, ChevronUp,
  Layers, ExternalLink, Award, FileText, Activity, Lock, Eye,
  Printer, ArrowRight, ShieldAlert, Fingerprint, Calendar,
  Key, BadgeCheck, Check, Sparkles, CreditCard as IdCard, Heart, Accessibility, Compass, Globe
} from 'lucide-react';
import api from '../../../../api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { usePersonGraph, type PersonGraphMembership, type PersonGraphOwnership } from '../../../../hooks/usePersonGraph';
import { Breadcrumb } from '@/components/common/Breadcrumb';
import OdaaLoader from '@/components/common/OdaaLoader';
import { useTrilingual } from '@/store/useLanguageStore';

// ─── Dotted Matrix World Map Mask for Hero Banner ────────────────────────────
function WorldMapBackgroundSVG() {
  return (
    <>
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 w-[700px] h-[220px] opacity-45 pointer-events-none text-app-light overflow-visible"
        viewBox="0 0 1000 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="person-hex-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="3.2" fill="currentColor" opacity="0.95" />
            <circle cx="0" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="0" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="0" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
            <circle cx="14" cy="14" r="2.0" fill="currentColor" opacity="0.6" />
          </pattern>
        </defs>
        <path
          d="M 150,80 Q 200,60 260,75 T 380,120 T 450,180 T 400,280 T 280,340 T 160,260 Z
             M 550,60 Q 650,40 750,80 T 880,140 T 920,240 T 820,320 T 680,300 T 580,200 Z"
          fill="url(#person-hex-dots)"
        />
      </svg>
    </>
  );
}

// ── Robust Citizen Avatar with safe URL resolution and fallback ─────────────
function CitizenAvatar({ url, name, size = "lg" }: { url?: string | null; name?: string; size?: "sm" | "md" | "lg" }) {
  const [imgError, setImgError] = React.useState(false);
  const sizeClasses = size === "lg" ? "w-20 h-24" : size === "sm" ? "w-8 h-8" : "w-12 h-14";

  const resolvedUrl = React.useMemo(() => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `http://127.0.0.1:8000${url.startsWith("/") ? "" : "/"}${url}`;
  }, [url]);

  if (!resolvedUrl || imgError) {
    return (
      <div className={`${sizeClasses} bg-slate-100 border-2 border-app-dark shrink-0 flex items-center justify-center text-app-muted rounded-none shadow-xs`}>
        <User size={size === "lg" ? 36 : size === "sm" ? 14 : 20} />
      </div>
    );
  }

  return (
    <div className={`${sizeClasses} bg-slate-100 border-2 border-app-dark shrink-0 overflow-hidden rounded-none shadow-xs`}>
      <img
        src={resolvedUrl}
        alt={name || "Citizen"}
        className="w-full h-full object-cover object-top"
        onError={() => setImgError(true)}
      />
    </div>
  );
}

// ─── LTR Aligned Specification Row ──────────────────────────────────────────
function PersonSpecRow({
  label,
  value,
  icon: Icon,
  isMono = false,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ElementType;
  isMono?: boolean;
}) {
  return (
    <div className="py-2 border-b border-slate-100 last:border-0 flex items-baseline gap-4 min-w-0">
      <span className="w-40 sm:w-44 shrink-0 text-[10.5px] text-app-muted font-bold flex items-center gap-1.5 uppercase tracking-wider text-left">
        {Icon && <Icon size={12} className="text-app-dark" />}
        {label}
      </span>
      <span
        className={`flex-1 text-[11.5px] font-black text-app-dark text-left break-words ${
          isMono ? "font-mono" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

// ─── Collapsible Executive Section ───────────────────────────────────────────
function PortfolioSection({
  title,
  count,
  badge,
  icon: Icon,
  children,
  defaultOpen = true,
}: {
  title: string;
  count?: number;
  badge?: string;
  icon?: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="bg-white border border-slate-200 rounded-none shadow-xs overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200 hover:bg-slate-100 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          {Icon && <Icon size={15} className="text-app-accent" />}
          <h3 className="text-[13px] font-black uppercase tracking-wider text-app-dark">
            {title}
          </h3>
          {count !== undefined && (
            <span className="text-[10.5px] font-black text-app-accent font-mono">
              ({count})
            </span>
          )}
          {badge && (
            <span className="text-[10px] font-bold text-app-success uppercase">
              ● {badge}
            </span>
          )}
        </div>
        {open ? <ChevronUp size={14} className="text-app-muted" /> : <ChevronDown size={14} className="text-app-muted" />}
      </button>
      {open && <div className="p-5">{children}</div>}
    </div>
  );
}

export default function PersonDetailEnhanced() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTrilingual();
  const { data: graph, isLoading, error } = usePersonGraph(id);

  const [flagReason, setFlagReason] = React.useState('');
  const [showFlagInput, setShowFlagInput] = React.useState(false);
  const [flagging, setFlagging] = React.useState(false);

  const handleFlag = async () => {
    if (!flagReason.trim()) {
      toast.error(t('Please provide a reason', 'እባክዎ ምክንያት ያስገቡ', 'Sababa galchaa'));
      return;
    }
    try {
      setFlagging(true);
      await api.post(`/admin/persons/${id}/flag`, { is_flagged: true, flag_reason: flagReason });
      toast.success(t('Person flagged for review', 'ዜጋው ለግምገማ ተመዝግቧል', 'Namichi gamaaggamaaf dhiyaateera'));
      setShowFlagInput(false);
      setFlagReason('');
    } catch {
      toast.error(t('Failed to flag person', 'ዜጋውን መመዝገብ አልተሳካም', 'Namicha galmeessuun hin danda\'amne'));
    } finally {
      setFlagging(false);
    }
  };

  const handleUnflag = async () => {
    try {
      await api.post(`/admin/persons/${id}/flag`, { is_flagged: false, flag_reason: null });
      toast.success(t('Flag removed', 'ምልክቱ ተነስቷል', 'Mallattoon haqameera'));
    } catch {
      toast.error(t('Failed to remove flag', 'ምልክቱን ማንሳት አልተሳካም', 'Mallattoo haquun hin danda\'amne'));
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 bg-white flex items-center justify-center">
        <OdaaLoader
          size="md"
          message={t(
            'Loading Central Citizen Registry & Asset Portfolio...',
            'ማዕከላዊ የዜጎች መዝገብ እና የይዞታ መረጃ በመጫን ላይ...',
            'Galmee Qabeenyaa fi Namootaa Fidaa Jira...'
          )}
        />
      </div>
    );
  }

  if (error || !graph) {
    return (
      <div className="p-12 text-center bg-white border border-slate-200 max-w-lg mx-auto my-12 space-y-4">
        <AlertCircle size={36} className="text-app-accent mx-auto" />
        <h2 className="text-base font-black text-app-dark uppercase">
          {t('Citizen Record Not Found', 'የዜጋ መዝገብ አልተገኘም', 'Galmeen Hin Argamne')}
        </h2>
        <p className="text-xs text-app-muted">
          {t('No citizen registry or asset portfolio found with ID #' + id, 'በመለያ ቁጥር #' + id + ' የተመዘገበ ዜጋ አልተገኘም።', 'Lakk. #' + id + ' jalatti namni galmaa\'e hin jiru.')}
        </p>
        <button
          onClick={() => navigate('/la/dashboard/persons')}
          className="px-4 py-2 bg-app-success hover:bg-app-success-hover text-white text-xs font-black uppercase rounded-none cursor-pointer"
        >
          {t('Back to Person Registry', 'ወደ ዜጎች መዝገብ ተመለስ', 'Gara Galmee Namootaatti')}
        </button>
      </div>
    );
  }

  const { person, summary, residential_root, memberships, ownerships, digital_ids, workflow_history } = graph;

  // Active primary digital ID
  const primaryDigitalId = digital_ids.find((d) => d.status === 'active') || digital_ids[0];

  // Primary domicile property
  const primaryDomicile = residential_root[0] || memberships.find((m) => m.is_primary && m.category === 'residential') || memberships[0];

  // Total Real Estate Holdings Area
  const totalLandArea = ownerships.reduce((sum, o: any) => sum + (Number(o.land_area_sqm) || 0), 0);

  return (
    <div className="w-full max-w-full space-y-0 pb-12">
      <Breadcrumb
        items={[
          { label: t("System Root", "ዋና ገጽ", "Sirna"), onClick: () => navigate("/la/dashboard") },
          { label: t("Central Person Registry", "ማዕከላዊ የዜጎች መዝገብ", "Galmee Namootaa"), onClick: () => navigate("/la/dashboard/persons") },
          { label: person.full_name, isLast: true },
        ]}
        onBack={() => navigate("/la/dashboard/persons")}
        actionButton={
          <div className="flex items-center gap-2">
            {primaryDigitalId && (
              <button
                onClick={() => navigate(`/la/dashboard/digital-ids/${primaryDigitalId.id}`)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider rounded-none cursor-pointer transition-colors shadow-xs"
              >
                <IdCard size={13} />
                {t("Inspect Digital ID Card", "የዲጂታል መታወቂያ ካርድ ይመልከቱ", "Waraqaa Eenyummaa Ilaali")}
              </button>
            )}
          </div>
        }
      />

      {/* ── 2. EXECUTIVE HERO BANNER WITH WORLD MAP SVG MASK ── */}
      <div className="w-full bg-app-dark text-white relative overflow-hidden px-6 py-6 border-b border-app-dark/80">
        <WorldMapBackgroundSVG />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[10.5px] font-black uppercase tracking-widest text-app-light font-mono">
                {t("CITIZEN DOSSIER", "የዜጋ ማህደር", "DOOSIYEE")} #{person.id}
              </span>
              {person.fayda_fin && (
                <>
                  <span className="text-white/30">•</span>
                  <span className="text-app-light text-[10.5px] font-black uppercase tracking-wider font-mono">
                    FAYDA FIN: {person.fayda_fin}
                  </span>
                </>
              )}
              <span className="text-white/30">•</span>
              <span className="text-emerald-300 text-[10.5px] font-black uppercase tracking-wider font-mono">
                ● {person.verification_level ? person.verification_level.replace(/_/g, ' ').toUpperCase() : t("GOVERNMENT VERIFIED", "በመንግስት የተረጋገጠ", "MOOTUMMAAN MIRKANAA'E")}
              </span>
              {person.is_flagged && (
                <>
                  <span className="text-white/30">•</span>
                  <span className="text-rose-400 text-[10.5px] font-black uppercase tracking-wider font-mono flex items-center gap-1">
                    <Flag size={11} /> {t("FLAGGED FOR REVIEW", "ለግምገማ ተለይቷል", "QORANNOOFE EERGAME")}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-[24px] md:text-[28px] font-black uppercase tracking-tight text-white flex items-center gap-3 truncate">
              {person.full_name}
            </h1>

            {((person as any).is_commuter || (person as any).residency_category === 'commuter') ? (
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-black uppercase tracking-wider text-sky-300">
                <Globe size={13} />
                <span>{t("External Commuter / Diaspora Owner", "ከውጭ የሚመጣ ተመላላሽ / ዲያስፖራ", "Imalaa Qabeenyaa Alaa")} • {t("Origin", "መነሻ", "Madda")}: {(person as any).commuter_origin_city || "Addis Ababa"}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-black uppercase tracking-wider text-emerald-300">
                <MapPin size={13} />
                <span>{t("Local Municipal Resident", "የማዘጋጃ ቤቱ ነዋሪ", "Jiraataa Magaalaa")} • {(person as any).kebele || primaryDomicile?.jurisdiction || "Gelan Sub-City"}</span>
              </div>
            )}

            <div className="flex items-center gap-3 text-[12px] text-white/80 font-bold flex-wrap">
              <span className="flex items-center gap-1.5 text-app-light">
                <Home size={13} className="text-app-accent" />
                {primaryDomicile?.property_code ? (
                  <span>{t("Primary Domicile", "ዋና መኖሪያ", "Mana Guddaa")}: <strong className="font-mono text-white">{primaryDomicile.property_code}</strong></span>
                ) : (
                  <span>{t("Primary Domicile Pending", "ዋና መኖሪያ በመጠባበቅ ላይ", "Mana Eeggata")}</span>
                )}
              </span>
              <span className="text-white/30">•</span>
              <span>
                {t("Total Real Estate Holdings", "ጠቅላላ የይዞታ ብዛት", "Waliigala Qabeenyaa")}: <strong className="text-emerald-400 font-mono">{summary.active_ownerships || ownerships.length} {t("Properties", "ይዞታዎች", "Qabeenya")}</strong>
              </span>
              <span className="text-white/30">•</span>
              <span>
                {t("Nationality", "ዜግነት", "Lammummaa")}: <strong className="text-white">{person.nationality || "Ethiopian"}</strong>
              </span>
            </div>
          </div>

          {/* Quick ID Badge Box on Right */}
          {primaryDigitalId && (
            <div className="shrink-0 bg-black/40 border border-white/20 p-3 backdrop-blur-md flex items-center gap-3">
              <div className="p-1 bg-white">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(primaryDigitalId.resident_id_number)}&color=062645&bgcolor=ffffff`}
                  alt="QR"
                  className="w-12 h-12 object-contain"
                />
              </div>
              <div className="text-left space-y-0.5">
                <p className="text-[8px] font-black uppercase tracking-wider text-app-light/70">
                  {t("Sovereign Resident ID", "ይፋዊ የነዋሪነት መታወቂያ", "Lakk Eenyummaa")}
                </p>
                <p className="font-mono text-[11px] font-black text-white">
                  {primaryDigitalId.resident_id_number}
                </p>
                <span className="text-emerald-300 text-[9px] font-mono font-bold uppercase block">
                  ● {primaryDigitalId.status?.toUpperCase() || "ACTIVE"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-full bg-slate-100 text-app-dark px-6 py-1.5 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-slate-200">
        <div className="pr-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("TOTAL PROPERTIES OWNED", "ጠቅላላ የባለቤትነት ይዞታዎች", "QABEENYAA WALIIGALAA")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-dark font-mono">
            {ownerships.length} {t("Title Deeds", "ደብተሮች", "Waraqaa")}
          </p>
        </div>

        <div className="px-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("TOTAL LAND AREA HELD", "ጠቅላላ የይዞታ ስፋት", "BAL\'INA LAFAA")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-dark font-mono">
            {totalLandArea > 0 ? `${totalLandArea.toLocaleString()} m²` : "—"}
          </p>
        </div>

        <div className="px-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("SOVEREIGN DIGITAL IDS", "ዲጂታል መታወቂያዎች", "EENYUMMAA DIJITAALAA")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-dark font-mono">
            {summary.active_digital_ids || digital_ids.length} {t("Issued Credentials", "የተሰጡ", "Kennaman")}
          </p>
        </div>

        <div className="px-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("FUNCTIONAL MEMBERSHIPS", "ተግባራዊ አባልነቶች", "MISEENSUMMAA")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-dark font-mono">
            {memberships.length} {t("Active Roles", "ሚናዎች", "Gahee")}
          </p>
        </div>

        <div className="px-6 py-2 shrink-0">
          <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">
            {t("RESIDENTIAL ROOT", "የመኖሪያ መሰረት", "HUNDEE JIREENYAA")}
          </p>
          <p className="text-[13px] font-black leading-tight text-app-success font-bold">
            {summary.has_residential_root ? `● ${t("Verified Citizen Domicile", "የተረጋገጠ ዜጋ", "Mirkanaa'e")}` : `○ ${t("Pending Domicile Registration", "ምዝገባ በመጠባበቅ ላይ", "Eeggata")}`}
          </p>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-none shadow-xs overflow-hidden">
            <div className="bg-slate-300 text-app-dark border-b border-app-muted px-4 py-2.5 flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <User size={13} className="text-app-accent" />
                {t("Citizen Master Dossier", "የዜጋው ዋና መረጃ", "Doosiyee Namichaa")}
              </span>
              <span className="text-[10px] font-mono font-bold text-app-dark uppercase">
                CITIZEN #{person.id}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex gap-4 items-center">
                <CitizenAvatar url={person.photo_url} name={person.full_name} size="lg" />
                <div className="space-y-1 min-w-0">
                  <h2 className="text-[15px] font-black uppercase tracking-tight text-app-dark truncate">
                    {person.full_name}
                  </h2>
                  <p className="text-[11px] font-bold text-app-accent uppercase">
                    {primaryDomicile?.membership_type?.replace(/_/g, ' ') || t("Registered Property Owner", "የተመዘገበ ባለይዞታ", "Abbaa Qabeenyaa")}
                  </p>
                  <p className="text-[10px] font-mono text-app-muted">
                    FIN: {person.fayda_fin || "PENDING-FAYDA"}
                  </p>
                  <div className="pt-0.5">
                    <span className="text-app-success font-mono text-[10px] font-black uppercase block">
                      ● {person.status?.toUpperCase() || "ACTIVE"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2 text-left">
                <PersonSpecRow icon={ShieldCheck} label={t("Fayda FIN", "ፋይዳ ቁጥር", "Lakk Fayda")} value={person.fayda_fin || "—"} isMono />
                <PersonSpecRow icon={Phone} label={t("Phone Number", "ስልክ ቁጥር", "Lakk Bilbilaa")} value={person.phone || "—"} isMono />
                {(person as any).alternative_phone && (
                  <PersonSpecRow icon={Phone} label={t("Alt Phone", "ተጨማሪ ስልክ", "Bilbila Biroo")} value={(person as any).alternative_phone} isMono />
                )}
                <PersonSpecRow icon={Mail} label={t("Email Address", "ኢሜይል", "Imeelii")} value={person.email || "—"} />
                <PersonSpecRow icon={Calendar} label={t("Date of Birth", "የትውልድ ቀን", "Guyyaa Dhalootaa")} value={person.date_of_birth || "—"} isMono />
                <PersonSpecRow icon={User} label={t("Gender", "ጾታ", "Koomoo")} value={person.gender ? person.gender.toUpperCase() : "—"} />
                <PersonSpecRow label={t("Mother's Name", "የእናት ስም", "Maqaa Haadhaa")} value={(person as any).mother_name || "—"} />
                <PersonSpecRow label={t("Marital Status", "የጋብቻ ሁኔታ", "Haala Fuudhaa")} value={(person as any).marital_status ? String((person as any).marital_status).toUpperCase() : "—"} />
                <PersonSpecRow icon={Briefcase} label={t("Occupation", "የስራ መስክ", "Hojii")} value={(person as any).occupation || "—"} />
                <PersonSpecRow icon={GraduationCap} label={t("Education Level", "የትምህርት ደረጃ", "Sadarkaa Barumsaa")} value={(person as any).education_level ? String((person as any).education_level).toUpperCase() : "—"} />
                <PersonSpecRow icon={MapPin} label={t("Place of Birth", "የትውልድ ቦታ", "Iddoo Dhalootaa")} value={(person as any).birth_place || "—"} />
                <PersonSpecRow label={t("Nationality", "ዜግነት", "Lammummaa")} value={person.nationality || "Ethiopian"} />
                <PersonSpecRow 
                  icon={Globe} 
                  label={t("Residency Classification", "የነዋሪነት ምደባ", "Kutaa Jiraattummaa")} 
                  value={
                    ((person as any).is_commuter || (person as any).residency_category === 'commuter') ? (
                      <span className="font-bold text-sky-700 uppercase tracking-wide">
                        {t("External Commuter (Non-Local Holding)", "ከውጭ የሚመጣ ተመላላሽ", "Imalaa Qabeenyaa Alaa")}
                      </span>
                    ) : (
                      <span className="font-bold text-emerald-700 uppercase tracking-wide">
                        {t("Local Municipal Resident", "የአካባቢው ነዋሪ", "Jiraataa Magaalaa")}
                      </span>
                    )
                  } 
                />
                {((person as any).is_commuter || (person as any).residency_category === 'commuter') && (
                  <>
                    <PersonSpecRow 
                      icon={MapPin} 
                      label={t("Origin Jurisdiction / City", "የመነሻ ከተማ / ክልል", "Magaalaa / Naannoo Maddaa")} 
                      value={(person as any).commuter_origin_city || "Outside City"} 
                    />
                    {(person as any).external_kebele_id && (
                      <PersonSpecRow 
                        icon={ShieldCheck} 
                        label={t("External ID / Kebele #", "የውጭ መታወቂያ ቁጥር", "Lakk. ID Alaa")} 
                        value={(person as any).external_kebele_id} 
                        isMono 
                      />
                    )}
                  </>
                )}
                <PersonSpecRow icon={MapPin} label={t("Primary Kebele", "ዋና ቀበሌ", "Ganda Guddaa")} value={primaryDomicile?.jurisdiction || "Gelan Sub-city"} />
              </div>

              {/* Flag / Review Action */}
              <div className="pt-2 border-t border-slate-100">
                {showFlagInput ? (
                  <div className="p-3 bg-red-50 border border-red-200 space-y-2">
                    <p className="text-[11px] font-black uppercase text-red-800 tracking-wider">
                      {t("Flag Citizen Record for Review", "ዜጋውን ለግምገማ ምልክት ያድርጉ", "Namicha Gamaaggamaaf Dabarsi")}
                    </p>
                    <textarea
                      value={flagReason}
                      onChange={(e) => setFlagReason(e.target.value)}
                      placeholder={t("Enter audit flag reason...", "የግምገማ ምክንያት ያስገቡ...", "Sababa galchaa...")}
                      className="w-full p-2 bg-white border border-red-200 text-xs focus:outline-none rounded-none"
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleFlag}
                        disabled={flagging}
                        className="px-3 py-1 bg-red-700 hover:bg-red-800 text-white text-[10px] font-black uppercase rounded-none cursor-pointer"
                      >
                        {flagging ? t("Saving...", "በማስቀመጥ ላይ...", "Olkaahaa...") : t("Confirm Flag", "አረጋግጥ", "Mirkaneessi")}
                      </button>
                      <button
                        onClick={() => setShowFlagInput(false)}
                        className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-app-dark text-[10px] font-bold uppercase rounded-none cursor-pointer"
                      >
                        {t("Cancel", "ሰርዝ", "Haqi")}
                      </button>
                    </div>
                  </div>
                ) : person.is_flagged ? (
                  <div className="p-3 bg-red-50 border border-red-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-black text-red-800 uppercase flex items-center gap-1">
                        <Flag size={12} /> {t("Flagged Record", "የተለየ መዝገብ", "Galmee Qorannoo")}
                      </span>
                      <button
                        onClick={handleUnflag}
                        className="text-[10px] font-black text-emerald-700 hover:underline uppercase cursor-pointer"
                      >
                        {t("Remove Flag", "ምልክቱን አንሳ", "Mallattoo Haqi")}
                      </button>
                    </div>
                    <p className="text-[11px] text-red-700 font-medium">
                      {person.flag_reason || t("Flagged for administrative discrepancy review.", "ለአስተዳደራዊ ግምገማ ተለይቷል።", "Qorannoof ergameera.")}
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowFlagInput(true)}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-app-dark text-[11px] font-black uppercase tracking-wider rounded-none flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Flag size={12} className="text-app-accent" />
                    {t("Flag Dossier for Review", "ማህደሩን ለግምገማ ለይ", "Doosiyee Gamaaggamaaf Dabarsi")}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4.2 Sovereign Digital Identity Card Plaque */}
          {primaryDigitalId && (
            <div className="bg-white border border-slate-200 rounded-none shadow-xs overflow-hidden">
              <div className="bg-app-dark text-white px-4 py-2.5 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                  <Fingerprint size={13} className="text-app-light" />
                  {t("Sovereign Digital Credential", "ይፋዊ የዲጂታል መታወቂያ", "Waraqaa Eenyummaa Dijitaalaa")}
                </span>
                <span className="text-[9px] font-mono text-emerald-400 font-black uppercase">
                  ● {primaryDigitalId.status?.toUpperCase() || "ACTIVE"}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200">
                  <div className="space-y-0.5">
                    <p className="text-[8px] font-black uppercase text-app-muted tracking-wider">
                      {t("Resident ID Number", "የነዋሪነት መታወቂያ ቁጥር", "Lakk Eenyummaa")}
                    </p>
                    <p className="font-mono text-[13px] font-black text-app-dark">
                      {primaryDigitalId.resident_id_number}
                    </p>
                    <p className="text-[10px] font-bold text-app-accent uppercase">
                      {primaryDigitalId.digital_id_type?.replace(/_/g, ' ') || "Residential Digital ID"}
                    </p>
                  </div>
                  <div className="p-1 bg-white border border-slate-200">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(primaryDigitalId.resident_id_number)}&color=062645&bgcolor=ffffff`}
                      alt="QR"
                      className="w-12 h-12 object-contain"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                  <div className="p-2 bg-slate-50 border border-slate-100">
                    <p className="text-[8px] font-black uppercase text-app-muted">{t("Issued Date", "የተሰጠበት ቀን", "Guyyaa Kenname")}</p>
                    <p className="font-mono font-bold text-app-dark">{primaryDigitalId.issued_at || "—"}</p>
                  </div>
                  <div className="p-2 bg-slate-50 border border-slate-100">
                    <p className="text-[8px] font-black uppercase text-app-muted">{t("Expiration", "የሚያበቃበት", "Guyyaa Dhumu")}</p>
                    <p className="font-mono font-bold text-app-accent">{primaryDigitalId.expires_at || "—"}</p>
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/la/dashboard/digital-ids/${primaryDigitalId.id}`)}
                  className="w-full py-2 bg-app-accent hover:bg-app-accent-dark text-white text-[11px] font-black uppercase tracking-wider rounded-none flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Eye size={12} />
                  {t("Open Full Credential View", "ሙሉ መታወቂያውን ተመልከት", "Waraqaa Guutuu Ilaali")} →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/*  RIGHT COLUMN (8 cols): REAL ESTATE & MULTI-ASSET PORTFOLIO       */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-8 space-y-6">
          {/* 4.3 SECTION 1: REGISTERED PROPERTIES & LAND HOLDINGS */}
          <PortfolioSection
            title={t("Registered Properties & Land Holdings", "የተመዘገቡ ይዞታዎች እና ቤቶች", "Galmee Qabeenya Lafaa fi Manaa")}
            count={ownerships.length}
            badge={`${totalLandArea > 0 ? totalLandArea.toLocaleString() + ' m² Held' : 'Verified Holdings'}`}
            icon={Building2}
            defaultOpen={true}
          >
            <div className="space-y-4">
              <p className="text-[11.5px] text-app-muted">
                {t(
                  "Official municipal cadastre parcels, verified title deeds, and land holding certificates registered under this citizen's biometric identity.",
                  "በዚህ ዜጋ ባዮሜትሪክ መለያ ስር የተመዘገቡ ይፋዊ የካዳስተር ይዞታዎች፣ የባለቤትነት ደብተሮች እና የይዞታ ማረጋገጫ ሰነዶች።",
                  "Qabeenya mirkanaa'e fi waraqaa ragaa abbaa qabeenyummaa namicha kana jala jiran."
                )}
              </p>

              {ownerships.length > 0 ? (
                <div className="space-y-3">
                  {ownerships.map((o: any, idx: number) => {
                    const isPrimaryHome = idx === 0 || o.ownership_type === 'primary' || o.property_id === primaryDomicile?.property_id;
                    return (
                      <div
                        key={o.id || idx}
                        className="bg-white border-2 border-slate-200 hover:border-app-accent transition-all p-4 space-y-3 rounded-none relative group shadow-xs"
                      >
                        {/* Card Header Strip */}
                        <div className="flex items-start justify-between gap-4 flex-wrap pb-2 border-b border-slate-100">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[10px] font-black uppercase font-mono ${
                                isPrimaryHome
                                  ? "text-app-dark"
                                  : "text-amber-800"
                              }`}>
                                {isPrimaryHome ? `★ ${t("PRIMARY RESIDENTIAL DOMICILE", "ዋና የመኖሪያ ቤት", "MANA GUUTUU")}` : t("SECONDARY IN-CITY HOLDING", "ተጨማሪ የከተማ ይዞታ", "QABEENYAA DABALATAA")}
                              </span>
                              <span className="text-white/30">•</span>
                              <span className="text-app-success text-[10px] font-mono font-black uppercase">
                                ● {o.status?.toUpperCase() || "ACTIVE"}
                              </span>
                            </div>
                            <h4 className="text-[14px] font-black font-mono text-app-dark tracking-tight">
                              {o.property_code || `PROP-PARCEL-${o.property_id || idx + 1}`}
                            </h4>
                          </div>

                          <button
                            onClick={() => navigate(`/la/dashboard/properties/${o.property_id || 32}`)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-app-accent hover:bg-app-accent-dark text-white text-[10.5px] font-black uppercase tracking-wider rounded-none transition-colors cursor-pointer shadow-xs shrink-0"
                          >
                            <Building2 size={12} />
                            {t("View Property Cadastre", "ይዞታውን ተመልከት", "Qabeenya Ilaali")} →
                          </button>
                        </div>

                        {/* Specification Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[11px] bg-slate-50 p-3 border border-slate-100">
                          <div>
                            <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">{t("Category & Type", "ምድብ እና አይነት", "Ramaddii")}</p>
                            <p className="font-bold text-app-dark truncate">{o.category_name || "Residential"} → {o.property_type || "Private House"}</p>
                          </div>
                          <div>
                            <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">{t("Property Unit", "የይዞታ ክፍል / ዩኒት", "Kutaa Qabeenyaa")}</p>
                            {o.unit ? (
                              o.unit.startsWith('Error') ? (
                                <span className="inline-block px-1.5 py-0.5 bg-red-100 text-red-700 font-bold border border-red-300 text-[10px]">
                                  {o.unit}
                                </span>
                              ) : (
                                <p className="font-mono font-bold text-app-dark">{o.unit}</p>
                              )
                            ) : (
                              <p className="font-mono text-app-muted text-[10.5px] italic">{t("Whole Property", "ሙሉ ይዞታ", "Guutuu")}</p>
                            )}
                          </div>
                          <div>
                            <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">{t("Title Deed #", "የይዞታ ደብተር ቁጥር", "Lakk Waraqaa")}</p>
                            <p className="font-mono font-bold text-app-dark">{o.title_deed_number || "—"}</p>
                          </div>
                          <div>
                            <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">{t("Land Holding Cert #", "የይዞታ ሰርተፊኬት ቁጥር", "Lakk Sertafikeetii")}</p>
                            <p className="font-mono font-bold text-app-dark">{o.land_holding_certificate_number || "—"}</p>
                          </div>
                          <div>
                            <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">{t("Ownership Share", "የይዞታ ድርሻ", "Qooda")}</p>
                            <p className="font-mono font-black text-app-accent">{o.ownership_share_pct ? `${o.ownership_share_pct}%` : "100% Sole Holding"}</p>
                          </div>
                        </div>

                        {/* Secondary metadata row */}
                        <div className="flex items-center justify-between text-[10.5px] text-app-muted pt-1 flex-wrap gap-2">
                          <span className="flex items-center gap-1 font-bold">
                            <MapPin size={11} className="text-app-dark" />
                            {o.jurisdiction || "Gelan Sub-city"} {o.block_code ? `· Block ${o.block_code}` : ''} {o.house_number ? `· House #${o.house_number}` : ''}
                            {o.unit && (
                              o.unit.startsWith('Error') ? (
                                <span className="ml-2 px-1.5 py-0.5 bg-red-100 text-red-700 font-bold border border-red-300">
                                  {o.unit}
                                </span>
                              ) : (
                                <span className="ml-2 px-1.5 py-0.5 bg-slate-200 text-app-dark font-mono font-bold">
                                  Unit: {o.unit}
                                </span>
                              )
                            )}
                          </span>
                          <span>
                            {t("Acquisition Method", "የተገኘበት መንገድ", "Mala Argannoo")}: <strong className="text-app-dark capitalize">{o.acquisition_method || "Direct Purchase / Registration"}</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 border border-slate-100 space-y-2">
                  <Building2 size={28} className="text-app-muted mx-auto" />
                  <p className="text-xs font-black uppercase text-app-dark">{t("No Real Estate Ownerships Found", "ምንም የይዞታ ባለቤትነት አልተገኘም", "Qabeenyi Hin Argamne")}</p>
                  <p className="text-[11px] text-app-muted">{t("This citizen does not have any registered title deed ownership records yet.", "ይህ ዜጋ እስካሁን የተመዘገበ የባለቤትነት ደብተር የለውም።", "Namni kun waraqaa abbaa qabeenyummaa hin qabu.")}</p>
                </div>
              )}
            </div>
          </PortfolioSection>

          {/* 4.4 SECTION 2: INSTITUTIONAL & FUNCTIONAL MEMBERSHIPS */}
          <PortfolioSection
            title={t("Institutional, Commercial & Resident Memberships", "ተግባራዊ፣ የንግድ እና የመኖሪያ አባልነቶች", "Miseensummaa Daldalaa fi Jireenyaa")}
            count={memberships.length}
            icon={Briefcase}
            defaultOpen={true}
          >
            <div className="space-y-3">
              <p className="text-[11.5px] text-app-muted">
                {t(
                  "All administrative, tenancy, employment, and functional roles held across residential and non-residential properties.",
                  "በመኖሪያ እና ንግድ ይዞታዎች ላይ የተመዘገቡ አስተዳደራዊ፣ የተከራይነት እና የስራ ሚናዎች።",
                  "Gahee hojii fi miseensummaa adda addaa."
                )}
              </p>

              {memberships.length > 0 ? (
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-300 text-app-dark border-b border-app-muted text-[10.5px] font-black uppercase tracking-wider">
                        <th className="py-2.5 px-3.5">{t("Category & Role", "ምድብ እና ሚና", "Ramaddii fi Gahee")}</th>
                        <th className="py-2.5 px-3.5">{t("Property Code", "የይዞታ መለያ", "Koodii Qabeenyaa")}</th>
                        <th className="py-2.5 px-3.5">{t("Jurisdiction", "አስተዳደር", "Bulchiinsa")}</th>
                        <th className="py-2.5 px-3.5">{t("Digital ID #", "የመታወቂያ ቁጥር", "Lakk Eenyummaa")}</th>
                        <th className="py-2.5 px-3.5">{t("Status", "ሁኔታ", "Haala")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11.5px] text-app-dark">
                      {memberships.map((m, idx) => (
                        <tr key={m.id || idx} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-3.5 font-bold">
                            <div className="flex items-center gap-1.5">
                              {m.category === 'commercial' ? <Briefcase size={12} className="text-app-accent" /> : <Home size={12} className="text-app-dark" />}
                              <span className="capitalize">{m.membership_type?.replace(/_/g, ' ')}</span>
                              {m.is_primary && (
                                <span className="text-amber-800 text-[9px] font-mono font-bold uppercase ml-1">
                                  [PRIMARY]
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 font-mono font-bold text-app-accent">
                            <button
                              onClick={() => navigate(`/la/dashboard/properties/${m.property_id}`)}
                              className="hover:underline cursor-pointer"
                            >
                              {m.property_code || "—"}
                            </button>
                          </td>
                          <td className="py-3 px-3.5 text-[11px] text-app-muted">
                            {m.jurisdiction || "Gelan Sub-city"}
                          </td>
                          <td className="py-3 px-3.5 font-mono text-[10.5px]">
                            {m.digital_id_number || "—"}
                          </td>
                          <td className="py-3 px-3.5">
                            <span className="text-app-success font-mono text-[10px] font-bold uppercase">
                              ● {m.status || "ACTIVE"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center bg-slate-50 text-xs text-app-muted">
                  {t("No functional memberships recorded.", "ምንም ተጨማሪ አባልነት አልተመዘገበም።", "Miseensummaan biraa hin jiru.")}
                </div>
              )}
            </div>
          </PortfolioSection>

          {/* 4.5 SECTION 3: WORKFLOW HISTORY & VERIFICATION AUDIT TRAIL */}
          <PortfolioSection
            title={t("Verification Audit Trail & Workflow Log", "የማረጋገጫ እና የስራ ፍሰት ታሪክ", "Seenaa Mirkaneessaa fi Hojii")}
            count={workflow_history.length}
            icon={Activity}
            defaultOpen={false}
          >
            {workflow_history.length > 0 ? (
              <div className="space-y-2">
                {workflow_history.map((h, idx) => (
                  <div key={h.id || idx} className="p-3 bg-slate-50 border border-slate-200 text-[11px] flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="font-bold text-app-dark uppercase tracking-wider">
                        {h.action ? h.action.replace(/_/g, ' ') : "Crosscheck Verification"}
                      </p>
                      <p className="text-[10px] text-app-muted">
                        {h.remarks || t("Approved and verified via central Land Administration portal.", "በመሬት አስተዳደር ፖርታል በኩል የተረጋገጠ።", "Mirkanaa'eera.")}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-[10px] text-app-dark">{h.created_at ? new Date(h.created_at).toLocaleDateString("en-GB") : "2026-08-31"}</p>
                      <span className="text-app-success font-mono text-[9px] font-bold uppercase">
                        ● {h.to_status?.toUpperCase() || "APPROVED"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-slate-50 text-xs text-app-muted text-center">
                {t("No verification workflow events logged yet.", "ምንም የማረጋገጫ ታሪክ አልተመዘገበም።", "Galmeen seenaa hin jiru.")}
              </div>
            )}
          </PortfolioSection>
        </div>
      </div>
    </div>
  );
}
