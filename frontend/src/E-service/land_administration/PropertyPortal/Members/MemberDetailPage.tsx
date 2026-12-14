/**
 * MemberDetailPage — Sprint 6.8
 * /la/property-portal/members/:membershipId
 *
 * Full detail view for a single membership:
 * person identity, membership info, digital ID, workflow history.
 */
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, User, QrCode, AlertCircle, Loader2 } from 'lucide-react';
import apiPortal from '../../../../api-portal';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';

function FieldRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-0.5">{label}</p>
      <p className="text-[13px] font-semibold text-[#0d2137]">{value || '—'}</p>
    </div>
  );
}

export default function MemberDetailPage() {
  const { membershipId } = useParams();
  const navigate         = useNavigate();
  const store            = usePortalAuthStore();
  const propertyId       = store.propertyId;
  const labels           = store.labels;

  const { data, isLoading, error } = useQuery({
    queryKey: ['portal-member', membershipId],
    queryFn: async () => {
      const { data } = await apiPortal.get(
        `/property-portal/properties/${propertyId}/members/${membershipId}`
      );
      return data.data ?? data;
    },
    enabled: !!(propertyId && membershipId),
  });

  if (isLoading) return (
    <div className="p-20 text-center"><Loader2 size={28} className="animate-spin text-[#0d2137] mx-auto" /></div>
  );
  if (error || !data) return (
    <div className="p-20 text-center text-slate-400 text-sm">Member not found.</div>
  );

  const { membership, person, digital_id, workflow_history } = data;

  return (
    <div className="p-6">
      <div className="max-w-[900px] mx-auto space-y-5">

        {/* Breadcrumb back link */}
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[12px] font-bold text-slate-500 hover:text-[#0d2137] transition-colors mb-2">
          <ArrowLeft size={14} /> Back to {labels?.members_label ?? 'Members'}
        </button>

        {/* Header card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center border border-slate-200">
              <User size={32} className="text-slate-400" />
            </div>
            <div className="flex-1">
              <h1 className="text-[20px] font-black text-[#0d2137]">{person.full_name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[11px] font-bold capitalize bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                  {membership.membership_type?.replace(/_/g, ' ')}
                </span>
                {membership.is_primary && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-700">PRIMARY</span>
                )}
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                  membership.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}>
                  {membership.status}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] mt-1">
                Member since {membership.started_at ?? '—'}
                {membership.approved_by && ` · Approved by ${membership.approved_by}`}
              </p>
            </div>
          </div>
        </div>

        {/* Identity */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-[12px] font-black text-slate-400 uppercase tracking-wider mb-4">Personal Identity</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            <FieldRow label="Gender" value={person.gender} />
            <FieldRow label="Date of Birth" value={person.date_of_birth} />
            <FieldRow label="Nationality" value={person.nationality} />
            <FieldRow label="Marital Status" value={person.marital_status} />
            <FieldRow label="Occupation" value={person.occupation} />
            <FieldRow label="Phone" value={person.phone} />
            <FieldRow label="Fayda FIN" value={person.fayda_fin} />
            <FieldRow label="Verification" value={person.verification_level?.replace(/_/g, ' ')} />
          </div>
        </div>

        {/* Digital ID */}
        {digital_id ? (
          <div className="bg-white rounded-xl border border-emerald-200 shadow-sm p-6">
            <h2 className="text-[12px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <QrCode size={14} className="text-emerald-600" /> Digital Identity
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              <FieldRow label="ID Number" value={digital_id.resident_id_number} />
              <FieldRow label="Type" value={digital_id.digital_id_type?.replace(/_/g, ' ')} />
              <FieldRow label="Status" value={digital_id.status} />
              <FieldRow label="Issued" value={digital_id.issued_at} />
              <FieldRow label="Expires" value={digital_id.expires_at} />
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-center gap-3">
            <AlertCircle size={18} className="text-amber-600 shrink-0" />
            <p className="text-amber-800 text-[12px]">No digital ID issued yet. This membership is pending admin approval.</p>
          </div>
        )}

        {/* Workflow History */}
        {workflow_history?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-[12px] font-black text-slate-400 uppercase tracking-wider mb-4">Workflow History</h2>
            <div className="space-y-3">
              {workflow_history.map((h: any, i: number) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="mt-1.5 w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                  <div>
                    <p className="text-[12px] font-bold text-[#0d2137] capitalize">
                      {h.action?.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {h.from_status && `${h.from_status} → `}{h.to_status}
                      {h.changed_by && ` · by ${h.changed_by}`}
                    </p>
                    {h.remarks && <p className="text-[11px] text-slate-400 italic">{h.remarks}</p>}
                    <p className="text-[10px] text-slate-300">{h.created_at}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
