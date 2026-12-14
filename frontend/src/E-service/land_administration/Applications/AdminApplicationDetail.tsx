
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, RefreshCcw, AlertTriangle, CheckCircle2,
  Clock, FileText, ExternalLink, User, Eye, EyeOff, X,
  ChevronRight, SkipForward, UserCheck,
} from 'lucide-react';
import {
  useAdminApplicationDetail,
  useTransitionApplication,
  useReviewDocument,
  useAddNote,
  useUpdateStep,
  useAssignApplication,
} from '../../../hooks/useAdminApplications';
import { useAdminUsers } from '../../../hooks/useAdminUsers';
import { PageHeader } from '../shared';
import type { AdminApplicationDocument, AdminApplicationStep } from '../../../api/adminApplications';

// ─── Status style map ─────────────────────────────────────────────────────────
const STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  draft:            { bg: '#f8fafc', color: '#475569', border: '#cbd5e1' },
  submitted:        { bg: '#eff6ff', color: '#1e40af', border: '#93c5fd' },
  in_progress:      { bg: '#fffbeb', color: '#92400e', border: '#fcd34d' },
  awaiting_citizen: { bg: '#fff7ed', color: '#9a3412', border: '#fdba74' },
  under_review:     { bg: '#f5f3ff', color: '#4c1d95', border: '#c4b5fd' },
  approved:         { bg: '#f0fdf4', color: '#14532d', border: '#86efac' },
  rejected:         { bg: '#fef2f2', color: '#7f1d1d', border: '#fca5a5' },
  cancelled:        { bg: '#f9fafb', color: '#6b7280', border: '#d1d5db' },
  closed:           { bg: '#f9fafb', color: '#6b7280', border: '#d1d5db' },
};

function StatusBadge({ value, label }: { value: string; label: string }) {
  const s = STATUS_STYLE[value] ?? STATUS_STYLE.draft;
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 text-[10px] font-bold border"
      style={{ background: s.bg, color: s.color, borderColor: s.border }}
      aria-label={`Status: ${label}`}
    >
      {label}
    </span>
  );
}

// ─── Transition modal ─────────────────────────────────────────────────────────
interface TransitionModalProps {
  applicationId: number;
  currentStatus: string;
  target: { value: string; label: string };
  onClose: () => void;
}

function TransitionModal({ applicationId, currentStatus, target, onClose }: TransitionModalProps) {
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const mutation = useTransitionApplication(applicationId);
  const isRejection = target.value === 'rejected';

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(
      { status: target.value, note: note || undefined, rejection_reason: reason || undefined },
      { onSuccess: onClose }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" role="dialog" aria-modal="true">
      <div className="bg-white border border-[#e2e8f0] shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
          <h2 className="text-[14px] font-bold text-[#0d2137]">Confirm Status Change</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={16} /></button>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 mb-4">
            <StatusBadge value={currentStatus} label={currentStatus.replace(/_/g, ' ')} />
            <span className="text-slate-400 text-[12px]">→</span>
            <StatusBadge value={target.value} label={target.label} />
          </div>
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label htmlFor="t-note" className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Note {isRejection && <span className="text-red-500">*</span>}
              </label>
              <textarea
                id="t-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required={isRejection}
                rows={3}
                placeholder="Add a note about this change..."
                className="w-full px-3 py-2 text-[12.5px] border border-[#e2e8f0] outline-none focus:border-[#1a56db] resize-none"
              />
            </div>
            {isRejection && (
              <div>
                <label htmlFor="t-reason" className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Rejection Reason (shown to citizen) <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="t-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  rows={3}
                  placeholder="Explain why this application is being rejected..."
                  className="w-full px-3 py-2 text-[12.5px] border border-[#e2e8f0] outline-none focus:border-[#1a56db] resize-none"
                />
              </div>
            )}
            <div className="flex items-center gap-2 pt-2">
              <button type="button" onClick={onClose}
                className="flex-1 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={mutation.isPending}
                className="flex-1 py-2 text-[12px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-60">
                {mutation.isPending ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Document review inline form ─────────────────────────────────────────────
const DOC_STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  pending:           { bg: '#f8fafc', color: '#475569', border: '#cbd5e1' },
  accepted:          { bg: '#f0fdf4', color: '#14532d', border: '#86efac' },
  rejected:          { bg: '#fef2f2', color: '#7f1d1d', border: '#fca5a5' },
  requires_reupload: { bg: '#fffbeb', color: '#92400e', border: '#fcd34d' },
};

function DocReviewForm({ doc, applicationId }: { doc: AdminApplicationDocument; applicationId: number }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('accepted');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const mutation = useReviewDocument(applicationId);
  const queryClient = useQueryClient();
  const s = DOC_STATUS_STYLE[doc.review_status.value] ?? DOC_STATUS_STYLE.pending;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Optimistic update — immediately update the document badge before server confirms
    const detailKey = ['admin-applications', 'detail', applicationId];
    const previousData = queryClient.getQueryData(detailKey);
    queryClient.setQueryData(detailKey, (old: any) => {
      if (!old) return old;
      return {
        ...old,
        steps: old.steps?.map((step: any) => ({
          ...step,
          documents: step.documents?.map((d: any) =>
            d.id === doc.id
              ? { ...d, review_status: { value: status, label: status.replace(/_/g, ' ') } }
              : d
          ),
        })),
      };
    });

    mutation.mutate(
      { documentId: doc.id, review_status: status, rejection_reason: status !== 'accepted' ? reason : undefined, review_note: note || undefined },
      {
        onSuccess: () => setOpen(false),
        onError: () => {
          // Revert optimistic update on error
          queryClient.setQueryData(detailKey, previousData);
        },
      }
    );
  };

  return (
    <div className="border border-[#f1f5f9] bg-[#f8fafc] p-3">
      <div className="flex items-start gap-3">
        <div className="w-7 h-7 bg-white border border-[#e2e8f0] flex items-center justify-center shrink-0">
          <FileText size={13} className="text-slate-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            <p className="text-[13px] font-semibold text-[#0d2137]">{doc.document.name}</p>
            <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold border"
              style={{ background: s.bg, color: s.color, borderColor: s.border }}>
              {doc.review_status.label}
            </span>
          </div>
          {doc.original_filename && <p className="text-[11px] text-slate-400 truncate">{doc.original_filename}</p>}
          <div className="flex items-center gap-3 mt-1.5">
            {doc.temporary_url && (
              <a href={doc.temporary_url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1a56db] hover:underline">
                <ExternalLink size={11} /> View file
              </a>
            )}
            <button type="button" onClick={() => setOpen(!open)}
              className="text-[11px] font-semibold text-slate-500 hover:text-[#1a56db] transition-colors">
              {open ? 'Cancel' : 'Review'}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <form onSubmit={onSubmit} className="mt-3 pt-3 border-t border-[#e2e8f0] space-y-3">
          <div>
            <label htmlFor={`rs-${doc.id}`} className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Decision</label>
            <select id={`rs-${doc.id}`} value={status} onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-[12px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db]">
              <option value="accepted">Accept</option>
              <option value="rejected">Reject</option>
              <option value="requires_reupload">Request Re-upload</option>
            </select>
          </div>
          {status !== 'accepted' && (
            <div>
              <label htmlFor={`rr-${doc.id}`} className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Reason (shown to citizen) *
              </label>
              <textarea id={`rr-${doc.id}`} value={reason} onChange={(e) => setReason(e.target.value)}
                required rows={2} placeholder="What needs to be corrected..."
                className="w-full px-3 py-2 text-[12px] border border-[#e2e8f0] outline-none focus:border-[#1a56db] resize-none" />
            </div>
          )}
          <div>
            <label htmlFor={`rn-${doc.id}`} className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Internal Note (optional)
            </label>
            <textarea id={`rn-${doc.id}`} value={note} onChange={(e) => setNote(e.target.value)}
              rows={2} placeholder="Internal notes not visible to citizen..."
              className="w-full px-3 py-2 text-[12px] border border-[#e2e8f0] outline-none focus:border-[#1a56db] resize-none" />
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(false)}
              className="px-4 py-1.5 text-[11px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={mutation.isPending}
              className="px-4 py-1.5 text-[11px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-60">
              {mutation.isPending ? 'Saving...' : 'Save Review'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ─── Step controls ────────────────────────────────────────────────────────────

const STEP_STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  pending:          { bg: '#f8fafc', color: '#475569', border: '#cbd5e1' },
  in_progress:      { bg: '#fffbeb', color: '#92400e', border: '#fcd34d' },
  awaiting_citizen: { bg: '#fff7ed', color: '#9a3412', border: '#fdba74' },
  completed:        { bg: '#f0fdf4', color: '#14532d', border: '#86efac' },
  rejected:         { bg: '#fef2f2', color: '#7f1d1d', border: '#fca5a5' },
  skipped:          { bg: '#f9fafb', color: '#6b7280', border: '#d1d5db' },
};

function StepControls({ step, applicationId }: { step: AdminApplicationStep; applicationId: number }) {
  const [showNote, setShowNote] = useState(false);
  const [officerNote, setOfficerNote] = useState(step.officer_note ?? '');
  const mutation = useUpdateStep(applicationId);

  const isTerminal = ['completed', 'rejected', 'skipped'].includes(step.status.value);

  const updateStep = (newStatus: string) => {
    mutation.mutate(
      { stepId: step.id, status: newStatus, officer_note: officerNote || undefined },
      { onSuccess: () => setShowNote(false) }
    );
  };

  if (isTerminal && step.status.value === 'completed') {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f0fdf4] border-t border-[#86efac]">
        <CheckCircle2 size={13} className="text-green-600" />
        <span className="text-[12px] font-semibold text-green-700">
          Step completed {step.completed_at ? `on ${new Date(step.completed_at).toLocaleDateString()}` : ''}
        </span>
        {step.completed_by && (
          <span className="text-[11px] text-green-600 ml-1">by {step.completed_by.name}</span>
        )}
      </div>
    );
  }

  return (
    <div className="border-t border-[#e2e8f0] bg-[#f8fafc]">
      {/* Officer note */}
      {showNote && (
        <div className="px-4 pt-3">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
            Officer Note (optional)
          </label>
          <textarea
            value={officerNote}
            onChange={(e) => setOfficerNote(e.target.value)}
            rows={2}
            placeholder="Add an internal note about this step..."
            className="w-full px-3 py-2 text-[12px] border border-[#e2e8f0] outline-none focus:border-[#1a56db] resize-none bg-white"
          />
        </div>
      )}

      <div className="flex items-center gap-2 px-4 py-2.5 flex-wrap">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Step Actions:</span>

        {/* Mark In Progress */}
        {step.status.value === 'pending' && (
          <button
            onClick={() => updateStep('in_progress')}
            disabled={mutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-60"
          >
            <ChevronRight size={12} /> Start Step
          </button>
        )}

        {/* Mark Complete */}
        {['pending', 'in_progress', 'awaiting_citizen'].includes(step.status.value) && (
          <button
            onClick={() => updateStep('completed')}
            disabled={mutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold border transition-colors disabled:opacity-60"
            style={{ background: '#f0fdf4', color: '#14532d', borderColor: '#86efac' }}
          >
            <CheckCircle2 size={12} /> Mark Complete
          </button>
        )}

        {/* Request documents from citizen */}
        {['in_progress', 'pending'].includes(step.status.value) && (
          <button
            onClick={() => updateStep('awaiting_citizen')}
            disabled={mutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold border transition-colors disabled:opacity-60"
            style={{ background: '#fff7ed', color: '#9a3412', borderColor: '#fdba74' }}
          >
            Request from Citizen
          </button>
        )}

        {/* Skip optional step */}
        {step.service_step.is_optional && !isTerminal && (
          <button
            onClick={() => updateStep('skipped')}
            disabled={mutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-500 border border-[#e2e8f0] hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            <SkipForward size={12} /> Skip
          </button>
        )}

        <button
          onClick={() => setShowNote(!showNote)}
          className="ml-auto text-[11px] font-semibold text-slate-400 hover:text-slate-600 transition-colors"
        >
          {showNote ? 'Hide note' : '+ Add note'}
        </button>
      </div>
    </div>
  );
}

// ─── Officer assignment (uses useAdminUsers hook — no direct API calls) ──────

function OfficerAssignPanel({ applicationId, currentOfficer }: { applicationId: number; currentOfficer: { id: number; name: string } | null }) {
  const [selectedUserId, setSelectedUserId] = useState<string>(currentOfficer?.id?.toString() ?? '');
  const assignMutation = useAssignApplication(applicationId);

  // Load officers via hook — no direct api.get() calls in components
  const { data: officers = [], isLoading: loadingOfficers } = useAdminUsers('superadmin');

  const handleAssign = () => {
    if (!selectedUserId) return;
    assignMutation.mutate(Number(selectedUserId));
  };

  return (
    <div className="space-y-2">
      <select
        value={selectedUserId}
        onChange={(e) => setSelectedUserId(e.target.value)}
        className="w-full px-3 py-2 text-[12px] bg-white border border-[#e2e8f0] outline-none focus:border-[#1a56db]"
      >
        <option value="">Select officer...</option>
        {loadingOfficers && <option disabled>Loading...</option>}
        {officers.map((o) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
      </select>
      <button
        onClick={handleAssign}
        disabled={!selectedUserId || assignMutation.isPending}
        className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50"
      >
        <UserCheck size={12} />
        {assignMutation.isPending ? 'Assigning...' : 'Assign Officer'}
      </button>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
type Tab = 'details' | 'steps' | 'timeline' | 'notes';

export default function AdminApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const applicationId = Number(id);

  const { data: application, isLoading, isError } = useAdminApplicationDetail(applicationId);
  const addNote = useAddNote(applicationId);

  const [activeTab, setActiveTab] = useState<Tab>('details');
  const [transitionTarget, setTransitionTarget] = useState<{ value: string; label: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteVisible, setNoteVisible] = useState(false);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addNote.mutate(
      { note: noteText, is_visible_to_citizen: noteVisible },
      { onSuccess: () => { setNoteText(''); setNoteVisible(false); } }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 140px)' }}>
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <RefreshCcw size={24} className="animate-spin text-[#1a56db]" />
          <p className="text-[13px] font-medium">Loading application...</p>
        </div>
      </div>
    );
  }

  if (isError || !application) {
    return (
      <div className="flex flex-col items-center justify-center gap-4" style={{ minHeight: 'calc(100vh - 140px)' }}>
        <div className="w-12 h-12 bg-red-50 border border-red-200 flex items-center justify-center">
          <AlertTriangle size={20} className="text-red-500" />
        </div>
        <p className="text-[14px] font-semibold text-slate-700">Application not found</p>
        <button onClick={() => navigate('/la/dashboard/applications')}
          className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold text-[#1a56db] border border-[#c5d6f0] hover:bg-[#eef3fb] transition-colors">
          <ArrowLeft size={12} /> Back to applications
        </button>
      </div>
    );
  }

  const allowedTransitions = application.status.allowed_transitions ?? [];
  const tabs: { id: Tab; label: string }[] = [
    { id: 'details',  label: 'Application Details' },
    { id: 'steps',    label: 'Steps & Documents' },
    { id: 'timeline', label: 'Status Timeline' },
    { id: 'notes',    label: `Notes (${application.notes.length})` },
  ];

  return (
    <div className="space-y-5 max-w-[1400px]">
      <PageHeader
        title={application.reference_no}
        subtitle={`${application.service.name} · ${application.citizen.name}`}
        actions={
          <button
            onClick={() => navigate('/la/dashboard/applications')}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-slate-600 bg-white border border-[#e2e8f0] hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={13} /> Back
          </button>
        }
      />

      {/* Transition modal */}
      {transitionTarget && (
        <TransitionModal
          applicationId={applicationId}
          currentStatus={application.status.value}
          target={transitionTarget}
          onClose={() => setTransitionTarget(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Sidebar ──────────────────────────────────────────────────────── */}
        <div className="space-y-4">
          {/* Info card */}
          <div className="bg-white border border-[#e2e8f0]">
            <div className="px-5 py-3.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Application Info</p>
            </div>
            <div className="px-5 py-4 space-y-3.5">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Reference</p>
                <p className="font-mono text-[13px] font-bold text-[#0d2137]">{application.reference_no}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Status</p>
                <StatusBadge value={application.status.value} label={application.status.label} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Service</p>
                <p className="text-[13px] font-semibold text-slate-700">{application.service.name}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Citizen</p>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-[#eef3fb] border border-[#c5d6f0] flex items-center justify-center shrink-0">
                    <User size={13} className="text-[#1a56db]" />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-slate-700">{application.citizen.name}</p>
                    <p className="text-[11px] text-slate-400">{application.citizen.email}</p>
                  </div>
                </div>
              </div>
              {/* Officer assignment */}
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Assigned Officer</p>
                {application.assigned_officer && (
                  <p className="text-[12px] font-semibold text-slate-600 mb-2">{application.assigned_officer.name}</p>
                )}
                {!application.status.value || !['approved', 'rejected', 'cancelled', 'closed'].includes(application.status.value) ? (
                  <OfficerAssignPanel
                    applicationId={applicationId}
                    currentOfficer={application.assigned_officer}
                  />
                ) : (
                  !application.assigned_officer && (
                    <p className="text-[12px] text-slate-400 italic">Unassigned</p>
                  )
                )}
              </div>
              {application.due_at && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Due Date</p>
                  <p className={`text-[13px] font-semibold flex items-center gap-1.5 ${application.is_overdue ? 'text-red-600' : 'text-slate-700'}`}>
                    <Clock size={13} />
                    {new Date(application.due_at).toLocaleDateString()}
                    {application.is_overdue && (
                      <span className="text-[9px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 border border-red-200">OVERDUE</span>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions card */}
          {allowedTransitions.length > 0 && (
            <div className="bg-white border border-[#e2e8f0]">
              <div className="px-5 py-3.5 border-b border-[#f1f5f9] bg-[#f8fafc]">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Actions</p>
              </div>
              <div className="px-5 py-4 space-y-2">
                {allowedTransitions.map((t) => {
                  const s = STATUS_STYLE[t.value] ?? STATUS_STYLE.draft;
                  return (
                    <button
                      key={t.value}
                      onClick={() => setTransitionTarget(t)}
                      className="w-full py-2 text-[12px] font-bold border transition-colors text-left px-3"
                      style={{ background: s.bg, color: s.color, borderColor: s.border }}
                    >
                      → {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Main content ──────────────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-[#e2e8f0]">
            {/* Tabs */}
            <div className="flex items-center border-b border-[#e2e8f0] overflow-x-auto bg-[#f8fafc]">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-3 text-[12px] font-semibold whitespace-nowrap border-b-2 transition-colors shrink-0 ${
                    activeTab === tab.id
                      ? 'border-[#1a56db] text-[#1a56db] bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {/* Tab 1: Application Details */}
              {activeTab === 'details' && (
                <div>
                  {application.field_values.length === 0 ? (
                    <p className="text-[13px] text-slate-400 italic">No intake fields for this service.</p>
                  ) : (
                    <dl className="divide-y divide-[#f1f5f9]">
                      {application.field_values.map((fv) => (
                        <div key={fv.id} className="flex flex-col sm:flex-row sm:gap-4 py-3">
                          <dt className="text-[11px] font-bold text-slate-400 uppercase tracking-wider sm:w-44 shrink-0 mb-0.5 sm:mb-0 sm:pt-0.5">
                            {fv.intake_field.label}
                          </dt>
                          <dd className="text-[13px] text-slate-700 flex-1">
                            {fv.temporary_url ? (
                              <a href={fv.temporary_url} target="_blank" rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[#1a56db] font-semibold hover:underline">
                                <ExternalLink size={13} />
                                {fv.original_filename ?? 'View file'}
                              </a>
                            ) : (
                              fv.value_text ?? <span className="text-slate-300 italic">—</span>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              )}

              {/* Tab 2: Steps & Documents */}
              {activeTab === 'steps' && (
                <div className="space-y-4">
                  {/* Step completion summary header */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#f1f5f9]">
                    <h3 className="text-[13px] font-bold text-slate-700 uppercase tracking-wider">Steps & Documents</h3>
                    <span className="text-[12px] font-semibold text-slate-500">
                      {application.steps.filter(s => s.status.value === 'completed').length} of {application.steps.length} steps completed
                    </span>
                  </div>
                  {application.steps.length === 0 && (
                    <p className="text-[13px] text-slate-400 italic">No steps defined for this service.</p>
                  )}
                  {application.steps.map((step, idx) => {
                    const stepStyle = STEP_STATUS_STYLE[step.status.value] ?? STEP_STATUS_STYLE.pending;
                    const isCurrentStep = step.status.value === 'in_progress' || step.status.value === 'awaiting_citizen';

                    // Merge: required doc definitions + uploaded docs
                    // Show a row for every required document, with upload status if available
                    const requiredDocs = step.service_step.required_documents ?? [];
                    const uploadedDocs = step.documents;

                    return (
                      <div key={step.id} className={`border ${isCurrentStep ? 'border-[#1a56db]' : 'border-[#e2e8f0]'}`}>
                        {/* Step header */}
                        <div className={`flex items-center justify-between px-4 py-3 border-b ${isCurrentStep ? 'bg-[#eff6ff] border-[#93c5fd]' : 'bg-[#f8fafc] border-[#e2e8f0]'}`}>
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 flex items-center justify-center text-[11px] font-bold border"
                              style={{ background: stepStyle.bg, color: stepStyle.color, borderColor: stepStyle.border }}>
                              {idx + 1}
                            </div>
                            <div>
                              <p className="text-[13px] font-bold text-[#0d2137]">{step.service_step.title}</p>
                              <p className="text-[10px] text-slate-400 uppercase tracking-wider">{step.service_step.step_type}</p>
                            </div>
                            {step.service_step.is_optional && (
                              <span className="text-[9px] font-bold text-slate-400 border border-slate-200 px-1.5 py-0.5 bg-white">OPTIONAL</span>
                            )}
                          </div>
                          <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold border"
                            style={{ background: stepStyle.bg, color: stepStyle.color, borderColor: stepStyle.border }}>
                            {step.status.label}
                          </span>
                        </div>

                        {/* Step instructions */}
                        {step.service_step.instructions && (
                          <div className="px-4 py-2.5 border-b border-[#f1f5f9]">
                            <p className="text-[12px] text-slate-500">{step.service_step.instructions}</p>
                          </div>
                        )}

                        {/* Documents section */}
                        <div className="p-3">
                          {requiredDocs.length > 0 ? (
                            // Show a row for each required document definition
                            <div className="space-y-2">
                              {requiredDocs.map((reqDoc) => {
                                // Find if a file was uploaded for this document
                                const uploaded = uploadedDocs.find((d) => d.document.id === reqDoc.document_id);
                                return uploaded ? (
                                  // Uploaded — show review form
                                  <DocReviewForm key={reqDoc.document_id} doc={uploaded} applicationId={applicationId} />
                                ) : (
                                  // Not yet uploaded — show placeholder
                                  <div key={reqDoc.document_id} className="border border-dashed border-[#e2e8f0] bg-[#f8fafc] p-3 flex items-center gap-3">
                                    <div className="w-7 h-7 bg-white border border-[#e2e8f0] flex items-center justify-center shrink-0">
                                      <FileText size={13} className="text-slate-300" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <p className="text-[13px] font-semibold text-slate-500">{reqDoc.name}</p>
                                        <span className="text-[9px] font-bold border px-1.5 py-0.5"
                                          style={reqDoc.is_required
                                            ? { background: '#fef2f2', color: '#7f1d1d', borderColor: '#fca5a5' }
                                            : { background: '#f9fafb', color: '#6b7280', borderColor: '#d1d5db' }
                                          }>
                                          {reqDoc.is_required ? 'REQUIRED' : 'OPTIONAL'}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-slate-400 mt-0.5">Not yet uploaded by citizen</p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : uploadedDocs.length > 0 ? (
                            // No defined requirements but docs were uploaded
                            <div className="space-y-2">
                              {uploadedDocs.map((doc) => (
                                <DocReviewForm key={doc.id} doc={doc} applicationId={applicationId} />
                              ))}
                            </div>
                          ) : (
                            <p className="text-[12px] text-slate-400 italic py-1">No documents required for this step.</p>
                          )}
                        </div>

                        {/* Step action controls */}
                        <StepControls step={step} applicationId={applicationId} />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Tab 3: Status Timeline */}
              {activeTab === 'timeline' && (
                <ol aria-label="Status history" className="space-y-0">
                  {[...application.status_logs].reverse().map((log, idx) => (
                    <li key={log.id} className="flex gap-3">
                      <div className="flex flex-col items-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-[#1a56db] mt-2 shrink-0" />
                        {idx < application.status_logs.length - 1 && (
                          <div className="w-px flex-1 bg-[#e2e8f0] my-1" />
                        )}
                      </div>
                      <div className="pb-4 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {log.old_status && (
                            <>
                              <StatusBadge value={log.old_status.value} label={log.old_status.label} />
                              <span className="text-slate-300 text-[11px]">→</span>
                            </>
                          )}
                          <StatusBadge value={log.new_status.value} label={log.new_status.label} />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {log.actor_name} · {new Date(log.created_at).toLocaleString()}
                        </p>
                        {log.note && <p className="text-[11px] text-slate-500 mt-0.5 italic">{log.note}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {/* Tab 4: Notes */}
              {activeTab === 'notes' && (
                <div className="space-y-5">
                  {/* Add note form */}
                  <form onSubmit={handleAddNote} className="space-y-3 pb-5 border-b border-[#f1f5f9]">
                    <div>
                      <label htmlFor="new-note" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Add Note
                      </label>
                      <textarea
                        id="new-note"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        rows={3}
                        placeholder="Write an internal note..."
                        className="w-full px-3 py-2 text-[12.5px] border border-[#e2e8f0] outline-none focus:border-[#1a56db] resize-none"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={noteVisible}
                          onChange={(e) => setNoteVisible(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#1a56db]"
                        />
                        <span className="text-[12px] font-semibold text-slate-600 flex items-center gap-1">
                          {noteVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                          Visible to citizen
                        </span>
                      </label>
                      <button
                        type="submit"
                        disabled={addNote.isPending || !noteText.trim()}
                        className="px-5 py-2 text-[12px] font-bold text-white bg-[#1a56db] border border-[#1648c0] hover:bg-[#1648c0] transition-colors disabled:opacity-50"
                      >
                        {addNote.isPending ? 'Adding...' : 'Add Note'}
                      </button>
                    </div>
                  </form>

                  {/* Notes list */}
                  {application.notes.length === 0 ? (
                    <p className="text-[13px] text-slate-400 italic text-center py-6">No notes yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {application.notes.map((note) => (
                        <div key={note.id} className={`border p-4 ${
                          note.is_visible_to_citizen
                            ? 'bg-[#eff6ff] border-[#93c5fd]'
                            : 'bg-[#f8fafc] border-[#e2e8f0]'
                        }`}>
                          <p className="text-[13px] text-slate-700 leading-relaxed">{note.note}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <p className="text-[11px] text-slate-400">
                              {note.created_by.name} · {new Date(note.created_at).toLocaleString()}
                            </p>
                            {note.is_visible_to_citizen && (
                              <span className="text-[10px] font-bold text-[#1e40af] bg-[#eff6ff] border border-[#93c5fd] px-1.5 py-0.5 flex items-center gap-1">
                                <Eye size={9} /> Citizen visible
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
