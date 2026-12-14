/**
 * RequestDetailView — Sprint 6.8 rewrite
 *
 * Complete admin verification detail page for secondary/non-primary member requests.
 * Shows all fields including property owner, property info, category, membership type,
 * and all submitted personal data (including out-of-city residential ID, city, kebele ID).
 *
 * API: GET /api/admin/secondary-residents/{id}
 * Returns: { request, member: { name, membership_type, category, is_primary, data, photo_path } }
 */
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, XCircle, Loader2, AlertCircle,
  Building2, User, MapPin, FileText, Camera, ShieldCheck,
  Home, GraduationCap, Activity, Zap, Leaf, Briefcase, Tag,
  Phone, Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../../../api';

const ASSET_BASE = import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:8000';

// ─── Type-aware display config ────────────────────────────────────────────────
const CATEGORY_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: any }> = {
  residential:    { label: 'Residential',    color: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200', icon: Home },
  educational:    { label: 'Educational',    color: 'text-blue-700',    bg: 'bg-blue-50',     border: 'border-blue-200',    icon: GraduationCap },
  commercial:     { label: 'Commercial',     color: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200',   icon: Briefcase },
  government:     { label: 'Government',     color: 'text-indigo-700',  bg: 'bg-indigo-50',   border: 'border-indigo-200',  icon: ShieldCheck },
  healthcare:     { label: 'Healthcare',     color: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200',     icon: Activity },
  religious:      { label: 'Religious',      color: 'text-purple-700',  bg: 'bg-purple-50',   border: 'border-purple-200',  icon: Building2 },
  industrial:     { label: 'Industrial',     color: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200',  icon: Zap },
  agricultural:   { label: 'Agricultural',   color: 'text-lime-700',    bg: 'bg-lime-50',     border: 'border-lime-200',    icon: Leaf },
  infrastructure: { label: 'Infrastructure', color: 'text-cyan-700',    bg: 'bg-cyan-50',     border: 'border-cyan-200',    icon: Zap },
};
const getCatCfg = (code: string) => CATEGORY_CONFIG[code] ?? CATEGORY_CONFIG.residential;

// ─── Shared cell components ───────────────────────────────────────────────────
const InfoField = ({ label, value, mono = false }: { label: string; value?: string | null; mono?: boolean }) => (
  <div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{label}</p>
    <p className={`text-[13px] font-semibold text-[#0d2137] ${mono ? 'font-mono' : ''}`}>{value || '—'}</p>
  </div>
);

const Section = ({ title, icon: Icon, children, accent = 'text-[#0d2137]' }: {
  title: string; icon: any; children: React.ReactNode; accent?: string;
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
      <Icon size={15} className={accent} />
      <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wider">{title}</h3>
    </div>
    <div className="p-5 grid grid-cols-2 md:grid-cols-3 gap-4">{children}</div>
  </div>
);

export default function RequestDetailView({ token }: { token: string | null }) {
  const navigate  = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();
  // Use admin token from localStorage (not portal token prop)
  const adminToken = localStorage.getItem('la_token') ?? token;

  const [detail,        setDetail]        = useState<any>(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [reviewNotes,   setReviewNotes]   = useState('');
  const [showReject,    setShowReject]    = useState(false);
  const [approved,      setApproved]      = useState<any>(null);

  useEffect(() => {
    if (!requestId) { navigate('/la/dashboard/secondary-residents'); return; }
    load();
  }, [requestId]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/admin/secondary-residents/${requestId}`);
      const d = res.data?.data ?? res.data;
      setDetail(d);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load request');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      const res = await api.post(`/admin/secondary-residents/${requestId}/approve`, {
        review_notes: reviewNotes || null,
      });
      const d = res.data?.data ?? res.data;
      setApproved(d);
      toast.success('Member approved and Digital ID issued');
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!reviewNotes.trim()) { toast.error('Rejection reason is required'); return; }
    setActionLoading(true);
    try {
      await api.post(`/admin/secondary-residents/${requestId}/reject`, { review_notes: reviewNotes });
      toast.success('Request rejected');
      setTimeout(() => navigate('/la/dashboard/secondary-residents'), 1200);
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Rejection failed');
    } finally {
      setActionLoading(false);
      setShowReject(false);
    }
  };

  // ── Loading / Error ──────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 size={28} className="animate-spin text-[#0d2137]" />
    </div>
  );

  if (error) return (
    <div className="max-w-3xl mx-auto p-8">
      <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-center gap-3">
        <AlertCircle size={20} className="text-red-500 shrink-0" />
        <div>
          <p className="font-bold text-red-800">{error}</p>
          <button onClick={load} className="text-sm text-red-600 hover:underline mt-1">Retry</button>
        </div>
      </div>
    </div>
  );

  if (!detail) return null;

  const req    = detail.request ?? {};
  const member = detail.member  ?? {};
  const data   = member.data    ?? req.request_data ?? {};

  const category    = member.category ?? req.property?.propertyType?.category?.code ?? 'residential';
  const catCfg      = getCatCfg(category);
  const CatIcon     = catCfg.icon;

  // Effective membership type (canonical)
  const membershipType = member.membership_type ?? req.membership_type
    ?? req.request_type?.replace('add_', '') ?? '—';

  // Property owner info
  const owner = req.requester ?? {};
  const ownerName = owner.name
    ?? [owner.first_name, owner.last_name].filter(Boolean).join(' ')
    ?? 'N/A';

  // Is out-of-city? Has residential_id_number or city_name set
  const isOutOfCity = !!(data.residential_id_number || data.city_name || data.kebele_id_number);
  const isResidential = category === 'residential';

  // ── Approved result view ──────────────────────────────────────────────────────
  if (approved) {
    const did = approved.digital_id;
    return (
      <div className="max-w-3xl mx-auto p-6 space-y-5">
        <div className={`rounded-xl border ${catCfg.border} ${catCfg.bg} p-6 text-center`}>
          <CheckCircle size={40} className={`mx-auto mb-3 ${catCfg.color}`} />
          <h2 className={`text-xl font-black ${catCfg.color} mb-1`}>Member Approved</h2>
          <p className="text-slate-500 text-sm mb-4">
            {member.name || data.first_name} has been approved as{' '}
            <strong>{membershipType.replace(/_/g, ' ')}</strong>.
          </p>
          {did && (
            <div className={`inline-block px-5 py-3 rounded-xl border ${catCfg.border} bg-white`}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Digital ID Issued</p>
              <p className={`text-lg font-black font-mono ${catCfg.color}`}>{did.resident_id_number}</p>
              <p className="text-[11px] text-slate-400 capitalize mt-0.5">{did.digital_id_type?.replace(/_/g, ' ')}</p>
            </div>
          )}
          {!did && (
            <p className="text-sm text-slate-400 italic">No digital ID generated for this membership type.</p>
          )}
        </div>
        <button
          onClick={() => navigate('/la/dashboard/secondary-residents')}
          className="flex items-center gap-2 text-sm font-bold text-[#1a56db] hover:underline"
        >
          <ArrowLeft size={14} /> Back to queue
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-5">

      {/* Back */}
      <button onClick={() => navigate('/la/dashboard/secondary-residents')}
        className="flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-[#0d2137] transition-colors">
        <ArrowLeft size={14} /> Back to Verification Queue
      </button>

      {/* Page title + category badge */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-[#0d2137]">Membership Verification</h1>
          <p className="text-slate-400 text-sm mt-0.5">Request #{req.id} · Submitted {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${catCfg.border} ${catCfg.bg}`}>
          <CatIcon size={14} className={catCfg.color} />
          <span className={`text-[11px] font-black uppercase tracking-wider ${catCfg.color}`}>{catCfg.label}</span>
        </div>
      </div>

      {/* ── Section 1: Property + Request Summary ────────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <Building2 size={15} className="text-[#0d2137]" />
          <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wider">Property &amp; Request</h3>
        </div>
        <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
          <InfoField label="Property Code"  value={req.property?.full_code} mono />
          <InfoField label="Property Type"  value={req.property?.propertyTypeDefinition?.name ?? req.property?.propertyType?.name} />
          <InfoField label="Block"          value={req.property?.block?.code} />
          <InfoField label="Jurisdiction"   value={req.property?.block?.jurisdiction?.name} />
          <div className="col-span-2 md:col-span-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Membership Role</p>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${catCfg.border} ${catCfg.bg} ${catCfg.color}`}>
              <Tag size={10} />



              {
              
              
              membershipType
  .replace(/_/g, " ")
  .replace(/\b\w/g, (c: string) => c.toUpperCase())
              
              }



            </span>
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Status</p>
            <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 uppercase">
              {req.status}
            </span>
          </div>
          <InfoField label="Request ID" value={`#${req.id}`} mono />
        </div>
      </div>

      {/* ── Section 2: Property Owner / Requestor ───────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <ShieldCheck size={15} className="text-indigo-600" />
          <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wider">
            Property {isResidential ? 'Owner' : 'Primary Member'} (Requester)
          </h3>
        </div>
        <div className="p-5 grid grid-cols-2 md:grid-cols-3 gap-4">
          <InfoField label="Full Name"  value={ownerName} />
          <InfoField label="User ID"    value={owner.id ? `#${owner.id}` : undefined} mono />
          <InfoField label="Submitted"  value={req.created_at ? new Date(req.created_at).toLocaleString() : undefined} />
        </div>
      </div>

      {/* ── Section 3: Applicant Personal Information ───────────────────────── */}
      <Section title="Applicant Information" icon={User} accent={catCfg.color}>
        <InfoField label="First Name"    value={data.first_name} />
        <InfoField label="Middle Name"   value={data.middle_name} />
        <InfoField label="Last Name"     value={data.last_name} />        <InfoField label="Gender"        value={data.gender} />
        <InfoField label="Date of Birth" value={data.date_of_birth} />
        <InfoField label="Nationality"   value={data.nationality} />
        <InfoField label="Marital Status" value={data.marital_status} />
        <InfoField label="Occupation"    value={data.occupation} />
        {data.relationship && <InfoField label="Relationship" value={data.relationship} />}
        {data.phone && (
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">
              <span className="inline-flex items-center gap-1"><Phone size={9} /> Phone</span>
            </p>
            <p className="text-[13px] font-semibold text-[#0d2137]">{data.phone}</p>
          </div>
        )}
        {data.email && (
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">
              <span className="inline-flex items-center gap-1"><Mail size={9} /> Email</span>
            </p>
            <p className="text-[13px] font-semibold text-[#0d2137]">{data.email}</p>
          </div>
        )}
        {data.fayda_fin && <InfoField label="Fayda FIN" value={data.fayda_fin} mono />}
      </Section>

      {/* ── Section 4: Residential Identity (if provided — out-of-city members) */}
      {(isOutOfCity || data.residential_id_number || data.city_name || data.kebele_id_number) && (
        <div className="bg-white rounded-xl border border-amber-200 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3.5 border-b border-amber-100 bg-amber-50/50">
            <MapPin size={15} className="text-amber-700" />
            <h3 className="text-[12px] font-black text-amber-800 uppercase tracking-wider">
              Home / Residential Identity
            </h3>
            <span className="ml-auto text-[9px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 uppercase">
              Out-of-city
            </span>
          </div>
          <div className="p-5 grid grid-cols-2 md:grid-cols-3 gap-4">
            {data.residential_id_number && (
              <InfoField label="Residential ID No." value={data.residential_id_number} mono />
            )}
            {data.city_name && (
              <InfoField label="City / Town" value={data.city_name} />
            )}
            {data.kebele_id_number && (
              <InfoField label="Kebele ID No." value={data.kebele_id_number} mono />
            )}
            {data.birth_place && (
              <InfoField label="Birth Place" value={data.birth_place} />
            )}
            {data.kebele_name && (
              <InfoField label="Kebele Name" value={data.kebele_name} />
            )}
            {data.sub_city && (
              <InfoField label="Sub-City" value={data.sub_city} />
            )}
          </div>
        </div>
      )}

      {/* ── Section 5: Membership-specific context ──────────────────────────── */}
      {!isResidential && (
        <div className={`bg-white rounded-xl border ${catCfg.border} shadow-sm overflow-hidden`}>
          <div className={`flex items-center gap-2 px-5 py-3.5 border-b ${catCfg.border} ${catCfg.bg}`}>
            <CatIcon size={15} className={catCfg.color} />
            <h3 className={`text-[12px] font-black uppercase tracking-wider ${catCfg.color}`}>
              {catCfg.label} Details
            </h3>
          </div>
          <div className="p-5 grid grid-cols-2 md:grid-cols-3 gap-4">
            {data.student_id   && <InfoField label="Student ID"        value={data.student_id} mono />}
            {data.employee_id  && <InfoField label="Employee ID"       value={data.employee_id} mono />}
            {data.staff_id     && <InfoField label="Staff ID"          value={data.staff_id} mono />}
            {data.department   && <InfoField label="Department"        value={data.department} />}
            {data.grade        && <InfoField label="Grade / Class"     value={data.grade} />}
            {data.section      && <InfoField label="Section"           value={data.section} />}
            {data.position     && <InfoField label="Position / Role"   value={data.position} />}
            {data.specialization && <InfoField label="Specialization"  value={data.specialization} />}
            {data.license_number && <InfoField label="License No."     value={data.license_number} mono />}
            {!data.student_id && !data.employee_id && !data.department && (
              <p className="col-span-full text-sm text-slate-400 italic">No additional category-specific fields provided.</p>
            )}
          </div>
        </div>
      )}

      {/* ── Section 6: Submitted Documents ──────────────────────────────────── */}
      {(data.photo_path || data.id_card_path) && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
            <Camera size={15} className="text-slate-500" />
            <h3 className="text-[12px] font-black text-[#0d2137] uppercase tracking-wider">Submitted Documents</h3>
          </div>
          <div className="p-5 grid grid-cols-2 gap-5">
            {/* Member Photo */}
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Member Photo</p>
              {data.photo_path ? (
                <div className="w-full h-48 border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                  <img
                    src={`${ASSET_BASE}/storage/${data.photo_path}`}
                    alt="Member photo"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).parentElement!.innerHTML =
                        '<div class="w-full h-full flex items-center justify-center text-slate-300 text-[11px] font-bold">Image unavailable</div>';
                    }}
                  />
                </div>
              ) : (
                <div className="w-full h-48 border border-dashed border-slate-200 rounded-lg bg-slate-50 flex items-center justify-center">
                  <p className="text-[11px] text-slate-400 font-bold">No photo uploaded</p>
                </div>
              )}
            </div>

            {/* ID Card */}
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">ID Card / Document</p>
              {data.id_card_path ? (
                data.id_card_path.endsWith('.pdf') ? (
                  <div className="w-full h-48 border border-slate-200 rounded-lg bg-blue-50 flex flex-col items-center justify-center gap-2">
                    <FileText size={32} className="text-blue-400" />
                    <a
                      href={`${ASSET_BASE}/storage/${data.id_card_path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[12px] font-bold text-blue-600 hover:underline"
                    >
                      View PDF Document
                    </a>
                  </div>
                ) : (
                  <div className="w-full h-48 border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                    <img
                      src={`${ASSET_BASE}/storage/${data.id_card_path}`}
                      alt="ID card"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                        (e.target as HTMLImageElement).parentElement!.innerHTML =
                          '<div class="w-full h-full flex items-center justify-center text-slate-300 text-[11px] font-bold">Image unavailable</div>';
                      }}
                    />
                  </div>
                )
              ) : (
                <div className="w-full h-48 border border-dashed border-slate-200 rounded-lg bg-slate-50 flex items-center justify-center">
                  <p className="text-[11px] text-slate-400 font-bold">No ID card uploaded</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Section 7: Already resulted (if approved/rejected) ──────────────── */}
      {req.resulted_membership_id && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle size={18} className="text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold text-emerald-800 text-sm">This request has already been processed.</p>
            {req.resultedMembership?.digitalIdentity && (
              <p className="text-emerald-700 text-xs mt-0.5 font-mono">
                Digital ID: {req.resultedMembership.digitalIdentity.resident_id_number}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── Section 7: Review Notes ──────────────────────────────────────────── */}
      {req.status === 'submitted' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
            Review Notes <span className="text-red-400">(required for rejection)</span>
          </label>
          <textarea
            value={reviewNotes}
            onChange={e => setReviewNotes(e.target.value)}
            placeholder="Add verification notes..."
            rows={3}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl text-[13px] focus:ring-2 focus:ring-[#1a56db] focus:border-transparent outline-none resize-none"
          />
        </div>
      )}

      {/* ── Action Buttons ───────────────────────────────────────────────────── */}
      {req.status === 'submitted' && (
        <div className="flex gap-4">
          <button
            onClick={handleApprove}
            disabled={actionLoading}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
          >
            {actionLoading
              ? <Loader2 size={16} className="animate-spin" />
              : <CheckCircle size={16} />}
            Approve &amp; Issue Digital ID
          </button>
          <button
            onClick={() => setShowReject(true)}
            disabled={actionLoading}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50"
          >
            <XCircle size={16} />
            Reject Request
          </button>
        </div>
      )}

      {req.status !== 'submitted' && !approved && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
          <p className="text-slate-500 text-sm">
            This request is <strong className="capitalize">{req.status}</strong> — no further action required.
          </p>
        </div>
      )}

      {/* ── Reject Confirmation Modal ─────────────────────────────────────────── */}
      {showReject && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-black text-[#0d2137] mb-2">Confirm Rejection</h3>
            <p className="text-slate-500 text-sm mb-4">
              Reject this membership request? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowReject(false)}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
