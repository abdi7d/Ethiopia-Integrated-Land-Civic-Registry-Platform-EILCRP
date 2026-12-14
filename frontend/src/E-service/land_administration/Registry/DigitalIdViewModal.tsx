/**
 * DigitalIdViewModal — Full Digital ID Card Preview Modal
 *
 * Fetches real preview data from /admin/digital-identities/{id}/preview
 * and renders the full DigitalIdCard with QR code inside a cyber-styled modal.
 * Also supports revoke and print actions.
 */
import { useState } from 'react';
import {
  X, QrCode, ShieldCheck, ShieldAlert, Printer, RefreshCw,
  Download, AlertCircle, Loader2, ExternalLink, Copy, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../../api';
import DigitalIdCard from '../PropertyRegistration/shared/DigitalIdCard';
import type { Property360DigitalId } from '../../../hooks/useProperty360';

interface DigitalIdViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  digitalId: Property360DigitalId | null;
  propertyId: number;
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
    s === 'revoked' ? 'bg-app-accent/10 text-app-accent border-app-accent/30' :
    s === 'expired' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
    'bg-slate-500/10 text-slate-400 border-slate-500/30';
  return (
    <span className={`text-[9.5px] font-black px-2.5 py-0.5 border uppercase tracking-wider ${cls}`}>
      ● {status}
    </span>
  );
}

export default function DigitalIdViewModal({
  isOpen,
  onClose,
  digitalId,
  propertyId,
}: DigitalIdViewModalProps) {
  const queryClient = useQueryClient();
  const [copiedId, setCopiedId] = useState(false);

  // Fetch full preview data from backend
  const { data: previewData, isLoading, error } = useQuery({
    queryKey: ['digital-id-preview', digitalId?.id],
    queryFn: async () => {
      const { data } = await api.get(`/admin/digital-identities/${digitalId!.id}/preview`);
      return data;
    },
    enabled: isOpen && !!digitalId?.id,
    staleTime: 30_000,
  });

  // Revoke mutation
  const revokeMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/admin/digital-identities/${digitalId!.id}/revoke`);
      return data;
    },
    onSuccess: () => {
      toast.success('Digital ID revoked successfully');
      queryClient.invalidateQueries({ queryKey: ['property-360', propertyId] });
      queryClient.invalidateQueries({ queryKey: ['digital-id-preview', digitalId?.id] });
      onClose();
    },
    onError: () => toast.error('Failed to revoke digital ID'),
  });

  const handlePrint = async () => {
    if (!digitalId?.id) return;
    try {
      const res = await api.get(`/admin/digital-identities/${digitalId.id}/print-template`, {
        responseType: 'text',
      });
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(res.data);
        printWindow.document.close();
      }
    } catch {
      toast.error('Failed to load print template');
    }
  };

  const handleCopyId = () => {
    if (!digitalId?.resident_id_number) return;
    navigator.clipboard.writeText(digitalId.resident_id_number);
    setCopiedId(true);
    toast.success('Resident ID number copied');
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Build card data from preview response or fallback to digitalId data
  const cardData = previewData ? {
    id: String(digitalId?.id ?? ''),
    resident_id_number: previewData.resident_id_number || digitalId?.resident_id_number || '—',
    template_code: previewData.template_code,
    digital_id_type: digitalId?.digital_id_type,
    person: previewData.person,
    issued_at: previewData.issued_at,
    expires_at: previewData.expires_at,
    qr_image_url: previewData.qr_image_url,
    jurisdiction_name: previewData.jurisdiction_name,
  } : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="bg-app-dark border border-app-muted/30 w-full max-w-2xl pointer-events-auto shadow-2xl rounded-none flex flex-col max-h-[90vh] overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-app-muted/20 shrink-0">
                <div className="flex items-center gap-3">
                  <QrCode size={18} className="text-app-accent" />
                  <div>
                    <h2 className="text-[13px] font-black uppercase tracking-wider text-white">
                      Digital Identity Credential
                    </h2>
                    <p className="text-[10px] text-app-muted font-mono">
                      {digitalId?.resident_id_number || 'Loading...'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {digitalId?.status && <StatusPill status={digitalId.status} />}
                  <button
                    onClick={onClose}
                    className="p-1.5 hover:bg-white/10 text-app-muted hover:text-white transition-colors cursor-pointer ml-1"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto no-scrollbar">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <Loader2 size={32} className="text-app-accent animate-spin" />
                    <p className="text-[11px] text-app-muted font-black uppercase tracking-widest">
                      Loading credential data...
                    </p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <AlertCircle size={32} className="text-app-accent" />
                    <p className="text-[12px] text-app-muted font-semibold">Failed to load credential details</p>
                  </div>
                ) : (
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

                    {/* ── Left: ID Card Preview ── */}
                    <div className="flex flex-col items-center gap-4">
                      <p className="text-[10px] font-black uppercase tracking-widest text-app-muted self-start">
                        ID Card Preview
                      </p>
                      <div className="p-4 bg-white/5 border border-app-muted/20 flex items-center justify-center">
                        {cardData ? (
                          <DigitalIdCard
                            digitalIdentity={cardData as any}
                            size="preview"
                            showQrCode
                          />
                        ) : (
                          <div className="w-[280px] h-[200px] bg-white/5 border border-dashed border-app-muted/30 flex items-center justify-center">
                            <QrCode size={40} className="text-app-muted/30" />
                          </div>
                        )}
                      </div>

                      {/* QR Code section */}
                      {previewData?.qr_image_url ? (
                        <div className="w-full space-y-2">
                          <p className="text-[10px] font-black uppercase tracking-widest text-app-muted">QR Code</p>
                          <div className="flex items-start gap-3">
                            <div className="relative shrink-0">
                              <div className="absolute -top-1 -left-1 w-3 h-3 border-t border-l border-app-accent" />
                              <div className="absolute -top-1 -right-1 w-3 h-3 border-t border-r border-app-accent" />
                              <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b border-l border-app-accent" />
                              <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b border-r border-app-accent" />
                              <img
                                src={previewData.qr_image_url}
                                alt="Digital ID QR Code"
                                className="w-24 h-24 object-contain bg-white p-1.5"
                              />
                            </div>
                            <div className="space-y-1.5 flex-1">
                              <p className="text-[10px] text-app-muted font-semibold">
                                Scan to verify this digital identity credential online.
                              </p>
                              <a
                                href={previewData.qr_image_url}
                                download={`ID-QR-${digitalId?.resident_id_number}.png`}
                                className="flex items-center gap-1.5 text-[10px] font-black text-amber-400 hover:text-amber-300 uppercase tracking-wider transition-colors"
                              >
                                <Download size={11} /> Download QR
                              </a>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full p-3 border border-dashed border-app-muted/25 text-center">
                          <QrCode size={20} className="text-app-muted/40 mx-auto mb-1" />
                          <p className="text-[10px] text-app-muted font-semibold">No QR image generated</p>
                        </div>
                      )}
                    </div>

                    {/* ── Right: Credential Details ── */}
                    <div className="space-y-4">
                      <p className="text-[10px] font-black uppercase tracking-widest text-app-muted">
                        Credential Details
                      </p>

                      {/* Resident ID */}
                      <div className="space-y-1.5">
                        <p className="text-[9.5px] font-black text-app-muted uppercase tracking-wider">Resident ID Number</p>
                        <div className="flex items-center gap-2 bg-white/5 border border-app-muted/20 px-3 py-2">
                          <span className="font-mono font-black text-[13px] text-white flex-1">
                            {digitalId?.resident_id_number}
                          </span>
                          <button
                            onClick={handleCopyId}
                            className="p-1 hover:bg-white/10 text-app-muted hover:text-white cursor-pointer transition-colors"
                          >
                            {copiedId ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </div>

                      {/* Details grid */}
                      <div className="space-y-0">
                        {[
                          { label: 'Holder Name', value: digitalId?.person?.full_name || previewData?.person?.full_name || '—' },
                          { label: 'ID Type', value: (digitalId?.digital_id_type || '—').replace(/_/g, ' ') },
                          { label: 'Status', value: digitalId?.status || '—' },
                          { label: 'Issued', value: previewData?.issued_at || digitalId?.issued_at || '—' },
                          { label: 'Expires', value: previewData?.expires_at || digitalId?.expires_at || '—' },
                          { label: 'Jurisdiction', value: previewData?.jurisdiction_name || 'Gelan City Administration' },
                          { label: 'Property Code', value: previewData?.property?.full_code || '—' },
                          { label: 'Property Type', value: previewData?.property?.property_type || '—' },
                        ].map(({ label, value }) => (
                          <div
                            key={label}
                            className="flex items-center justify-between py-2 border-b border-app-muted/10 last:border-0"
                          >
                            <span className="text-[10px] font-black uppercase tracking-wider text-app-muted">{label}</span>
                            <span className="text-[11.5px] font-bold text-white capitalize max-w-[180px] text-right truncate">{value}</span>
                          </div>
                        ))}
                      </div>

                      {/* Security badges */}
                      <div className="pt-2 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={13} className="text-emerald-400" />
                          <span className="text-[10px] text-app-muted font-semibold">Cryptographically sealed & verified</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={13} className="text-emerald-400" />
                          <span className="text-[10px] text-app-muted font-semibold">Registered under Sovereign Land Registry</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="px-5 py-4 border-t border-app-muted/20 flex items-center gap-2.5 shrink-0 flex-wrap">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-app-dark hover:bg-app-dark border border-app-muted/30 text-white font-black text-[10.5px] uppercase tracking-wider cursor-pointer transition-colors"
                >
                  <Printer size={13} /> Print ID Card
                </button>

                {digitalId?.status?.toLowerCase() === 'active' && (
                  <button
                    onClick={() => revokeMutation.mutate()}
                    disabled={revokeMutation.isPending}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-app-accent/10 hover:bg-app-accent/20 border border-app-accent/30 text-app-accent font-black text-[10.5px] uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <ShieldAlert size={13} />
                    {revokeMutation.isPending ? 'Revoking...' : 'Revoke Credential'}
                  </button>
                )}

                <button
                  onClick={onClose}
                  className="ml-auto flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-app-muted/20 text-app-muted font-black text-[10.5px] uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
