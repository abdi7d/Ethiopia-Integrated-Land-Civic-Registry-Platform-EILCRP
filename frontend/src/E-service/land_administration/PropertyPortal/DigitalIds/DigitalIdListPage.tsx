/**
 * DigitalIdListPage — Portal (Sprint 7 fix)
 *
 * Shows all digital IDs issued for this property.
 * Uses the same DigitalIdCard component as the admin side — same visual,
 * same type-aware colours, same print template.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Eye, RefreshCcw, Loader2, AlertCircle, QrCode } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiPortal from '../../../../api-portal';
import { usePortalAuthStore } from '@/store/usePortalAuthStore';
import DigitalIdCard from '../../PropertyRegistration/shared/DigitalIdCard';

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase();
  const cls =
    s === 'active'  ? 'bg-green-50 text-green-700 border-green-200' :
    s === 'revoked' ? 'bg-red-50 text-red-600 border-red-200' :
    s === 'expired' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-slate-50 text-slate-500 border-slate-200';
  return (
    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${cls}`}>
      {status}
    </span>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
function usePortalDigitalIds(propertyId: number | null) {
  return useQuery({
    queryKey: ['portal-digital-ids', propertyId],
    queryFn: async () => {
      const { data } = await apiPortal.get(`/property-portal/properties/${propertyId}/digital-ids`);
      const wrapper = data?.data ?? data;
      return Array.isArray(wrapper?.digital_ids) ? wrapper.digital_ids : [];
    },
    enabled: !!propertyId,
    staleTime: 30_000,
  });
}

// ─── Print a single digital ID via the portal print endpoint ─────────────────
// Uses the property-scoped portal route — no admin token required.
async function printDigitalId(digitalId: any, propertyId: number | null, portalToken: string | null) {
  if (!propertyId) { toast.error('Property context missing.'); return; }

  const BACKEND = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';
  const url = `${BACKEND}/api/property-portal/properties/${propertyId}/digital-ids/${digitalId.id}/print`;

  const win = window.open('', '_blank');
  if (!win) { toast.error('Pop-up blocked. Please allow pop-ups for printing.'); return; }

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${portalToken || ''}`,
        Accept: 'text/html',
      },
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 800);
  } catch {
    win.close();
    toast('Opening browser print dialog...');
    window.print();
  }
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function DigitalIdListPage() {
  const navigate    = useNavigate();
  const store       = usePortalAuthStore();
  const propertyId  = store.propertyId;
  const category    = store.category ?? 'residential';

  // Read the portal token — same source api-portal.ts uses
  const portalToken = (() => {
    try {
      const raw = localStorage.getItem('portal_auth_context');
      if (raw) return JSON.parse(raw)?.token ?? null;
    } catch { /* ignore */ }
    return localStorage.getItem('propertyToken');
  })();

  const [printing, setPrinting] = useState<number | null>(null);

  const { data: digitalIds = [], isLoading, isError, refetch } = usePortalDigitalIds(propertyId);

  const handlePrint = async (d: any) => {
    setPrinting(d.id);
    try {
      await printDigitalId(d, propertyId, portalToken);
    } finally {
      setPrinting(null);
    }
  };

  // Map API response to DigitalIdCard's expected shape
  const toCardShape = (d: any) => ({
    id: String(d.id),
    resident_id_number: d.resident_id_number,
    digital_id_type: d.digital_id_type,
    person: d.person,
    issued_at: d.issued_at,
    expires_at: d.expires_at,
   
    qr_image_path: d.qr_image_path ?? undefined,
    qr_image_url: d.qr_image_url,
    jurisdiction_name: d.jurisdiction_name,
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] p-5">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/la/property-portal/${category}`)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ArrowLeft size={18} className="text-slate-500" />
            </button>
            <div>
              <h1 className="text-xl font-black text-[#0d2137] flex items-center gap-2">
                <QrCode size={20} className="text-[#1a56db]" /> Digital Identities
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                All digital IDs issued for this property
              </p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-slate-500 hover:text-[#0d2137] border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <RefreshCcw size={13} className={isLoading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {/* Error */}
        {isError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
            <AlertCircle size={18} className="text-red-500 shrink-0" />
            <div>
              <p className="text-red-800 font-bold text-sm">Failed to load digital IDs</p>
              <button onClick={() => refetch()} className="text-red-600 text-xs hover:underline mt-0.5 font-bold">Retry</button>
            </div>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={28} className="animate-spin text-[#1a56db]" />
          </div>
        )}

        {/* Empty */}
        {!isLoading && digitalIds.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-16 text-center shadow-sm">
            <QrCode size={40} className="mx-auto mb-4 text-slate-200" strokeWidth={1} />
            <p className="text-slate-500 font-bold">No digital IDs issued yet</p>
            <p className="text-slate-400 text-sm mt-1">
              Digital IDs are issued once member requests are approved by the administration
            </p>
          </div>
        )}

        {/* ID Cards Grid */}
        {!isLoading && digitalIds.length > 0 && (
          <div className="space-y-4">
            {/* Summary bar */}
            <div className="flex items-center gap-3 text-[12px] text-slate-500">
              <span className="font-bold text-[#0d2137] text-base">{digitalIds.length}</span> digital ID{digitalIds.length !== 1 ? 's' : ''} issued
              <span className="ml-auto">
                <span className="font-bold text-green-600">{digitalIds.filter((d: any) => d.status === 'active').length}</span> active
                {digitalIds.filter((d: any) => d.status !== 'active').length > 0 && (
                  <span className="ml-2 font-bold text-slate-400">{digitalIds.filter((d: any) => d.status !== 'active').length} inactive</span>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {digitalIds.map((d: any) => (
                <div key={d.id} className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  {/* Digital ID Card — same component as admin */}
                  <div className="p-4 flex justify-center bg-slate-50 border-b border-slate-100">
                    <DigitalIdCard

                    
                      digitalIdentity={toCardShape(d)




                      }
                      size="preview"
                      showQrCode={true}
                    />
                  </div>

                  {/* Meta info row */}
                  <div className="px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Status</span>
                      <StatusBadge status={d.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Role</span>
                      <span className="text-[12px] font-semibold text-[#0d2137] capitalize">
                        {(d.membership_type ?? d.residency_type ?? '').replace(/_/g, ' ')}
                      </span>
                    </div>
                    {d.issued_at && (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Issued</span>
                        <span className="text-[12px] text-slate-600">{d.issued_at}</span>
                      </div>
                    )}
                    {d.expires_at && (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Expires</span>
                        <span className={`text-[12px] font-semibold ${new Date(d.expires_at) < new Date() ? 'text-red-600' : 'text-slate-600'}`}>
                          {d.expires_at}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="px-4 pb-4 flex gap-2">
                    <button
                      onClick={() => navigate(`/la/property-portal/digital-ids/${d.id}`)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border border-[#1a56db] text-[#1a56db] text-[12px] font-bold rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <Eye size={13} /> View Full ID
                    </button>
                    <button
                      onClick={() => handlePrint(d)}
                      disabled={printing === d.id || d.status !== 'active'}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0d2137] text-white text-[12px] font-bold rounded-lg hover:bg-[#1a56db] transition-colors disabled:opacity-50"
                    >
                      {printing === d.id
                        ? <Loader2 size={13} className="animate-spin" />
                        : <Printer size={13} />}
                      Print
                    </button>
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
