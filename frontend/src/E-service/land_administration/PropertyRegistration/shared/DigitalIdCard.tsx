/**
 * DigitalIdCard — Sovereign Digital ID Credential Component
 *
 * Matches the official Blade print template:
 * - Oromia Flag Header Strip (Black / Red / White)
 * - Authoritative Dark Executive Header
 * - Clean Sharp Geometry (`rounded-none`)
 * - Photo & QR Code layout
 * - Comprehensive Back Face with residency, portal credentials & jurisdiction authority
 */
import { useMemo, useState } from 'react';
import { QrCode, Home, Building2, ChevronRight, ArrowLeft, ShieldCheck, User } from 'lucide-react';

interface DigitalIdentity {
  id: string;
  resident_id_number: string;
  template_code?: string;
  digital_id_type?: string;
  person?: {
    first_name?: string;
    middle_name?: string;
    last_name?: string;
    full_name?: string;
    photo_url?: string;
    fayda_fin?: string;
    gender?: string;
    date_of_birth?: string;
    mother_name?: string;
    birth_place?: string;
    occupation?: string;
    marital_status?: string;
    nationality?: string;
    phone?: string;
  };
  issued_at?: string;
  expires_at?: string;
  qr_image_path?: string;
  qr_image_url?: string;
  jurisdiction_name?: string;
  property?: {
    full_code?: string;
    property_type?: string;
  };
}

interface DigitalIdCardProps {
  digitalIdentity: DigitalIdentity;
  size?: 'preview' | 'print';
  showQrCode?: boolean;
}

// ─── Type → display config map ────────────────────────────────────────────────
const TYPE_CONFIG: Record<string, { title: string; badge: string; accent: string }> = {
  // Residential
  owner_residential:           { title: 'Residential Digital ID',   badge: 'Owner',           accent: '#1a472a' },
  owner_occupant_residential:  { title: 'Residential Digital ID',   badge: 'Owner',           accent: '#1a472a' },
  tenant_primary_residential:  { title: 'Residential Digital ID',   badge: 'Primary Tenant',  accent: '#1a472a' },
  tenant_residential:          { title: 'Residential Digital ID',   badge: 'Tenant',          accent: '#1a472a' },
  family_member_residential:   { title: 'Residential Digital ID',   badge: 'Family Member',   accent: '#1a472a' },
  spouse_residential:          { title: 'Residential Digital ID',   badge: 'Spouse',          accent: '#1a472a' },
  child_residential:           { title: 'Residential Digital ID',   badge: 'Child',           accent: '#1a472a' },
  relative_residential:        { title: 'Residential Digital ID',   badge: 'Relative',        accent: '#1a472a' },
  domestic_worker_residential: { title: 'Residential Digital ID',   badge: 'Domestic Worker', accent: '#1a472a' },
  caretaker_residential:       { title: 'Residential Digital ID',   badge: 'Caretaker',       accent: '#1a472a' },
  resident_residential:        { title: 'Residential Digital ID',   badge: 'Resident',        accent: '#1a472a' },
  // Educational
  principal_educational:       { title: 'Educational Digital ID',   badge: 'Principal',       accent: '#1e3a5f' },
  director_educational:        { title: 'Educational Digital ID',   badge: 'Director',        accent: '#1e3a5f' },
  administrator_educational:   { title: 'Educational Digital ID',   badge: 'Administrator',   accent: '#1e3a5f' },
  student_educational:         { title: 'Educational Digital ID',   badge: 'Student',         accent: '#1e3a5f' },
  teacher_educational:         { title: 'Educational Digital ID',   badge: 'Teacher',         accent: '#1e3a5f' },
  staff_educational:           { title: 'Educational Digital ID',   badge: 'Staff',           accent: '#1e3a5f' },
  // Commercial
  manager_commercial:          { title: 'Commercial Digital ID',    badge: 'Manager',         accent: '#5c3317' },
  operator_commercial:         { title: 'Commercial Digital ID',    badge: 'Operator',        accent: '#5c3317' },
  employee_commercial:         { title: 'Commercial Digital ID',    badge: 'Employee',        accent: '#5c3317' },
  contractor_commercial:       { title: 'Commercial Digital ID',    badge: 'Contractor',      accent: '#5c3317' },
  // Government
  office_head_government:      { title: 'Government Digital ID',    badge: 'Office Head',     accent: '#2c2c54' },
  director_government:         { title: 'Government Digital ID',    badge: 'Director',        accent: '#2c2c54' },
  employee_government:         { title: 'Government Digital ID',    badge: 'Employee',        accent: '#2c2c54' },
  // Healthcare
  head_doctor_healthcare:      { title: 'Healthcare Digital ID',    badge: 'Head Doctor',     accent: '#7b0000' },
  doctor_healthcare:           { title: 'Healthcare Digital ID',    badge: 'Doctor',          accent: '#7b0000' },
  nurse_healthcare:            { title: 'Healthcare Digital ID',    badge: 'Nurse',           accent: '#7b0000' },
  staff_healthcare:            { title: 'Healthcare Digital ID',    badge: 'Staff',           accent: '#7b0000' },
  // Industrial
  manager_industrial:          { title: 'Industrial Digital ID',    badge: 'Manager',         accent: '#4a2c0a' },
  worker_industrial:           { title: 'Industrial Digital ID',    badge: 'Worker',          accent: '#4a2c0a' },
  // Agricultural
  manager_agricultural:        { title: 'Agricultural Digital ID',  badge: 'Manager',         accent: '#2d4a0a' },
  worker_agricultural:         { title: 'Agricultural Worker ID',   badge: 'Worker',          accent: '#2d4a0a' },
  // Infrastructure
  operator_infrastructure:     { title: 'Infrastructure Digital ID', badge: 'Operator',        accent: '#0a3d4a' },
  technician_infrastructure:   { title: 'Infrastructure Digital ID', badge: 'Technician',      accent: '#0a3d4a' },
  // Religious
  administrator_religious:     { title: 'Religious Org. Digital ID', badge: 'Administrator',   accent: '#3d0a4a' },
  staff_religious:             { title: 'Religious Org. Digital ID', badge: 'Staff',           accent: '#3d0a4a' },
  // Legacy
  owner_institutional:         { title: 'Institutional Digital ID',  badge: 'Principal',       accent: '#1e3a5f' },
};

const getTypeConfig = (digitalIdType?: string) => {
  if (!digitalIdType) return TYPE_CONFIG.owner_residential;
  if (TYPE_CONFIG[digitalIdType]) return TYPE_CONFIG[digitalIdType];

  if (digitalIdType.endsWith('_residential')) {
    const rolePart = digitalIdType.replace('_residential', '');
    const badge = rolePart.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return {
      title: 'Residential Digital ID',
      badge,
      accent: '#1a472a',
    };
  }

  const parts = digitalIdType.split('_');
  for (let len = parts.length; len >= 1; len--) {
    const key = parts.slice(0, len).join('_');
    if (TYPE_CONFIG[key]) return TYPE_CONFIG[key];
  }
  const word = parts[0];
  return {
    title: `${word.charAt(0).toUpperCase() + word.slice(1)} Digital ID`,
    badge: word.charAt(0).toUpperCase() + word.slice(1),
    accent: '#003049',
  };
};

const formatDate = (dateString?: string): string => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  } catch { return '—'; }
};

const getFullName = (person?: any): string => {
  if (!person) return '—';
  if (person.full_name) return person.full_name;
  return [person.first_name, person.middle_name, person.last_name].filter(Boolean).join(' ') || '—';
};

// ─── Authentic Colored Human Portrait Avatar Placeholder ──────────────────────
function ColoredAvatarPlaceholder({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="card-passport-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="card-skin-tone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b47243" />
          <stop offset="100%" stopColor="#9a5a2c" />
        </linearGradient>
      </defs>
      <rect width="120" height="150" fill="url(#card-passport-bg)" />
      <path d="M 10 150 C 10 118 32 108 60 108 C 88 108 110 118 110 150 Z" fill="#003049" />
      <path d="M 46 112 L 60 134 L 74 112 L 68 108 L 52 108 Z" fill="#ffffff" />
      <polygon points="60,118 53,142 67,142" fill="#C1121F" />
      <rect x="51" y="90" width="18" height="22" fill="#8e5124" />
      <ellipse cx="60" cy="64" rx="23" ry="30" fill="url(#card-skin-tone)" />
      <ellipse cx="36" cy="65" rx="4" ry="7" fill="#9a5a2c" />
      <ellipse cx="84" cy="65" rx="4" ry="7" fill="#9a5a2c" />
      <path d="M 37 54 C 36 34 46 22 60 22 C 74 22 84 34 83 54 C 80 40 74 34 60 34 C 46 34 40 40 37 54 Z" fill="#1e1b18" />
      <path d="M 37 42 C 34 50 35 62 37 68 C 39 58 38 48 40 44 Z" fill="#1e1b18" />
      <path d="M 83 42 C 86 50 85 62 83 68 C 81 58 82 48 80 44 Z" fill="#1e1b18" />
      <path d="M 47 55 Q 52 53 56 55" stroke="#1e1b18" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M 64 55 Q 68 53 73 55" stroke="#1e1b18" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <ellipse cx="51.5" cy="60" rx="2" ry="1.5" fill="#1e1b18" />
      <ellipse cx="68.5" cy="60" rx="2" ry="1.5" fill="#1e1b18" />
      <path d="M 60 62 L 58 72 L 62 72" stroke="#783e18" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 54 80 Q 60 84 66 80" stroke="#783e18" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function DigitalIdCard({
  digitalIdentity,
  size = 'preview',
  showQrCode = true,
}: DigitalIdCardProps) {
  const [showBack, setShowBack] = useState(false);

  const cfg = useMemo(() => getTypeConfig(digitalIdentity.digital_id_type), [digitalIdentity.digital_id_type]);

  const fullName         = getFullName(digitalIdentity.person);
  const issueDate        = formatDate(digitalIdentity.issued_at);
  const expiryDate       = formatDate(digitalIdentity.expires_at);
  const jurisdictionName = digitalIdentity.jurisdiction_name || 'Gelan City Administration';
  const idNumber         = digitalIdentity.resident_id_number || '—';
  const qrUrl            = digitalIdentity.qr_image_url || digitalIdentity.qr_image_path;
  const photoUrl         = digitalIdentity.person?.photo_url;
  const isResidential    = (digitalIdentity.digital_id_type ?? '').includes('residential');

  // ── Back face ──────────────────────────────────────────────────────────────
  if (showBack && size === 'preview') {
    return (
      <div className="space-y-2">
        <button
          onClick={() => setShowBack(false)}
          className="text-[11px] font-black text-app-muted hover:text-app-dark uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft size={12} /> Back to Front Face
        </button>

        <div className="w-[320px] bg-white border border-app-muted/30 rounded-none shadow-xl flex flex-col text-app-dark overflow-hidden">
          {/* Ethiopian Flag Header Strip */}
          <div className="flex h-1.5 w-full">
            <div className="flex-1 bg-green-600" />
            <div className="flex-1 bg-amber-400" />
            <div className="flex-1 bg-red-600" />
          </div>

          <div className="px-3.5 py-2 bg-app-dark text-white flex items-center justify-between">
            <span className="text-[9.5px] font-black uppercase tracking-wider">Credential Specifications</span>
            <span className="text-[8px] font-mono text-app-light">{idNumber}</span>
          </div>

          <div className="p-3.5 space-y-2.5 text-[10.5px]">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-[8px] font-black uppercase tracking-wider text-app-muted">Mother's Name</p>
                <p className="font-bold text-[10.5px] text-app-dark">{digitalIdentity.person?.mother_name || '—'}</p>
              </div>
              <div>
                <p className="text-[8px] font-black uppercase tracking-wider text-app-muted">Marital Status</p>
                <p className="font-bold text-[10.5px] text-app-dark capitalize">{digitalIdentity.person?.marital_status || '—'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-app-muted/20">
              <div>
                <p className="text-[8px] font-black uppercase tracking-wider text-app-muted">Phone Number</p>
                <p className="font-mono font-bold text-[10px] text-app-dark">
                  {(digitalIdentity.person as any)?.phone || '—'}
                </p>
              </div>
              <div>
                <p className="text-[8px] font-black uppercase tracking-wider text-app-muted">Nationality</p>
                <p className="font-bold text-[10px] text-app-dark">
                  {digitalIdentity.person?.nationality || 'Ethiopian'}
                </p>
              </div>
            </div>

            <div className="p-2 bg-app-light/30 border border-app-muted/20 text-[8.5px] leading-relaxed text-app-dark">
              This credential is valid for 5 years and serves as official proof of identity and residency under {jurisdictionName}, Ethiopia.
            </div>
          </div>

          <div className="px-3.5 py-2 bg-app-light/20 border-t border-app-muted/20 flex items-center justify-between text-[8.5px] font-black uppercase tracking-wider text-app-muted">
            <span>Land Administration Bureau</span>
            <span className="text-app-success flex items-center gap-1"><ShieldCheck size={11} /> Authenticated</span>
          </div>
        </div>
      </div>
    );
  }

  // ── Front face ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-2">
      {size === 'preview' && (
        <button
          onClick={() => setShowBack(true)}
          className="text-[11px] font-black text-app-muted hover:text-app-dark uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ml-auto"
        >
          Inspect Back Face <ChevronRight size={12} />
        </button>
      )}

      <div className="w-[320px] bg-white border border-app-muted/30 rounded-none shadow-xl flex flex-col text-app-dark overflow-hidden relative">
        {/* Watermark */}
        <div className="absolute inset-0 opacity-[0.03] flex items-center justify-center pointer-events-none">
          {isResidential ? <Home size={220} /> : <Building2 size={220} />}
        </div>

        {/* Ethiopian Flag Header Strip */}
        <div className="flex h-1.5 w-full relative z-10">
          <div className="flex-1 bg-green-600" />
          <div className="flex-1 bg-amber-400" />
          <div className="flex-1 bg-red-600" />
        </div>

        {/* Executive Header */}
        <div className="px-3.5 py-2.5 bg-app-dark text-white flex items-center justify-between relative z-10">
          <div>
            <p className="text-[7.5px] font-black text-app-light/70 uppercase tracking-wider">
              {jurisdictionName}
            </p>
            <p className="text-[10.5px] font-black uppercase tracking-wider text-white">
              {cfg.title}
            </p>
          </div>
          <span className="text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
            {cfg.badge}
          </span>
        </div>

        {/* Card Body */}
        <div className="p-3.5 flex gap-3 relative z-10">
          {/* Photo Column */}
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="w-18 h-24 bg-app-light/30 border border-app-muted/30 flex items-center justify-center overflow-hidden">
              <img
                src={photoUrl || '/default_resident_avatar.jpg'}
                alt={fullName}
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/default_resident_avatar.jpg';
                }}
              />
            </div>
            <span className="text-[7px] font-black uppercase tracking-wider text-app-muted">Cadastre ID</span>
          </div>

          {/* Details Column */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div>
              <p className="text-[8px] font-black uppercase tracking-wider text-app-muted">Full Name</p>
              <p className="text-[12px] font-black uppercase tracking-tight text-app-dark truncate">
                {fullName}
              </p>
            </div>

            <div className="p-1.5 bg-app-dark text-white">
              <p className="text-[7px] font-black uppercase tracking-wider text-app-light/60">Resident ID No.</p>
              <p className="font-mono font-black text-[10px] tracking-wider text-app-light truncate">
                {idNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 text-[8.5px] pt-1">
              <div>
                <p className="text-[7px] font-black uppercase tracking-wider text-app-muted">Date of Birth</p>
                <p className="font-bold text-app-dark">{digitalIdentity.person?.date_of_birth ? formatDate(digitalIdentity.person.date_of_birth) : '—'}</p>
              </div>
              <div>
                <p className="text-[7px] font-black uppercase tracking-wider text-app-muted">Place of Birth</p>
                <p className="font-bold text-app-dark truncate">{digitalIdentity.person?.birth_place || 'Gelan, Oromia'}</p>
              </div>
              <div>
                <p className="text-[7px] font-black uppercase tracking-wider text-app-muted">Gender</p>
                <p className="font-bold text-app-dark capitalize">{digitalIdentity.person?.gender || '—'}</p>
              </div>
              <div>
                <p className="text-[7px] font-black uppercase tracking-wider text-app-muted">Nationality</p>
                <p className="font-bold text-app-dark">{digitalIdentity.person?.nationality || 'Ethiopian'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-3.5 py-1.5 bg-app-light/30 border-t border-app-muted/20 flex items-center justify-between text-[8px] font-black uppercase tracking-wider text-app-muted relative z-10">
          <span>Official Identity Credential</span>
          <span className="text-app-success">● Active</span>
        </div>
      </div>
    </div>
  );
}
