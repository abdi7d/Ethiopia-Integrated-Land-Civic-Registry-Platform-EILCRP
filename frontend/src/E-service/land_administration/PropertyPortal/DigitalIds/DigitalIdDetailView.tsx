/**
 * DigitalIdDetailView — Portal
 *
 * Renders the same full-detail card as the admin DigitalIdDetailView.
 * No separate portal design — one card format for everyone.
 * Print uses the portal-scoped print endpoint (no admin token required).
 */
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Printer, Loader2, AlertCircle,
  QrCode, ShieldCheck, User, Fingerprint,
  Calendar, Briefcase, ExternalLink,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import apiPortal from '../../../../api-portal';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';

interface Props {
  token: string | null;
}

// ─── Type → card title map (mirrors admin DigitalIdDetailView) ────────────────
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
  owner_institutional: 'Institutional Digital ID',
};

const getIdTitle = (digitalIdType?: string): string => {
  if (!digitalIdType) return 'Resident Digital ID';
  if (ID_TITLE_MAP[digitalIdType]) return ID_TITLE_MAP[digitalIdType];
  if (digitalIdType.endsWith('_residential')) return 'Residential Digital ID';
  for (const [key, title] of Object.entries(ID_TITLE_MAP)) {
    if (digitalIdType.startsWith(key)) return title;
  }
  const word = digitalIdType.split('_')[0];
  return `${word.charAt(0).toUpperCase() + word.slice(1)} Digital ID`;
};

// ─── Data hook ────────────────────────────────────────────────────────────────
function usePortalDigitalIdDetail(propertyId: number | null, digitalIdId: string | undefined) {
  return useQuery({
    queryKey: ['portal-digital-id-detail', propertyId, digitalIdId],
    queryFn: async () => {
      const { data } = await apiPortal.get(
        `/property-portal/properties/${propertyId}/digital-ids/${digitalIdId}`
      );
      return data?.data ?? data;
    },
    enabled: !!propertyId && !!digitalIdId,
    staleTime: 30_000,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function DigitalIdDetailView({ token }: Props) {
  const navigate      = useNavigate();
  const { digitalIdId } = useParams<{ digitalIdId: string }>();
  const store         = usePortalAuthStore();
  const propertyId    = store.propertyId;

  const [printing, setPrinting] = useState(false);

  const { data, isLoading, isError, refetch } = usePortalDigitalIdDetail(propertyId, digitalIdId);

  // ── Print via portal print endpoint — no admin token needed ──────────────
  const handlePrint = async () => {
    if (!data?.id || !propertyId) return;
    setPrinting(true);

    const BACKEND = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';
    const url     = `${BACKEND}/api/property-portal/properties/${propertyId}/digital-ids/${data.id}/print`;

    // Read portal token same way api-portal.ts does
    let portalToken: string | null = null;
    try {
      const raw = localStorage.getItem('portal_auth_context');
      if (raw) portalToken = JSON.parse(raw)?.token ?? null;
    } catch { /* ignore */ }
    if (!portalToken) portalToken = localStorage.getItem('propertyToken');

    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Pop-up blocked. Please allow pop-ups to print.');
      setPrinting(false);
      return;
    }

    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${portalToken ?? ''}`, Accept: 'text/html' },
      });
      if (res.ok) {
        const html = await res.text();
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 800);
      } else {
        win.close();
        window.print();
      }
    } catch {
      win.close();
      window.print();
    } finally {
      setPrinting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={36} className="animate-spin text-[#062645]" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="py-24 text-center">
        <AlertCircle size={40} className="mx-auto text-red-300 mb-4" />
        <p className="text-[14px] font-black text-slate-400 uppercase tracking-widest mb-2">
          Failed to load Digital ID
        </p>
        <button onClick={() => refetch()} className="text-[12px] text-blue-600 hover:underline">Retry</button>
        <br />
        <button onClick={() => navigate(-1)} className="mt-2 text-[12px] text-slate-500 hover:underline">← Go Back</button>
      </div>
    );
  }

  const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:8000';
  const person   = data.person ?? {};
  const rawPhotoUrl = person.photo_url ?? null;
  const photoUrl = rawPhotoUrl
    ? (rawPhotoUrl.startsWith('http') ? rawPhotoUrl : `${ASSET_BASE}${rawPhotoUrl}`)
    : null;
  const scanUrl  = `${window.location.origin}/la/verify/${data.qr_token ?? ''}`;

  return (
    <div className="min-h-screen bg-[#f8fafc] p-5">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(`/la/property-portal/digital-ids`)}
            className="flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-[#062645] font-bold transition-colors"
          >
            <ArrowLeft size={14} /> Back to list
          </button>
          <div className="flex items-center gap-2">
            <a
              href={scanUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-bold border border-slate-200 text-slate-600 hover:border-[#062645] hover:text-[#062645] rounded transition-all"
            >
              <ExternalLink size={13} /> Verify
            </a>
            <button
              onClick={handlePrint}
              disabled={printing || data.status !== 'active'}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-bold bg-[#062645] text-white hover:bg-[#0a3060] rounded transition-all disabled:opacity-50"
            >
              {printing ? <Loader2 size={13} className="animate-spin" /> : <Printer size={13} />}
              Print ID
            </button>
          </div>
        </div>

        {/* ── The same card as admin DigitalIdDetailView ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden shadow-lg border border-slate-200"
        >
          {/* Ethiopian flag strip */}
          <div className="flex h-2">
            <div className="flex-1 bg-green-600" />
            <div className="flex-1 bg-amber-400" />
            <div className="flex-1 bg-red-600" />
          </div>

          {/* Card Header */}
          <div className="bg-[#062645] px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/gelan_logo.png"
                alt="Logo"
                className="w-8 h-8 brightness-0 invert opacity-90"
              />
              <div>
                <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.2em]">
                  Gelan City Administration
                </p>
                <p className="text-[12px] font-black text-white uppercase tracking-widest">
                  {getIdTitle(data.digital_id_type)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-400" />
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                {data.status === 'active' ? 'Verified' : data.status}
              </span>
            </div>
          </div>

          {/* Card Body */}
          <div className="bg-white p-5 flex gap-5">
            {/* Photo + QR */}
            <div className="shrink-0 flex flex-col items-center gap-2.5">
              <div className="w-24 h-28 bg-slate-100 border-2 border-slate-200 overflow-hidden flex items-center justify-center">
                {photoUrl ? (
                  <img src={photoUrl} alt="ID Photo" className="w-full h-full object-cover object-top" />
                ) : (
                  <User size={36} className="text-slate-300" />
                )}
              </div>
              <div className="w-24 h-24 bg-white border border-slate-100 flex items-center justify-center p-1 relative group">
                {data.qr_image_url ? (
                  <img src={data.qr_image_url} alt="QR" className="w-full h-full" />
                ) : (
                  <QrCode size={44} className="text-slate-200" />
                )}
                {data.qr_token && (
                  <a
                    href={scanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="absolute inset-0 bg-black/60 hidden group-hover:flex items-center justify-center"
                  >
                    <ExternalLink size={14} className="text-white" />
                  </a>
                )}
              </div>
              {data.qr_token && (
                <p className="text-[7px] font-mono font-bold text-slate-400 uppercase text-center leading-tight">
                  {data.qr_token.substring(0, 14)}…
                </p>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 space-y-3">
              {/* Name */}
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Full Name</p>
                <p className="text-[17px] font-black text-[#062645] uppercase leading-tight tracking-tight">
                  {person.first_name} {person.middle_name} {person.last_name}
                </p>
              </div>

              {/* Resident ID */}
              <div className="bg-[#062645] px-3 py-1.5 inline-block">
                <p className="text-[8px] font-black text-white/40 uppercase tracking-widest flex items-center gap-1">
                  <Fingerprint size={9} /> Resident ID No.
                </p>
                <p className="text-[14px] font-black text-white font-mono tracking-widest">
                  {data.resident_id_number}
                </p>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 pt-1">
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Gender</p>
                  <p className="text-[12px] font-bold text-slate-700 capitalize">{person.gender || '—'}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Nationality</p>
                  <p className="text-[12px] font-bold text-slate-700">{person.nationality || 'Ethiopian'}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    <Calendar size={8} /> Date of Birth
                  </p>
                  <p className="text-[12px] font-bold text-slate-700">
                    {person.date_of_birth
                      ? new Date(person.date_of_birth).toLocaleDateString('en-GB')
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fayda FIN</p>
                  <p className="text-[12px] font-bold text-slate-700 font-mono">{person.fayda_fin || '—'}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    <Briefcase size={8} /> Occupation
                  </p>
                  <p className="text-[12px] font-bold text-slate-700">{person.occupation || '—'}</p>
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Marital Status</p>
                  <p className="text-[12px] font-bold text-slate-700 capitalize">{person.marital_status || '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="bg-slate-50 border-t border-slate-100 px-5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <Calendar size={8} /> Issued
                </p>
                <p className="text-[11px] font-bold text-slate-700">
                  {data.issued_at ? new Date(data.issued_at).toLocaleDateString('en-GB') : '—'}
                </p>
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Expires</p>
                <p className="text-[11px] font-bold text-red-600">
                  {data.expires_at ? new Date(data.expires_at).toLocaleDateString('en-GB') : '—'}
                </p>
              </div>
            </div>
            <span
              className={`text-[9px] font-black px-2 py-1 uppercase tracking-wider ${
                data.status === 'active'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-600 border border-red-200'
              }`}
            >
              {data.status}
            </span>
          </div>
        </motion.div>

        {data.status !== 'active' && (
          <p className="text-center text-[11px] text-slate-400 italic">
            This digital ID is {data.status} and cannot be printed.
          </p>
        )}
      </div>
    </div>
  );
}
