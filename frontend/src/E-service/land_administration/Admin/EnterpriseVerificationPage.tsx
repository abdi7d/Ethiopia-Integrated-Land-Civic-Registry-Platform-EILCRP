import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { enterpriseApi } from '../../../api/enterprises';
import type { Enterprise } from '../../../api/enterprises';
import Breadcrumb from '../../../components/common/Breadcrumb';
import WorldMapBackgroundSVG from '../../../components/common/WorldMapBackgroundSVG';
import { queryKeys } from '../../../lib/queryKeys';
import { EnterpriseError, EnterpriseLoading, EnterprisePagination, EnterpriseStatusBadge } from './EnterpriseUi';
import {
  getCurrentEnterpriseDocuments,
  getEnterpriseDocumentTypeLabel,
  getRequiredEnterpriseDocumentTypes,
} from './enterpriseDocuments';
import { getEnterpriseErrorMessage } from './enterpriseErrorMessage';

const checks = [
  ['documents', 'Supporting documents reviewed'],
  ['legal_information', 'Legal information verified'],
  ['representatives', 'Representative information verified'],
] as const;

interface VerificationReview {
  checklist: Record<string, boolean>;
  remarks: string;
  rejectionReason: string;
}

const emptyReview: VerificationReview = { checklist: {}, remarks: '', rejectionReason: '' };

export default function EnterpriseVerificationPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Record<number, VerificationReview>>({});
  const queryClient = useQueryClient();
  const queue = useQuery({
    queryKey: queryKeys.enterprises.verification(page),
    queryFn: () => enterpriseApi.verificationQueue(page),
  });
  const selected: Enterprise | undefined = queue.data?.data.find((item) => item.id === selectedId) ?? queue.data?.data[0];
  const review = selected ? reviews[selected.id] ?? emptyReview : emptyReview;
  const currentDocuments = getCurrentEnterpriseDocuments(selected?.documents);
  const requiredDocumentTypes = selected ? getRequiredEnterpriseDocumentTypes(selected) : [];
  const currentDocumentIds = new Set(currentDocuments.map((document) => document.id));
  const updateReview = (changes: Partial<VerificationReview>) => {
    if (!selected) return;
    setReviews((current) => ({ ...current, [selected.id]: { ...(current[selected.id] ?? emptyReview), ...changes } }));
  };

  const decisionMutation = useMutation({
    mutationFn: ({ enterpriseId, decision, currentReview }: { enterpriseId: number; decision: 'approve' | 'reject'; currentReview: VerificationReview }) => enterpriseApi.decide(enterpriseId, {
      decision,
      remarks: currentReview.remarks || undefined,
      rejection_reason: decision === 'reject' ? currentReview.rejectionReason : undefined,
      checklist: decision === 'approve' ? currentReview.checklist : undefined,
    }),
    onSuccess: async (_result, { decision }) => {
      toast.success(decision === 'approve' ? 'Enterprise verification approved.' : 'Enterprise application rejected.');
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.all });
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Verification decision could not be saved.')),
  });
  const documentReviewMutation = useMutation({
    mutationFn: ({ enterpriseId, documentId }: { enterpriseId: number; documentId: number }) => enterpriseApi.reviewDocument(enterpriseId, documentId, 'accepted'),
    onSuccess: async (_result, { enterpriseId }) => {
      toast.success('Document accepted.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.verification(page) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.enterprises.detail(enterpriseId) }),
      ]);
    },
    onError: (error) => toast.error(getEnterpriseErrorMessage(error, 'Document could not be accepted.')),
  });

  if (queue.isLoading) return <EnterpriseLoading label="Loading the verification queue..." />;
  if (queue.isError || !queue.data) return <EnterpriseError onRetry={() => void queue.refetch()} />;

  return (
    <div className="w-full max-w-full space-y-0 pb-8">
      <Breadcrumb
        items={[
          { label: 'Enterprise Dashboard', onClick: () => navigate('/la/dashboard/enterprises') },
          { label: 'Enterprise Verification', isLast: true },
        ]}
        onBack={() => navigate('/la/dashboard/enterprises')}
        canBack
      />

      <div className="w-full shadow-sm rounded-none">
        <div className="relative w-full bg-app-dark text-white p-5 select-none overflow-hidden rounded-none">
          <WorldMapBackgroundSVG maskId="enterprise-verification-map-mask" patternId="enterprise-verification-hex-dots" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[22px] font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                <Building2 size={24} className="text-app-light" />
                <span>Enterprise Verification</span>
              </h1>
              <p className="text-[11.5px] text-app-light/90 font-medium leading-relaxed">
                Review submitted applications, supporting evidence, and legal information before deciding.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-white px-2.5 py-1 border border-white/20 bg-black/20 shrink-0">
                {(queue.data?.meta.total ?? '—')} Pending Applications
              </span>
            </div>
          </div>
        </div>

        <div className="w-full bg-slate-100 text-app-dark px-5 py-1 flex flex-wrap items-center divide-x divide-app-muted/30 overflow-x-auto no-scrollbar border-b border-app-muted/30">
          <div className="pr-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">PENDING APPLICATIONS</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{queue.data?.meta.total ?? '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">CURRENT PAGE</p>
            <p className="text-[12px] font-black leading-tight text-app-dark">{queue.data ? `${queue.data.meta.current_page} / ${queue.data.meta.last_page}` : '—'}</p>
          </div>
          <div className="px-5 py-2 shrink-0">
            <p className="text-[9px] font-black text-app-muted uppercase tracking-wider leading-none mb-0.5">QUEUE STATUS</p>
            <p className="text-[12px] font-black leading-tight text-app-accent">Awaiting review</p>
          </div>
        </div>
      </div>

      <div className="pt-3">
      {queue.data.data.length === 0 ? (
        <div className="border border-app-muted/30 bg-white px-4 py-12 text-center">
          <CheckCircle2 size={26} className="mx-auto mb-2 text-emerald-600" />
          <p className="text-sm font-bold text-app-dark">Verification queue is clear</p>
          <p className="mt-1 text-xs text-app-muted">New submissions will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.5fr)]">
          <section className="overflow-hidden border border-app-muted/30 bg-white">
            <h2 className="border-b border-app-muted/20 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-app-dark">Pending applications ({queue.data.meta.total})</h2>
            <div className="divide-y divide-slate-100">
              {queue.data.data.map((enterprise) => (
                <button type="button" key={enterprise.id} onClick={() => setSelectedId(enterprise.id)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${selected?.id === enterprise.id ? 'border-l-2 border-app-accent bg-blue-50/40' : ''}`}>
                  <span className="block text-xs font-bold text-app-dark">{enterprise.name}</span>
                  <span className="mt-1 block text-[10px] text-app-muted">{enterprise.enterprise_number} | {enterprise.jurisdiction?.name ?? 'Jurisdiction unavailable'}</span>
                  <span className="mt-2 block text-[9px] text-app-muted">Submitted {enterprise.submitted_at ? new Date(enterprise.submitted_at).toLocaleDateString() : 'date unavailable'}</span>
                </button>
              ))}
            </div>
            <EnterprisePagination page={queue.data.meta.current_page} lastPage={queue.data.meta.last_page} onChange={setPage} />
          </section>

          {selected && <section className="space-y-4 border border-app-muted/30 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-app-muted/20 pb-3">
              <div><h2 className="text-sm font-black text-app-dark">{selected.name}</h2><p className="mt-1 text-[10px] text-app-muted">{selected.enterprise_number} | {selected.jurisdiction?.name ?? 'Jurisdiction unavailable'}</p></div>
              <EnterpriseStatusBadge status={selected.status} />
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div><span className="text-[9px] font-bold uppercase text-app-muted">License / registration</span><p className="mt-1 text-app-dark">{selected.business_license_number || selected.registration_number || 'Not provided'}</p></div>
              <div><span className="text-[9px] font-bold uppercase text-app-muted">TIN</span><p className="mt-1 text-app-dark">{selected.tax_identification_number || 'Not provided'}</p></div>
              <div><span className="text-[9px] font-bold uppercase text-app-muted">Legal entity / status</span><p className="mt-1 text-app-dark">{[selected.legal_entity_type, selected.legal_status].filter(Boolean).join(' / ') || 'Not provided'}</p></div>
              <div><span className="text-[9px] font-bold uppercase text-app-muted">Representative</span><p className="mt-1 text-app-dark">{selected.representatives?.filter((item) => item.is_active).map((item) => item.name).join(', ') || 'No active representative'}</p></div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link to={`/la/dashboard/enterprises/registry/${selected.id}`} className="border border-app-muted/30 px-3 py-2 text-[10px] font-bold text-app-dark">Open full profile</Link>
            </div>

            <section className="space-y-2 border-t border-app-muted/20 pt-4">
              <h3 className="text-[10px] font-black uppercase tracking-wide text-app-dark">Supporting documents</h3>
              {!selected.documents?.length ? (
                <p className="text-xs text-app-muted">No supporting documents uploaded.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {selected.documents.map((document) => (
                    <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div>
                        <p className="text-xs font-semibold text-app-dark">{document.original_name}</p>
                        <p className="text-[10px] text-app-muted">{getEnterpriseDocumentTypeLabel(document.document_type)} · {document.status} · {currentDocumentIds.has(document.id) ? 'current' : 'superseded'}</p>
                        {document.review_remarks && <p className="text-[10px] text-red-700">Remarks: {document.review_remarks}</p>}
                      </div>
                      {currentDocumentIds.has(document.id) && document.status !== 'accepted' && (
                        <button
                          type="button"
                          disabled={documentReviewMutation.isPending}
                          onClick={() => documentReviewMutation.mutate({ enterpriseId: selected.id, documentId: document.id })}
                          className="border border-emerald-300 px-2 py-1 text-[9px] font-bold text-emerald-800 disabled:opacity-40"
                        >
                          Accept
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <div className="border-t border-slate-100 pt-2">
                <p className="text-[9px] font-bold uppercase text-slate-600">Approval-required documents</p>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {requiredDocumentTypes.map((type) => {
                    const document = currentDocuments.find((item) => item.document_type === type);
                    return <li key={type} className="text-[10px] text-app-muted">{getEnterpriseDocumentTypeLabel(type)}: {document?.status ?? 'missing'}</li>;
                  })}
                </ul>
              </div>
              <p className="text-[10px] text-app-muted">Approval requires every current supporting document to be accepted. Upload or download files from the full profile.</p>
            </section>

            <fieldset className="space-y-2 border-t border-app-muted/20 pt-4">
              <legend className="text-[10px] font-black uppercase tracking-wide text-app-dark">Verification checklist</legend>
              {checks.map(([key, label]) => <label key={key} className="flex items-start gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={Boolean(review.checklist[key])} onChange={(event) => updateReview({ checklist: { ...review.checklist, [key]: event.target.checked } })} className="mt-0.5" />
                <span>{label}</span>
              </label>)}
            </fieldset>

            <label className="block text-[10px] font-bold text-slate-600">Verification remarks
              <textarea value={review.remarks} onChange={(event) => updateReview({ remarks: event.target.value })} rows={3} maxLength={4000} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs outline-none focus:border-app-accent" />
            </label>
            <label className="block text-[10px] font-bold text-slate-600">Rejection reason (required to reject)
              <textarea value={review.rejectionReason} onChange={(event) => updateReview({ rejectionReason: event.target.value })} rows={2} maxLength={2000} className="mt-1 w-full border border-app-muted/30 px-3 py-2 text-xs outline-none focus:border-app-accent" />
            </label>

            <div className="flex flex-wrap justify-end gap-2 border-t border-app-muted/20 pt-4">
              <button type="button" disabled={!review.rejectionReason.trim() || decisionMutation.isPending} onClick={() => decisionMutation.mutate({ enterpriseId: selected.id, decision: 'reject', currentReview: review })} className="inline-flex items-center gap-2 border border-red-300 px-4 py-2 text-xs font-bold text-red-800 disabled:opacity-40"><XCircle size={14} /> Reject</button>
              <button type="button" disabled={!checks.every(([key]) => review.checklist[key]) || decisionMutation.isPending} onClick={() => decisionMutation.mutate({ enterpriseId: selected.id, decision: 'approve', currentReview: review })} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"><CheckCircle2 size={14} /> Approve</button>
            </div>
          </section>}
        </div>
      )}
      </div>
    </div>
  );
}
