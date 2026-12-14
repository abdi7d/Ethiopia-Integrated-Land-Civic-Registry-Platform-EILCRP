import * as React from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  QrCode, ExternalLink, Printer, ShieldCheck, User, ArrowLeft,
  Briefcase, Calendar, Fingerprint, Loader2, Phone, MapPin, Heart
} from "lucide-react";
import api from "../../../../api";
import { motion } from "framer-motion";

// ─── Deterministic Vector Barcode Component ──────────────────────────────────
function IdBarcode({ code }: { code: string }) {
  const cleanCode = code || "ET-RS-2026-000001";
  const barPattern: number[] = [];
  barPattern.push(2, 1, 1, 2);
  for (let i = 0; i < cleanCode.length; i++) {
    const c = cleanCode.charCodeAt(i);
    barPattern.push((c % 3) + 1);
    barPattern.push(((c >> 1) % 2) + 1);
    barPattern.push(((c >> 2) % 3) + 1);
    barPattern.push((c % 2) + 1);
  }
  barPattern.push(2, 1, 1, 2);

  let cursor = 2;
  const rects: { x: number; width: number }[] = [];
  for (let i = 0; i < barPattern.length; i++) {
    const width = barPattern[i];
    if (i % 2 === 0) {
      rects.push({ x: cursor, width });
    }
    cursor += width + 1;
  }

  return (
    <div className="flex flex-col items-center w-full">
      <svg
        className="w-full h-7"
        viewBox={`0 0 ${cursor + 4} 26`}
        preserveAspectRatio="none"
      >
        <rect x="0" y="0" width={cursor + 4} height="26" fill="#ffffff" />
        {rects.map((r, idx) => (
          <rect key={idx} x={r.x} y="0" width={r.width} height="26" fill="#003049" />
        ))}
      </svg>
      <span className="font-mono font-bold text-[8px] tracking-[0.5px] text-app-dark mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
        {cleanCode}
      </span>
    </div>
  );
}

// ─── Modern Banknote Micro-Lattice Security Pattern ──────────────────────────
function CardSecurityMesh() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
      {/* Delicate Banknote Security Texture */}
      <svg className="w-full h-full opacity-[0.05]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="banknote-lattice" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 0 12 L 12 0 L 24 12 L 12 24 Z" fill="none" stroke="#003049" strokeWidth="0.6" />
            <circle cx="12" cy="12" r="1.5" fill="#003049" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#banknote-lattice)" />
      </svg>

      {/* Perimeter Security Hairline Frame */}
      <div className="absolute inset-2 border border-app-dark/15 pointer-events-none" />

      {/* Security Corner Accents */}
      <div className="absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 border-app-dark/40" />
      <div className="absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 border-app-dark/40" />
      <div className="absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2 border-app-dark/40" />
      <div className="absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2 border-app-dark/40" />
    </div>
  );
}

// ─── Authentic Colored Human Portrait Avatar Placeholder ──────────────────────
function ColoredAvatarPlaceholder({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        {/* Soft Studio Passport Background Gradient */}
        <linearGradient id="passport-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        {/* Natural Warm Ethiopian Skin Tone Gradient */}
        <linearGradient id="skin-tone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b47243" />
          <stop offset="100%" stopColor="#9a5a2c" />
        </linearGradient>
      </defs>

      {/* Studio Background */}
      <rect width="120" height="150" fill="url(#passport-bg)" />

      {/* Shoulders & Suit Jacket (Navy Blue) */}
      <path d="M 10 150 C 10 118 32 108 60 108 C 88 108 110 118 110 150 Z" fill="#003049" />

      {/* White Shirt Collar & Red Tie */}
      <path d="M 46 112 L 60 134 L 74 112 L 68 108 L 52 108 Z" fill="#ffffff" />
      <polygon points="60,118 53,142 67,142" fill="#C1121F" />

      {/* Neck */}
      <rect x="51" y="90" width="18" height="22" fill="#8e5124" />

      {/* Head & Facial Structure */}
      <ellipse cx="60" cy="64" rx="23" ry="30" fill="url(#skin-tone)" />

      {/* Ears */}
      <ellipse cx="36" cy="65" rx="4" ry="7" fill="#9a5a2c" />
      <ellipse cx="84" cy="65" rx="4" ry="7" fill="#9a5a2c" />

      {/* Styled Hair */}
      <path
        d="M 37 54 C 36 34 46 22 60 22 C 74 22 84 34 83 54 C 80 40 74 34 60 34 C 46 34 40 40 37 54 Z"
        fill="#1e1b18"
      />
      <path d="M 37 42 C 34 50 35 62 37 68 C 39 58 38 48 40 44 Z" fill="#1e1b18" />
      <path d="M 83 42 C 86 50 85 62 83 68 C 81 58 82 48 80 44 Z" fill="#1e1b18" />

      {/* Facial Features (Eyes, Eyebrows, Nose, Lips) */}
      <path d="M 47 55 Q 52 53 56 55" stroke="#1e1b18" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M 64 55 Q 68 53 73 55" stroke="#1e1b18" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <ellipse cx="51.5" cy="60" rx="2" ry="1.5" fill="#1e1b18" />
      <ellipse cx="68.5" cy="60" rx="2" ry="1.5" fill="#1e1b18" />
      <path d="M 60 62 L 58 72 L 62 72" stroke="#783e18" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 54 80 Q 60 84 66 80" stroke="#783e18" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// ─── Borderless Sovereign Flag SVGs ───────────────────────────────────────────
function OromiaFlag({ className = "w-13 h-8.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 40" className={`${className} shrink-0`}>
      {/* Top Stripe: Red */}
      <rect width="60" height="13.33" fill="#dc2626" />
      {/* Middle Stripe: White */}
      <rect y="13.33" width="60" height="13.33" fill="#ffffff" />
      {/* Bottom Stripe: Black */}
      <rect y="26.66" width="60" height="13.34" fill="#000000" />
      {/* Center Oda Tree Emblem */}
      <g transform="translate(30, 20) scale(0.68)">
        <path d="M-2,7 L-1,0 L-5,-2 L-2,-2 L0,0 L2,-2 L5,-2 L1,0 L2,7 Z" fill="#3f1d0b" />
        <circle cx="0" cy="-4" r="5.2" fill="#15803d" />
        <circle cx="-4.2" cy="-3" r="3.7" fill="#16a34a" />
        <circle cx="4.2" cy="-3" r="3.7" fill="#16a34a" />
        <circle cx="-2.2" cy="-6.8" r="3.7" fill="#22c55e" />
        <circle cx="2.2" cy="-6.8" r="3.7" fill="#22c55e" />
        <circle cx="0" cy="-7.8" r="3.2" fill="#15803d" />
      </g>
    </svg>
  );
}

function EthiopiaFlag({ className = "w-13 h-8.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 40" className={`${className} shrink-0`}>
      <rect width="60" height="13.33" fill="#16a34a" />
      <rect y="13.33" width="60" height="13.33" fill="#facc15" />
      <rect y="26.66" width="60" height="13.34" fill="#dc2626" />
      <circle cx="30" cy="20" r="5.8" fill="#1d4ed8" />
      <polygon points="30,15.2 31.5,19 35.2,19 32.2,21.3 33.3,24.8 30,22.6 26.7,24.8 27.8,21.3 24.8,19 28.5,19" fill="#facc15" />
    </svg>
  );
}

// ─── Type-aware ID title map ──────────────────────────────────────────────────
const ID_TITLE_MAP: Record<string, string> = {
  owner_residential: 'Residential Digital ID', owner_occupant_residential: 'Residential Digital ID',
  tenant_residential: 'Residential Digital ID', family_member_residential: 'Residential Digital ID',
  tenant_primary_residential: 'Residential Digital ID', spouse_residential: 'Residential Digital ID',
  child_residential: 'Residential Digital ID', relative_residential: 'Residential Digital ID',
  domestic_worker_residential: 'Residential Digital ID', caretaker_residential: 'Residential Digital ID',
  principal_educational: 'Principal Digital ID', director_educational: 'Director Digital ID',
  administrator_educational: 'Administrator Digital ID', student_educational: 'Student Digital ID',
  teacher_educational: 'Teacher Digital ID', staff_educational: 'Staff Digital ID',
  manager_commercial: 'Manager Digital ID', employee_commercial: 'Employee Digital ID',
  contractor_commercial: 'Contractor Digital ID', operator_commercial: 'Operator Digital ID',
  office_head_government: 'Office Head Digital ID', director_government: 'Director Digital ID',
  employee_government: 'Employee Digital ID',
  head_doctor_healthcare: 'Chief Medical Officer ID', doctor_healthcare: 'Doctor Digital ID',
  nurse_healthcare: 'Nurse Digital ID', staff_healthcare: 'Medical Staff Digital ID',
  manager_industrial: 'Manager Digital ID', worker_industrial: 'Worker Digital ID',
  employee_industrial: 'Employee Digital ID',
  manager_agricultural: 'Farm Manager Digital ID', worker_agricultural: 'Agricultural Worker ID',
  operator_infrastructure: 'Operator Digital ID', technician_infrastructure: 'Technician Digital ID',
  administrator_religious: 'Administrator Digital ID', staff_religious: 'Staff Digital ID',
  owner_institutional: 'Institutional Digital ID',
};

const getIdTitle = (digitalIdType?: string): string => {
  if (!digitalIdType) return 'Resident Digital ID';
  if (ID_TITLE_MAP[digitalIdType]) return ID_TITLE_MAP[digitalIdType];
  for (const [key, title] of Object.entries(ID_TITLE_MAP)) {
    if (digitalIdType.startsWith(key)) return title;
  }
  const word = digitalIdType.split('_')[0];
  return `${word.charAt(0).toUpperCase() + word.slice(1)} Digital ID`;
};

export default function DigitalIdDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [identity, setIdentity] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .get(`/admin/digital-identities/${id}`)
      .then((res) => {
        setIdentity(res.data?.data ?? res.data);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to load Digital ID");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:8000';
  const person = identity?.person ?? {};
  const scanUrl = `${window.location.origin}/la/verify/${identity?.qr_token}`;
  const fallbackQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(scanUrl)}&color=062645&bgcolor=ffffff`;
  const rawPhotoUrl = person?.photo_url ?? null;
  const photoUrl = rawPhotoUrl
    ? (rawPhotoUrl.startsWith('http') ? rawPhotoUrl : `${ASSET_BASE}${rawPhotoUrl}`)
    : '/default_resident_avatar.jpg';
  const effectiveQrUrl = identity?.qr_image_url || fallbackQrUrl;

  // ── Exact Live DOM Print Function (100% Identical to Screen) ──────────────
  const handlePrintDedicated = () => {
    const printContent = document.getElementById('printable-digital-id-cards');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const headStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');

    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Digital ID Card — ${person.first_name || ''} ${person.last_name || ''}</title>
        ${headStyles}
        <style>
          @page { size: A4 portrait; margin: 10mm; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body {
            background: #ffffff !important;
            padding: 15px !important;
            margin: 0 !important;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .print-wrapper {
            width: 100%;
            max-width: 680px;
            margin: 0 auto;
          }
          .cut-guide {
            border-top: 1px dashed #cbd5e1;
            margin-top: 20px;
            text-align: center;
            font-size: 8.5pt;
            font-weight: 700;
            color: #94a3b8;
            padding-top: 8px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
        </style>
      </head>
      <body>
        <div class="print-wrapper">
          ${printContent.innerHTML}
          <div class="cut-guide">✂ Official Identity Card Document — Standard PVC / Lamination Format</div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={36} className="animate-spin text-app-dark" />
      </div>
    );
  }

  if (error || !identity) {
    return (
      <div className="py-24 text-center">
        <QrCode size={48} className="mx-auto text-app-muted/40 mb-4" />
        <p className="text-[14px] font-black text-app-muted uppercase tracking-widest">
          {error ?? "Digital ID not found"}
        </p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-[12px] text-app-success hover:underline cursor-pointer font-bold"
        >
          ← Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] bg-app-success hover:bg-app-success-hover text-white font-bold transition-colors cursor-pointer rounded-none"
        >
          <ArrowLeft size={14} /> Back to list
        </button>
        <div className="flex items-center gap-2">
          <a
            href={scanUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-bold border border-app-muted/40 text-app-dark hover:border-app-dark hover:text-app-dark rounded-none transition-all cursor-pointer bg-white"
          >
            <ExternalLink size={13} /> Verify Online
          </a>
          <button
            onClick={handlePrintDedicated}
            className="flex items-center gap-2 px-5 py-2 text-[12px] font-black uppercase tracking-wider bg-app-accent hover:bg-app-accent-dark text-white rounded-none transition-all shadow-md cursor-pointer"
          >
            <Printer size={15} /> Print ID Card (Front &amp; Back)
          </button>
        </div>
      </div>

      <div id="printable-digital-id-cards" className="w-full space-y-6">

        {/* ════════════════════════════════════════════════════════════════ */}
        {/*  1. FRONT FACE OF CARD                                           */}
        {/* ════════════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden shadow-xl border-2 border-app-dark bg-white rounded-none relative"
        >
          {/* Sovereign Security Mesh Background */}
          <CardSecurityMesh />

          {/* Ethiopian Flag Strip */}
          <div className="flex h-2 w-full relative z-10">
            <div className="flex-1 bg-green-600" />
            <div className="flex-1 bg-amber-400" />
            <div className="flex-1 bg-red-600" />
          </div>

          {/* Executive Header with Sovereign Security Pattern Overlay */}
          <div className="bg-app-dark border-b border-amber-400/40 px-5 py-3.5 flex items-center justify-between relative z-10 overflow-hidden">
            {/* Header Security Micro-Pattern Texture */}
            <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:8px_8px] pointer-events-none" />

            {/* Left side: Gelan Crest + Title */}
            <div className="flex items-center gap-3.5 relative z-10">
              <img
                src="/gelan_logo.png"
                alt="Gelan Crest"
                className="w-9 h-9 brightness-0 invert opacity-90 object-contain"
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
              <div>
                <p className="text-[9px] font-black text-amber-300/80 uppercase tracking-[0.25em]">
                  Gelan Subcity Administration — Oromia Region
                </p>
                <p className="text-[13.5px] font-black text-white uppercase tracking-widest mt-0.5">
                  {getIdTitle(identity.digital_id_type)}
                </p>
              </div>
            </div>

            {/* Right side: Borderless Oromia Flag & Ethiopian Flag Side by Side */}
            <div className="flex items-center gap-3 relative z-10">
              <OromiaFlag className="w-13 h-8.5" />
              <EthiopiaFlag className="w-13 h-8.5" />
            </div>
          </div>

          {/* Front Body */}
          <div className="p-5 flex gap-6 items-start relative z-10">
            {/* Photo + Barcode Column */}
            <div className="shrink-0 flex flex-col items-center gap-3 w-36">
              <div className="relative w-32 h-40 bg-white border-2 border-app-muted/40 overflow-hidden flex items-center justify-center shadow-xs">
                <img
                  src={photoUrl || '/default_resident_avatar.jpg'}
                  alt="Resident Photo"
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/default_resident_avatar.jpg';
                  }}
                />
              </div>

              {/* Front Barcode */}
              <div className="w-full p-1.5 bg-white border border-app-muted/40 shadow-xs">
                <IdBarcode code={identity.resident_id_number} />
              </div>
            </div>

            {/* Information Grid */}
            <div className="flex-1 min-w-0 space-y-3.5">
              {/* Full Name Row */}
              <div className="border-b border-app-muted/30 pb-2">
                <p className="text-[8px] font-black text-app-muted uppercase tracking-widest mb-0.5">Full Name</p>
                <p className="text-[18px] font-black text-app-dark uppercase leading-tight tracking-tight">
                  {person.first_name} {person.middle_name} {person.last_name}
                </p>
              </div>

              {/* Resident ID Box with Hologram Security Tag */}
              <div className="flex items-center justify-between">
                <div className="bg-app-dark px-4 py-2 inline-block shadow-xs">
                  <p className="text-[8px] font-black text-white/70 uppercase tracking-widest flex items-center gap-1">
                    <Fingerprint size={10} /> Resident ID No.
                  </p>
                  <p className="text-[15px] font-black text-white font-mono tracking-widest mt-0.5">
                    {identity.resident_id_number}
                  </p>
                </div>
                
                {/* Security Microtext Stamp */}
                <div className="text-right">
                  <span className="text-[7.5px] font-black tracking-[1px] text-app-dark/40 uppercase block">
                    ETH • DIGITAL IDENTITY
                  </span>
                  <span className="text-[7px] font-mono text-app-muted">
                    SEC-CLASS: A1-SOV
                  </span>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 pt-1">
                <div>
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest flex items-center gap-1">
                    <Calendar size={9} /> Date of Birth
                  </p>
                  <p className="text-[12px] font-bold text-app-dark">
                    {person.date_of_birth ? new Date(person.date_of_birth).toLocaleDateString("en-GB") : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest flex items-center gap-1">
                    <MapPin size={9} /> Place of Birth
                  </p>
                  <p className="text-[12px] font-bold text-app-dark">{person.birth_place || "Gelan, Oromia"}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest">Gender</p>
                  <p className="text-[12px] font-bold text-app-dark capitalize">{person.gender || "—"}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest">Nationality</p>
                  <p className="text-[12px] font-bold text-app-dark">{person.nationality || "Ethiopian"}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest">Fayda FIN</p>
                  <p className="text-[12px] font-bold text-app-dark font-mono">{person.fayda_fin || "—"}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest flex items-center gap-1">
                    <Briefcase size={9} /> Occupation
                  </p>
                  <p className="text-[12px] font-bold text-app-dark">{person.occupation || "—"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Front Footer: Dates on Left, Official Verified Badge on Right Bottom */}
          <div className="bg-slate-50/90 border-t border-app-dark/20 px-5 py-2.5 flex items-center justify-between relative z-10 overflow-hidden">
            {/* Subtle Footer Security Texture */}
            <div className="absolute inset-0 bg-[radial-gradient(#003049_0.8px,transparent_0.8px)] opacity-[0.04] [background-size:8px_8px] pointer-events-none" />

            <div className="flex items-center gap-6 relative z-10">
              <div>
                <p className="text-[8px] font-black text-app-muted uppercase tracking-widest">Issued Date</p>
                <p className="text-[11px] font-bold text-app-dark">
                  {identity.issued_at ? new Date(identity.issued_at).toLocaleDateString("en-GB") : "—"}
                </p>
              </div>
              <div>
                <p className="text-[8px] font-black text-app-muted uppercase tracking-widest">Expiration Date</p>
                <p className="text-[11px] font-bold text-app-accent">
                  {identity.expires_at ? new Date(identity.expires_at).toLocaleDateString("en-GB") : "—"}
                </p>
              </div>
            </div>
            
            {/* Official Verified Badge on Right Bottom */}
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-app-success border border-emerald-300 shadow-xs relative z-10">
              <ShieldCheck size={13} className="text-app-success" />
              <span className="text-[9.5px] font-black uppercase tracking-wider">
                Official Verified
              </span>
            </div>
          </div>
        </motion.div>


        {/* ════════════════════════════════════════════════════════════════ */}
        {/*  2. BACK FACE OF CARD (Clean Seamless QR Code, No Gray Box)     */}
        {/* ════════════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="overflow-hidden shadow-xl border-2 border-app-dark bg-white rounded-none relative"
        >
          {/* Sovereign Security Mesh Background */}
          <CardSecurityMesh />

          {/* Ethiopian Flag Strip */}
          <div className="flex h-2 w-full relative z-10">
            <div className="flex-1 bg-green-600" />
            <div className="flex-1 bg-amber-400" />
            <div className="flex-1 bg-red-600" />
          </div>

          {/* Executive Header with Security Texture Overlay */}
          <div className="bg-app-dark border-b border-amber-400/40 px-5 py-3.5 flex items-center justify-between relative z-10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:8px_8px] pointer-events-none" />

            <div className="relative z-10">
              <p className="text-[9px] font-black text-amber-300/80 uppercase tracking-[0.2em]">
                Official Credential Specifications &amp; Biometric Security
              </p>
              <p className="text-[12px] font-black text-white uppercase tracking-widest mt-0.5">
                Gelan Subcity Land Administration Bureau
              </p>
            </div>
            <span className="text-[10px] font-mono font-black text-app-light relative z-10">
              {identity.resident_id_number}
            </span>
          </div>

          {/* Back Body: Details on Left, Clean Large QR on Right (No Gray Box Wrapper) */}
          <div className="p-5 flex gap-6 items-center relative z-10">

            {/* Left Details Column */}
            <div className="flex-1 min-w-0 space-y-4">
              {/* Personal Details */}
              <div className="border-b border-app-muted/30 pb-3.5">
                <p className="text-[8.5px] font-black text-app-muted uppercase tracking-widest mb-2.5">
                  Personal Record
                </p>
                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">Mother's Name</p>
                    <p className="text-[12px] font-bold text-app-dark">{person.mother_name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-app-muted uppercase tracking-wider flex items-center gap-1">
                      <Heart size={9} /> Marital Status
                    </p>
                    <p className="text-[12px] font-bold text-app-dark capitalize">{person.marital_status || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-app-muted uppercase tracking-wider flex items-center gap-1">
                      <Phone size={9} /> Phone Number
                    </p>
                    <p className="text-[12px] font-bold font-mono text-app-dark">{person.phone || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-app-muted uppercase tracking-wider">Nationality</p>
                    <p className="text-[12px] font-bold text-app-dark">{person.nationality || "Ethiopian"}</p>
                  </div>
                </div>
              </div>

              {/* Portal Credentials */}
              {(identity.portal_username || identity.portal_password) && (
                <div className="bg-app-light/40 border border-app-muted/30 p-3">
                  <p className="text-[8px] font-black text-app-muted uppercase tracking-widest mb-1.5">
                    Property Portal Access
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[7.5px] font-black text-app-muted uppercase tracking-wider">Username</p>
                      <p className="text-[11.5px] font-bold font-mono text-app-dark">{identity.portal_username || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[7.5px] font-black text-app-muted uppercase tracking-wider">Initial PIN</p>
                      <p className="text-[11.5px] font-bold font-mono text-app-dark">{identity.portal_password || '—'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Legal Disclaimer */}
              <div className="text-[9px] text-app-muted leading-relaxed">
                This credential is valid for 5 years from issuance and serves as official proof of identity and residency. Issued under the sovereign authority of Gelan Subcity Land Administration Bureau, Oromia Region, Ethiopia. Non-transferable.
              </div>
            </div>

            {/* Right Side: Clean Large QR Code Directly On Card Surface (No Gray Box Wrapper) */}
            <div className="shrink-0 flex flex-col items-center gap-2 w-48">
              <p className="text-[8.5px] font-black text-app-dark uppercase tracking-wider text-center">
                Digital Authentication
              </p>
              
              {/* Extra Large Clean QR Code directly on white card */}
              <div className="w-44 h-44 flex items-center justify-center p-0">
                <img
                  src={effectiveQrUrl}
                  alt="Digital ID QR Code"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    if (e.currentTarget.src !== fallbackQrUrl) {
                      e.currentTarget.src = fallbackQrUrl;
                    }
                  }}
                />
              </div>

              <span className="text-[7.5px] font-bold text-app-muted uppercase tracking-widest text-center">
                Scan to Verify Credential
              </span>
            </div>

          </div>

          {/* Back Footer with Security Texture */}
          <div className="bg-slate-50/90 border-t border-app-dark/20 px-5 py-2.5 flex items-center justify-between text-[9px] font-bold text-app-muted uppercase tracking-wider relative z-10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(#003049_0.8px,transparent_0.8px)] opacity-[0.04] [background-size:8px_8px] pointer-events-none" />
            <span className="relative z-10">Land Administration Bureau — Gelan Subcity</span>
            <span className="text-app-success flex items-center gap-1 relative z-10">
              <ShieldCheck size={13} className="text-app-success" /> Authenticated Sovereign Credential
            </span>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
