import { useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { AxiosError } from 'axios';
import {
  ArrowLeft, AlertCircle, CheckCircle2, Lock, Clock, FileText,
  Upload, ChevronDown, ChevronUp, Download,
  Calendar, Phone, MapPin,
} from 'lucide-react';
import { useApplicationDetail, useReuploadDocument, useUploadStepDocument } from '../../hooks/useApplications';
import { ApplicationStatusBadge } from '../../components/ApplicationStatusBadge';
import { COLORS, SHADOWS } from '../../styles/theme';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(s: string | null | undefined) {
  if (!s) return '—';
  return new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function fmtSize(bytes: number | null) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Card wrapper ─────────────────────────────────────────────────────────────

function Card({ title, action, children, className = '' }: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white overflow-hidden ${className}`}
      style={{ border: `1px solid ${COLORS.slate200}`, boxShadow: SHADOWS.sm, borderRadius: 0 }}
    >
      {title && (
        <div
          className="flex items-center justify-between px-5 py-3"
          style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}
        >
          <h2
            className="text-[10.5px] font-bold uppercase tracking-widest"
            style={{ color: COLORS.slate500 }}
          >
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function SkeletonBlock({ h, w }: { h: number; w?: string }) {
  return (
    <div
      className="animate-pulse"
      style={{ height: h, width: w ?? '100%', background: COLORS.slate100 }}
    />
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-5 max-w-[1100px]">
      {/* Back link */}
      <SkeletonBlock h={14} w="120px" />

      {/* Header card */}
      <div style={{ border: `1px solid ${COLORS.slate200}`, background: '#fff' }}>
        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1.5">
              <SkeletonBlock h={10} w="80px" />
              <SkeletonBlock h={14} w="180px" />
            </div>
            <SkeletonBlock h={22} w="90px" />
          </div>
          <SkeletonBlock h={26} w="60%" />
          <div className="flex gap-4">
            <SkeletonBlock h={12} w="140px" />
            <SkeletonBlock h={12} w="120px" />
          </div>
        </div>
      </div>

      {/* Two-column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left */}
        <div className="lg:col-span-2 space-y-5">
          {/* Steps card */}
          <div style={{ border: `1px solid ${COLORS.slate200}`, background: '#fff' }}>
            <div className="px-5 py-3" style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}>
              <SkeletonBlock h={10} w="130px" />
            </div>
            <div className="p-5 space-y-2.5">
              {[1, 2, 3].map(i => (
                <div key={i} style={{ border: `1px solid ${COLORS.slate200}` }}>
                  <div className="px-4 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div style={{ width: 18, height: 18, background: COLORS.slate100 }} />
                      <div className="space-y-1.5">
                        <SkeletonBlock h={13} w={i === 1 ? '160px' : i === 2 ? '130px' : '150px'} />
                        {i === 1 && <SkeletonBlock h={10} w="100px" />}
                      </div>
                    </div>
                    <SkeletonBlock h={14} w="14px" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Docs card */}
          <div style={{ border: `1px solid ${COLORS.slate200}`, background: '#fff' }}>
            <div className="px-5 py-3" style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}>
              <SkeletonBlock h={10} w="160px" />
            </div>
            <div className="p-4 space-y-2">
              {[1, 2].map(i => (
                <div key={i} className="flex items-center gap-3 p-3" style={{ border: `1px solid ${COLORS.slate100}` }}>
                  <div style={{ width: 36, height: 36, background: COLORS.slate100, flexShrink: 0 }} />
                  <div className="flex-1 space-y-1.5">
                    <SkeletonBlock h={13} w="55%" />
                    <SkeletonBlock h={10} w="40%" />
                  </div>
                  <SkeletonBlock h={28} w="80px" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Summary card */}
          <div style={{ border: `1px solid ${COLORS.slate200}`, background: '#fff' }}>
            <div className="px-5 py-3" style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}>
              <SkeletonBlock h={10} w="140px" />
            </div>
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center justify-between" style={{ borderTop: i > 1 ? `1px solid ${COLORS.slate100}` : undefined, paddingTop: i > 1 ? '0.75rem' : undefined }}>
                  <SkeletonBlock h={11} w="70px" />
                  <SkeletonBlock h={11} w="90px" />
                </div>
              ))}
            </div>
          </div>

          {/* Progress stepper card */}
          <div style={{ border: `1px solid ${COLORS.slate200}`, background: '#fff' }}>
            <div className="px-5 py-3" style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}>
              <SkeletonBlock h={10} w="150px" />
            </div>
            <div className="p-4 space-y-0">
              {[1, 2, 3].map((i, idx) => (
                <div key={i} className="flex gap-3">
                  <div className="flex flex-col items-center shrink-0">
                    <div style={{ width: 16, height: 16, background: COLORS.slate100, marginTop: 2 }} />
                    {idx < 2 && <div style={{ width: 1, height: 32, background: COLORS.slate200, margin: '4px 0' }} />}
                  </div>
                  <div className="pb-4 space-y-1.5">
                    <SkeletonBlock h={13} w={i === 1 ? '120px' : i === 2 ? '100px' : '110px'} />
                    <SkeletonBlock h={10} w="70px" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Communications card */}
          <div style={{ border: `1px solid ${COLORS.slate200}`, background: '#fff' }}>
            <div className="px-5 py-3" style={{ borderBottom: `1px solid ${COLORS.slate100}`, background: COLORS.slate50 }}>
              <SkeletonBlock h={10} w="120px" />
            </div>
            <div className="p-4">
              <SkeletonBlock h={12} w="80%" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Access denied ────────────────────────────────────────────────────────────

function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div
        className="w-14 h-14 flex items-center justify-center mb-5"
        style={{ background: COLORS.slate100, border: `1px solid ${COLORS.slate200}` }}
      >
        <Lock size={24} style={{ color: COLORS.slate400 }} />
      </div>
      <h2 className="text-[17px] font-bold mb-2" style={{ color: COLORS.navy }}>Access Denied</h2>
      <p className="text-[13px] mb-6 max-w-sm" style={{ color: COLORS.slate500 }}>
        You don't have permission to view this application.
      </p>
      <Link
        to="/dashboard/applications"
        className="inline-flex items-center gap-2 px-4 py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90"
        style={{ background: COLORS.navy, borderRadius: 0 }}
      >
        <ArrowLeft size={13} /> Back to My Applications
      </Link>
    </div>
  );
}

// ─── Status History ───────────────────────────────────────────────────────────

const DOT_COLORS: Record<string, string> = {
  submitted:        '#3b82f6',
  in_progress:      '#f59e0b',
  awaiting_citizen: '#f59e0b',
  under_review:     '#8b5cf6',
  approved:         '#10b981',
  rejected:         '#ef4444',
  cancelled:        '#94a3b8',
  closed:           '#94a3b8',
};

function StatusHistory({ logs: rawLogs }: { logs: import('../../api/applications').ApplicationStatusLog[] }) {
  const [open, setOpen] = useState(true);
  const logs = [...rawLogs].reverse();
  const PREVIEW = 3;

  return (
    <Card
      title={`Status History (${logs.length})`}
      action={
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-1.5 text-[11.5px] font-semibold transition-colors"
          style={{ color: COLORS.slate500 }}
        >
          {open
            ? <><ChevronUp size={14} /> Collapse</>
            : <><ChevronDown size={14} /> Expand</>
          }
        </button>
      }
    >
      {open ? (
        <div className="p-4">
          <ol className="relative">
            {logs.map((log, idx, arr) => {
              const isLast  = idx === arr.length - 1;
              const isFirst = idx === 0;
              const dotColor = DOT_COLORS[log.new_status.value] ?? COLORS.slate400;
              return (
                <li key={log.id} className="flex gap-4 relative">
                  {!isLast && (
                    <div className="absolute left-[7px] top-[22px] bottom-0 w-px"
                      style={{ background: COLORS.slate200 }} />
                  )}
                  <div className="shrink-0 mt-1 z-10">
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white"
                      style={{ background: dotColor, boxShadow: `0 0 0 2px ${dotColor}30` }} />
                  </div>
                  <div className="flex-1" style={{ paddingBottom: isLast ? 0 : '1.25rem' }}>
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                      <div>
                        <p className="text-[13px] font-semibold" style={{ color: COLORS.navy }}>
                          {log.old_status
                            ? `Status changed to ${log.new_status.label}`
                            : `Application ${log.new_status.label}`}
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: COLORS.slate400 }}>
                          by{' '}
                          <span className="font-medium" style={{ color: COLORS.slate600 }}>
                            {log.actor_name}
                          </span>
                          {' · '}
                          {new Date(log.created_at).toLocaleString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <ApplicationStatusBadge
                        status={log.new_status.value}
                        label={log.new_status.label}
                        className="text-[10px] shrink-0"
                      />
                    </div>
                    {log.note && (
                      <div className="mt-2 p-2.5 text-[12px]"
                        style={{ background: COLORS.slate50, border: `1px solid ${COLORS.slate200}`, color: COLORS.slate600, borderRadius: 0 }}>
                        {log.note}
                      </div>
                    )}
                    {isFirst && (
                      <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5"
                        style={{ background: `${dotColor}15`, color: dotColor }}>
                        Current Status
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <div className="px-4 py-3 flex flex-wrap items-center gap-2">
          {logs.slice(0, PREVIEW).map((log, i) => (
            <div key={log.id} className="flex items-center gap-1.5">
              {i > 0 && <span style={{ color: COLORS.slate300, fontSize: 12 }}>→</span>}
              <ApplicationStatusBadge status={log.new_status.value} label={log.new_status.label} className="text-[10px]" />
            </div>
          ))}
          {logs.length > PREVIEW && (
            <span className="text-[11px]" style={{ color: COLORS.slate400 }}>
              +{logs.length - PREVIEW} more
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const applicationId = Number(id);
  const { data: application, isLoading, error } = useApplicationDetail(applicationId);
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({});
  const reupload = useReuploadDocument(applicationId);
  const uploadStep = useUploadStepDocument(applicationId);
  // Per-document file input refs (keyed by document_id)
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const toggleStep = (stepId: number) =>
    setExpandedSteps(prev => ({ ...prev, [stepId]: !prev[stepId] }));

  // Re-upload a document already marked requires_reupload
  const handleReupload = (documentId: number, file: File) => {
    const key = `reupload-${documentId}`;
    setUploadingKey(key);
    reupload.mutate({ documentId, file }, { onSettled: () => setUploadingKey(null) });
  };

  // Upload a new document for a step that is awaiting_citizen
  const handleNewUpload = (stepId: number, documentId: number, file: File) => {
    const key = `upload-${stepId}-${documentId}`;
    setUploadingKey(key);
    uploadStep.mutate({ stepId, documentId, file }, { onSettled: () => setUploadingKey(null) });
  };

  if (isLoading) return <LoadingSkeleton />;

  if (error) {
    const axiosError = error as AxiosError;
    if (axiosError.response?.status === 403) return <AccessDenied />;
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle size={40} className="mb-4" style={{ color: COLORS.error }} />
        <h2 className="text-[17px] font-bold mb-2" style={{ color: COLORS.navy }}>Application not found</h2>
        <p className="text-[13px] mb-6" style={{ color: COLORS.slate500 }}>
          This application may not exist or you don't have access to it.
        </p>
        <Link
          to="/dashboard/applications"
          className="text-[13px] font-semibold hover:underline"
          style={{ color: COLORS.gold }}
        >
          ← Back to my applications
        </Link>
      </div>
    );
  }

  if (!application) return null;

  const needsAction = application.status.value === 'awaiting_citizen';
  const processingDays = application.submitted_at
    ? Math.floor((Date.now() - new Date(application.submitted_at).getTime()) / 86400000)
    : 0;
  const completedSteps = application.steps.filter(s => s.status.value === 'completed').length;
  const totalNonSkipped = application.steps.filter(s => s.status.value !== 'skipped').length;
  const completionRate = totalNonSkipped > 0 ? Math.round((completedSteps / totalNonSkipped) * 100) : 0;
  const allDocs = application.steps.flatMap(step =>
    step.documents.filter(d => d.original_filename).map(d => ({ ...d, stepTitle: step.service_step.title }))
  );

  return (
    <div className="space-y-5 max-w-[1100px]">

      {/* ── Back link ─────────────────────────────────────────────────────── */}
      <Link
        to="/dashboard/applications"
        className="inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors hover:opacity-80"
        style={{ color: COLORS.slate500 }}
      >
        <ArrowLeft size={13} /> Back to my applications
      </Link>

      {/* ── Header card ───────────────────────────────────────────────────── */}
      <Card>
        <div className="p-5">
          {/* Reference + status row */}
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-widest mb-1"
                style={{ color: COLORS.slate400 }}
              >
                Reference No.
              </p>
              <p
                className="text-[13px] font-semibold"
                style={{ color: COLORS.navy, fontFamily: 'monospace' }}
              >
                {application.reference_no}
              </p>
            </div>
            <ApplicationStatusBadge status={application.status.value} label={application.status.label} />
          </div>

          {/* Service name */}
          <h1 className="text-[20px] font-bold mb-3 leading-tight" style={{ color: COLORS.navy }}>
            {application.service.name}
          </h1>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-4 text-[12px]" style={{ color: COLORS.slate500 }}>
            {application.submitted_at && (
              <span className="flex items-center gap-1.5">
                <Calendar size={12} />
                Submitted {fmtDate(application.submitted_at)}
              </span>
            )}
            {application.due_at && (
              <span
                className="flex items-center gap-1.5"
                style={{ color: application.is_overdue ? COLORS.error : COLORS.slate500 }}
              >
                <Clock size={12} />
                Due {fmtDate(application.due_at)}
                {application.is_overdue && (
                  <span
                    className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5"
                    style={{ background: '#fee2e2', color: COLORS.error }}
                  >
                    Overdue
                  </span>
                )}
              </span>
            )}
          </div>

          {/* Action required banner */}
          {needsAction && (
            <div
              className="mt-4 flex items-start gap-3 p-4"
              style={{ background: '#fffbeb', border: `1.5px solid #fcd34d`, borderRadius: 0 }}
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" style={{ color: '#d97706' }} />
              <div>
                <p className="text-[13px] font-bold" style={{ color: '#92400e' }}>Action Required</p>
                <p className="text-[12px] mt-0.5" style={{ color: '#b45309' }}>
                  Please review the steps below and upload any required documents.
                </p>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left — accordion + docs + timeline */}
        <div className="lg:col-span-2 space-y-5">

          {/* Approval Progress */}
          <Card title="Approval Progress">
            <div className="p-5 space-y-2.5">
              {application.steps.map(step => {
                const done    = step.status.value === 'completed';
                const current = step.status.value === 'in_progress' || step.status.value === 'awaiting_citizen';
                const waiting = step.status.value === 'awaiting_citizen';
                const pending = step.status.value === 'pending';
                const skipped = step.status.value === 'skipped';
                const expanded = expandedSteps[step.id] ?? (current && !done);

                // Border/bg per state
                let borderColor: string = COLORS.slate200;
                let bgColor: string = 'transparent';
                if (done)    { borderColor = '#a7f3d0'; bgColor = '#f0fdf4'; }
                if (current && !waiting) { borderColor = '#93c5fd'; bgColor = '#eff6ff'; }
                if (waiting) { borderColor = '#fcd34d'; bgColor = '#fffbeb'; }

                return (
                  <div
                    key={step.id}
                    className="overflow-hidden transition-all"
                    style={{ border: `1px solid ${borderColor}`, background: bgColor, borderRadius: 0 }}
                  >

                    {/* Step header button */}
                    <button type="button" onClick={() => toggleStep(step.id)}
                      className="w-full flex items-center justify-between px-4 py-3.5 text-left">
                      <div className="flex items-center gap-3">
                        {/* State icon */}
                        {done    && <CheckCircle2 size={18} style={{ color: COLORS.success }} className="shrink-0" />}
                        {current && !waiting && (
                          <div
                            className="shrink-0 border-2"
                            style={{ borderColor: COLORS.info, background: '#dbeafe', width: 18, height: 18 }}
                          />
                        )}
                        {waiting && (
                          <div
                            className="shrink-0 border-2 animate-pulse"
                            style={{ borderColor: '#f59e0b', background: '#fef3c7', width: 18, height: 18 }}
                          />
                        )}
                        {pending && <Lock size={15} className="shrink-0" style={{ color: COLORS.slate300 }} />}
                        {skipped && (
                          <div
                            className="shrink-0"
                            style={{ background: COLORS.slate300, width: 14, height: 14 }}
                          />
                        )}

                        <div>
                          <p className="text-[13px] font-semibold"
                            style={{ color: done ? '#065f46' : current ? COLORS.navy : COLORS.slate400 }}>
                            {step.service_step.title}
                          </p>
                          {done && step.completed_at && (
                            <p className="text-[10.5px] font-semibold uppercase tracking-wide mt-0.5"
                              style={{ color: '#059669' }}>
                              Completed {fmtDate(step.completed_at)}
                            </p>
                          )}
                          {skipped && (
                            <p className="text-[10.5px] font-semibold uppercase tracking-wide mt-0.5"
                              style={{ color: COLORS.slate400 }}>Skipped</p>
                          )}
                        </div>
                      </div>
                      {expanded
                        ? <ChevronUp size={15} style={{ color: COLORS.slate400 }} className="shrink-0" />
                        : <ChevronDown size={15} style={{ color: COLORS.slate400 }} className="shrink-0" />
                      }
                    </button>

                    {/* Expanded body */}
                    {expanded && (
                      <div className="px-4 pb-4 space-y-3"
                        style={{ borderTop: `1px solid ${borderColor}` }}>

                        {/* Instructions box */}
                        {step.service_step.instructions && (
                          <div
                            className="mt-3 flex items-start gap-2.5 p-3"
                            style={{ background: '#eff6ff', border: `1px solid #93c5fd`, borderRadius: 0 }}
                          >
                            <AlertCircle size={14} className="shrink-0 mt-0.5" style={{ color: COLORS.info }} />
                            <p className="text-[12.5px] leading-relaxed" style={{ color: '#1e40af' }}>
                              {step.service_step.instructions}
                            </p>
                          </div>
                        )}

                        {/* Office contact info */}
                        {(() => {
                          const contacts = (
                            step.service_step.office_contacts &&
                            typeof step.service_step.office_contacts === 'object' &&
                            !Array.isArray(step.service_step.office_contacts)
                          ) ? step.service_step.office_contacts : {};
                          const contactEntries = Object.entries(contacts).filter(([, v]) => v);
                          const hasContact = step.service_step.office_name || step.service_step.office_location || contactEntries.length > 0;
                          if (!hasContact) return null;
                          return (
                          <div
                            className="mt-3 p-3 space-y-1.5"
                            style={{ background: COLORS.slate50, border: `1px solid ${COLORS.slate200}`, borderRadius: 0 }}
                          >
                            {step.service_step.office_name && (
                              <div className="flex items-center gap-2 text-[12px]" style={{ color: COLORS.slate700 }}>
                                <FileText size={12} className="shrink-0" style={{ color: COLORS.slate400 }} />
                                <span className="font-semibold" style={{ color: COLORS.slate500 }}>Office:</span>
                                <span>{step.service_step.office_name}</span>
                              </div>
                            )}
                            {step.service_step.office_location && (
                              <div className="flex items-center gap-2 text-[12px]" style={{ color: COLORS.slate700 }}>
                                <MapPin size={12} className="shrink-0" style={{ color: COLORS.slate400 }} />
                                <span className="font-semibold" style={{ color: COLORS.slate500 }}>Location:</span>
                                <span>{step.service_step.office_location}</span>
                              </div>
                            )}
                            {contactEntries.map(([key, value]) => {
                              // Determine icon and link type from key name
                              const keyLower = key.toLowerCase();
                              const isPhone = keyLower.includes('phone') || keyLower.includes('tel') || keyLower.includes('mobile');
                              const isEmail = keyLower.includes('email') || keyLower.includes('mail');
                              let href = '';
                              if (isEmail) href = `mailto:${value}`;
                              else if (isPhone) href = `tel:${value.replace(/\s/g, '')}`;
                              // Capitalise key label: "phone" → "Phone", "office_phone" → "Office Phone"
                              const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                              return (
                                <div key={key} className="flex items-center gap-2 text-[12px]" style={{ color: COLORS.slate700 }}>
                                  <Phone size={12} className="shrink-0" style={{ color: COLORS.slate400 }} />
                                  <span className="font-semibold" style={{ color: COLORS.slate500 }}>{label}:</span>
                                  {href ? (
                                    <a href={href} className="font-medium hover:underline" style={{ color: COLORS.info }}>
                                      {value}
                                    </a>
                                  ) : (
                                    <span>{value}</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          );
                        })()}

                        {/* ── AWAITING CITIZEN: show upload/re-upload forms ── */}
                        {waiting && (() => {
                          const requiredDocs = step.service_step.required_documents ?? [];
                          const uploadedDocs = step.documents;

                          // If no required documents defined on this step, show a generic message
                          if (requiredDocs.length === 0 && uploadedDocs.length === 0) {
                            return (
                              <div
                                className="mt-2 p-3"
                                style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 0 }}
                              >
                                <p className="text-[12.5px] font-semibold" style={{ color: '#92400e' }}>
                                  Action Required
                                </p>
                                <p className="text-[12px] mt-1" style={{ color: '#b45309' }}>
                                  The officer has requested your action on this step. Please check the
                                  Communications section for instructions.
                                </p>
                              </div>
                            );
                          }

                          return (
                            <div className="mt-2 space-y-3">
                              {requiredDocs.map(reqDoc => {
                                // Find if this document has already been uploaded for this step
                                const uploaded = uploadedDocs.find(d => d.document.id === reqDoc.document_id);
                                const needsReupload = uploaded?.review_status.value === 'requires_reupload';
                                const isRejected    = uploaded?.review_status.value === 'rejected';
                                const isPending     = uploaded?.review_status.value === 'pending';
                                const isAccepted    = uploaded?.review_status.value === 'accepted';
                                // Use the reupload key only when the document is explicitly
                                // flagged for re-upload; pending/first-time uploads use the
                                // step-upload key so they hit the correct endpoint.
                                const inputKey = needsReupload
                                  ? `reupload-${uploaded!.id}`
                                  : `upload-${step.id}-${reqDoc.document_id}`;

                                return (
                                  <div
                                    key={reqDoc.document_id}
                                    className="p-3.5 bg-white"
                                    style={{
                                      border: `1px solid ${(needsReupload || isRejected) ? '#fca5a5' : isAccepted ? '#a7f3d0' : '#fcd34d'}`,
                                      borderRadius: 0,
                                    }}
                                  >

                                    {/* Document name + status */}
                                    <div className="flex items-start justify-between gap-3 mb-2">
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <FileText size={14} style={{ color: COLORS.slate400 }} />
                                          <p className="text-[13px] font-semibold" style={{ color: COLORS.navy }}>
                                            {reqDoc.name}
                                          </p>
                                          {!reqDoc.is_required && (
                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                              style={{ background: COLORS.slate100, color: COLORS.slate500 }}>
                                              Optional
                                            </span>
                                          )}
                                        </div>
                                        {reqDoc.allowed_file_types && reqDoc.allowed_file_types.length > 0 && (
                                          <p className="text-[11px] mt-0.5" style={{ color: COLORS.slate400 }}>
                                            Accepted: {reqDoc.allowed_file_types.map(t => t.toUpperCase()).join(', ')}
                                            {reqDoc.max_file_size_kb && ` · Max ${reqDoc.max_file_size_kb >= 1024 ? `${(reqDoc.max_file_size_kb / 1024).toFixed(0)} MB` : `${reqDoc.max_file_size_kb} KB`}`}
                                          </p>
                                        )}
                                      </div>
                                      {/* Status badge */}
                                      {isAccepted && (
                                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded shrink-0"
                                          style={{ background: '#d1fae5', color: '#065f46' }}>
                                          ✓ Accepted
                                        </span>
                                      )}
                                      {isPending && (
                                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded shrink-0"
                                          style={{ background: '#fef3c7', color: '#92400e' }}>
                                          Pending Review
                                        </span>
                                      )}
                                      {isRejected && (
                                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded shrink-0"
                                          style={{ background: '#fee2e2', color: '#b91c1c' }}>
                                          ✗ Rejected
                                        </span>
                                      )}
                                      {needsReupload && (
                                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded shrink-0"
                                          style={{ background: '#fee2e2', color: '#b91c1c' }}>
                                          Re-upload Required
                                        </span>
                                      )}
                                    </div>

                                    {/* Rejection reason — shown for both rejected and requires_reupload */}
                                    {(needsReupload || isRejected) && uploaded?.rejection_reason && (
                                      <div
                                        className="flex items-start gap-2 mb-3 p-2.5"
                                        style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 0 }}
                                      >
                                        <AlertCircle size={13} className="shrink-0 mt-0.5" style={{ color: COLORS.error }} />
                                        <p className="text-[12px]" style={{ color: '#b91c1c' }}>
                                          {uploaded.rejection_reason}
                                        </p>
                                      </div>
                                    )}

                                    {/* Current file info */}
                                    {uploaded?.original_filename && (
                                      <p className="text-[11px] mb-2" style={{ color: COLORS.slate400 }}>
                                        {isAccepted ? '✓ Uploaded: ' : 'Current: '}{uploaded.original_filename}
                                      </p>
                                    )}

                                    {/* Upload / Re-upload button — hide if accepted or rejected (rejected = final, no action) */}
                                    {!isAccepted && !isRejected && (
                                      <div>
                                        <input
                                          type="file"
                                          className="hidden"
                                          accept={reqDoc.allowed_file_types?.map(t => `.${t}`).join(',') || undefined}
                                          ref={el => { fileInputRefs.current[inputKey] = el; }}
                                          onChange={e => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            if (needsReupload && uploaded) {
                                              // Document was rejected — use the reupload endpoint
                                              handleReupload(uploaded.id, file);
                                            } else {
                                              // First upload or replacing a pending doc — use step upload
                                              handleNewUpload(step.id, reqDoc.document_id, file);
                                            }
                                            e.target.value = '';
                                          }}
                                        />
                                        <button
                                          type="button"
                                          onClick={() => fileInputRefs.current[inputKey]?.click()}
                                          disabled={uploadingKey === inputKey}
                                          className="inline-flex items-center gap-2 px-3.5 py-2 text-[12.5px] font-semibold text-white transition-opacity disabled:opacity-50"
                                          style={{ background: needsReupload ? '#dc2626' : '#d97706', borderRadius: 0 }}
                                        >
                                          <Upload size={14} />
                                          {uploadingKey === inputKey
                                            ? 'Uploading…'
                                            : uploaded
                                              ? 'Re-upload Document'
                                              : 'Upload Document'
                                          }
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Submitted Documentation */}
          {allDocs.length > 0 && (
            <Card title="Submitted Documentation"
              action={
                <button type="button" disabled title="Coming soon"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold cursor-not-allowed"
                  style={{ color: COLORS.slate400, background: COLORS.slate100, border: `1px solid ${COLORS.slate200}`, borderRadius: 0 }}>
                  <Download size={11} /> Download All
                </button>
              }>
              <div className="p-4 space-y-2">
                {allDocs.map(doc => (
                  <div key={doc.id}
                    className="flex items-center gap-3 p-3 transition-colors"
                    style={{ border: `1px solid ${doc.review_status.value === 'rejected' ? '#fca5a5' : doc.review_status.value === 'accepted' ? '#a7f3d0' : COLORS.slate100}`, borderRadius: 0 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = COLORS.slate50}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <div
                      className="w-9 h-9 flex items-center justify-center shrink-0"
                      style={{ background: COLORS.slate100, border: `1px solid ${COLORS.slate200}` }}
                    >
                      <FileText size={16} style={{ color: COLORS.slate400 }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[12.5px] font-semibold truncate" style={{ color: COLORS.navy }}>
                          {doc.original_filename}
                        </p>
                        {doc.review_status.value === 'accepted' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0"
                            style={{ background: '#d1fae5', color: '#065f46' }}>✓ Accepted</span>
                        )}
                        {doc.review_status.value === 'rejected' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0"
                            style={{ background: '#fee2e2', color: '#b91c1c' }}>✗ Rejected</span>
                        )}
                        {doc.review_status.value === 'requires_reupload' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0"
                            style={{ background: '#fee2e2', color: '#b91c1c' }}>Re-upload Required</span>
                        )}
                        {doc.review_status.value === 'pending' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0"
                            style={{ background: '#fef3c7', color: '#92400e' }}>Pending Review</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] mt-0.5" style={{ color: COLORS.slate400 }}>
                        <span>{fmtSize(doc.file_size_bytes)}</span>
                        <span>·</span>
                        <span>{fmtDate(doc.created_at)}</span>
                        <span>·</span>
                        <span>{doc.stepTitle}</span>
                      </div>
                      {/* Show rejection reason inline if rejected */}
                      {(doc.review_status.value === 'rejected' || doc.review_status.value === 'requires_reupload') && doc.rejection_reason && (
                        <p className="text-[11px] mt-1" style={{ color: '#b91c1c' }}>
                          Reason: {doc.rejection_reason}
                        </p>
                      )}
                    </div>
                    {doc.temporary_url && (
                      <a href={doc.temporary_url} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors shrink-0"
                        style={{ color: COLORS.navy, background: COLORS.slate100, border: `1px solid ${COLORS.slate200}`, borderRadius: 0 }}
                        onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.background = COLORS.slate200}
                        onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.background = COLORS.slate100}
                      >
                        <Download size={12} /> Download
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Status History — vertical timeline with collapse/expand */}
          {application.status_logs.length > 0 && (
            <StatusHistory logs={application.status_logs} />
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">

          {/* Application Summary */}
          <Card title="Application Summary">
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px]" style={{ color: COLORS.slate500 }}>Reference</span>
                <span
                  className="text-[11.5px] font-semibold"
                  style={{ color: COLORS.navy, fontFamily: 'monospace' }}
                >
                  {application.reference_no}
                </span>
              </div>
              <div
                className="flex items-center justify-between"
                style={{ borderTop: `1px solid ${COLORS.slate100}`, paddingTop: '0.75rem' }}
              >
                <span className="text-[11.5px]" style={{ color: COLORS.slate500 }}>Submitted</span>
                <span className="text-[11.5px] font-semibold" style={{ color: COLORS.navy }}>
                  {fmtDate(application.submitted_at)}
                </span>
              </div>
              {application.due_at && (
                <div
                  className="flex items-center justify-between"
                  style={{ borderTop: `1px solid ${COLORS.slate100}`, paddingTop: '0.75rem' }}
                >
                  <span className="text-[11.5px]" style={{ color: COLORS.slate500 }}>Due Date</span>
                  <span
                    className="text-[11.5px] font-semibold"
                    style={{ color: application.is_overdue ? COLORS.error : COLORS.navy }}
                  >
                    {fmtDate(application.due_at)}
                    {application.is_overdue && ' ⚠'}
                  </span>
                </div>
              )}
              <div
                className="flex items-center justify-between"
                style={{ borderTop: `1px solid ${COLORS.slate100}`, paddingTop: '0.75rem' }}
              >
                <span className="text-[11.5px]" style={{ color: COLORS.slate500 }}>Processing</span>
                <span className="text-[11.5px] font-semibold" style={{ color: COLORS.navy }}>
                  {processingDays} day{processingDays !== 1 ? 's' : ''}
                </span>
              </div>
              <div
                style={{ borderTop: `1px solid ${COLORS.slate100}`, paddingTop: '0.75rem' }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11.5px]" style={{ color: COLORS.slate500 }}>Completion</span>
                  <span className="text-[11.5px] font-semibold" style={{ color: COLORS.navy }}>
                    {completionRate}%
                  </span>
                </div>
                <div
                  className="h-1.5 rounded overflow-hidden"
                  style={{ background: COLORS.slate100 }}
                  role="progressbar"
                  aria-valuenow={completionRate}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded transition-all"
                    style={{
                      width:      `${completionRate}%`,
                      background: completionRate === 100 ? COLORS.success : COLORS.gold,
                    }}
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Application Progress */}
          <Card title="Application Progress">
            <div className="p-4">
              <ol className="space-y-0">
                {application.steps.map((step, idx) => {
                  const isLast = idx === application.steps.length - 1;
                  const done    = step.status.value === 'completed';
                  const current = step.status.value === 'in_progress' || step.status.value === 'awaiting_citizen';
                  return (
                    <li key={step.id} className="flex gap-3">
                      <div className="flex flex-col items-center shrink-0">
                        <div className="mt-0.5">
                          {done ? (
                            <CheckCircle2 size={16} style={{ color: COLORS.success }} />
                          ) : current ? (
                            <div
                              className="border-2"
                              style={{ borderColor: COLORS.gold, background: `${COLORS.gold}20`, width: 16, height: 16 }}
                            />
                          ) : (
                            <div
                              className="border-2"
                              style={{ borderColor: COLORS.slate200, background: '#fff', width: 16, height: 16 }}
                            />
                          )}
                        </div>
                        {!isLast && (
                          <div
                            className="w-px flex-1 my-1.5"
                            style={{ background: done ? '#a7f3d0' : COLORS.slate200 }}
                          />
                        )}
                      </div>
                      <div className={`pb-4 flex-1 ${isLast ? 'pb-0' : ''}`}>
                        <p
                          className="text-[12.5px] font-semibold"
                          style={{ color: done ? '#065f46' : current ? COLORS.navy : COLORS.slate400 }}
                        >
                          {step.service_step.title}
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: COLORS.slate400 }}>
                          {step.status.label}
                        </p>
                        {step.completed_at && (
                          <p className="text-[11px] mt-0.5" style={{ color: COLORS.slate400 }}>
                            {fmtDate(step.completed_at)}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </Card>

          {/* Communications */}
          <Card title="Communications">
            <div className="p-4">
              {application.notes.length > 0 ? (
                <div className="space-y-3">
                  {application.notes.map(note => (
                    <div
                      key={note.id}
                      className="p-3"
                      style={{ background: COLORS.slate50, border: `1px solid ${COLORS.slate200}`, borderRadius: 0 }}
                    >
                      <p className="text-[12.5px] leading-relaxed mb-2" style={{ color: COLORS.slate700 }}>
                        {note.note}
                      </p>
                      <div className="flex items-center gap-2 text-[11px]" style={{ color: COLORS.slate400 }}>
                        <span className="font-semibold">{note.created_by.name}</span>
                        <span>·</span>
                        <span>{new Date(note.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px]" style={{ color: COLORS.slate400 }}>
                  No messages from the department yet.
                </p>
              )}
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
}
