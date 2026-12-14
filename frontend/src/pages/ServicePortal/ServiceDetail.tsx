import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, CreditCard, MapPin, FileText, AlertCircle, Building2,
  Mail, Upload, Headphones, Hash, Calendar, Home,
  ChevronRight, Briefcase, Phone, Info, ChevronDown, CheckCircle2,
} from 'lucide-react';
import { usePublicServiceDetail } from '../../hooks/public/usePublicServices';
import { usePublicAuthStore } from '../../store/usePublicAuthStore';
import { cn } from '../../utils/cn';
import { NAVY, GOLD } from '@/styles/theme';

// ─── Step type badge config ───────────────────────────────────────────────────
const STEP_TYPE_CONFIG: Record<string, { bg: string; text: string; border: string; label: string }> = {
  submission:   { bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    label: 'Submission' },
  payment:      { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   label: 'Payment' },
  inspection:   { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Inspection' },
  review:       { bg: 'bg-purple-50',  text: 'text-purple-700',  border: 'border-purple-200',  label: 'Review' },
  approval:     { bg: 'bg-orange-50',  text: 'text-orange-700',  border: 'border-orange-200',  label: 'Approval' },
  collection:   { bg: 'bg-teal-50',    text: 'text-teal-700',    border: 'border-teal-200',    label: 'Collection' },
  notification: { bg: 'bg-slate-50',   text: 'text-slate-600',   border: 'border-slate-200',   label: 'Notification' },
  other:        { bg: 'bg-slate-50',   text: 'text-slate-600',   border: 'border-slate-200',   label: 'Other' },
};

type Tab = 'overview' | 'steps' | 'documents';

// ─── Loading skeleton ─────────────────────────────────────────────────────────
const LoadingSkeleton = () => (
  <div className="min-h-screen bg-slate-50">
    {/* Breadcrumb skeleton */}
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-11 flex items-center gap-2 animate-pulse">
        <div className="h-3 w-10 bg-slate-200 rounded" />
        <div className="h-3 w-3 bg-slate-100 rounded" />
        <div className="h-3 w-16 bg-slate-200 rounded" />
        <div className="h-3 w-3 bg-slate-100 rounded" />
        <div className="h-3 w-32 bg-slate-200 rounded" />
      </div>
    </div>

    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-8 w-64 bg-slate-200 rounded" />
              <div className="h-6 w-16 bg-slate-100 rounded-full" />
            </div>
            <div className="h-4 w-40 bg-slate-100 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
            <div className="h-4 w-4/5 bg-slate-100 rounded" />
          </div>
          {/* Quick info bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-4 gap-5">
            {[1,2,3,4].map(i => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-20 bg-slate-100 rounded" />
                <div className="h-5 w-16 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
          {/* Tabs */}
          <div className="flex gap-0 border-b border-slate-200">
            {[80, 100, 120].map((w, i) => (
              <div key={i} className="px-5 py-3.5">
                <div className={`h-3 bg-slate-${i === 0 ? '300' : '100'} rounded`} style={{ width: w }} />
              </div>
            ))}
          </div>
          {/* Tab content */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="h-5 w-40 bg-slate-200 rounded" />
            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-100 rounded" />
              <div className="h-3 w-5/6 bg-slate-100 rounded" />
              <div className="h-3 w-4/5 bg-slate-100 rounded" />
            </div>
            <div className="h-5 w-36 bg-slate-200 rounded mt-4" />
            {[1,2,3].map(i => (
              <div key={i} className="flex gap-4">
                <div className="w-9 h-9 rounded-full bg-slate-200 shrink-0" />
                <div className="flex-1 border border-slate-100 rounded-lg p-4 space-y-2">
                  <div className="h-4 w-48 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-3/4 bg-slate-100 rounded" />
                  <div className="flex gap-4 mt-2">
                    <div className="h-3 w-28 bg-slate-100 rounded" />
                    <div className="h-3 w-24 bg-slate-100 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Right column */}
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <div className="h-4 w-32 bg-slate-200 rounded" />
            </div>
            <div className="px-5 py-4 space-y-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div className="h-3 w-28 bg-slate-100 rounded" />
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
            <div className="px-5 pb-5">
              <div className="h-11 w-full bg-slate-200 rounded" />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <div className="h-4 w-40 bg-slate-200 rounded" />
            </div>
            <div className="px-5 py-3 space-y-0">
              {[1,2,3].map(i => (
                <div key={i} className="flex gap-3 py-3 border-b border-slate-100 last:border-0">
                  <div className="w-7 h-7 bg-slate-100 rounded shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-36 bg-slate-200 rounded" />
                    <div className="h-2.5 w-24 bg-slate-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
              <div className="w-9 h-9 bg-slate-100 rounded-lg" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-20 bg-slate-200 rounded" />
                <div className="h-2.5 w-32 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="px-5 py-4 space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="flex gap-3">
                  <div className="w-4 h-4 bg-slate-100 rounded shrink-0" />
                  <div className="h-3 w-40 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ─── Document row ─────────────────────────────────────────────────────────────
interface DocRowProps {
  name: string;
  code: string;
  isRequired: boolean;
  isUploadable: boolean;
  maxSizeKb?: number | null;
  types?: string[];
  issuingAuthority?: string | null;
}

const DocRow = ({ name, isRequired, isUploadable, maxSizeKb, types, issuingAuthority }: DocRowProps) => {
  const sizeLabel = maxSizeKb
    ? maxSizeKb >= 1024 ? `Max ${(maxSizeKb / 1024).toFixed(0)}MB` : `Max ${maxSizeKb}KB`
    : null;
  const typesLabel = types && types.length > 0 ? types.map(t => t.toUpperCase()).join(', ') : null;
  const meta = [typesLabel, sizeLabel, issuingAuthority].filter(Boolean).join(' · ');

  return (
    <div className="flex items-start gap-3 py-3.5 border-b border-slate-100 last:border-0">
      <div className="w-8 h-8 rounded bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
        <FileText size={14} className="text-slate-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <span className="text-[13px] font-semibold text-[#003049] leading-snug">{name}</span>
          <span className={cn(
            'text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide',
            isRequired
              ? 'bg-red-50 text-red-600 border border-red-100'
              : 'bg-slate-50 text-slate-500 border border-slate-200'
          )}>
            {isRequired ? 'Required' : 'Optional'}
          </span>
        </div>
        {(meta || isUploadable) && (
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {meta}
            {isUploadable && (
              <span className={cn('inline-flex items-center gap-1', meta ? ' · ' : '')}>
                <Upload size={9} className="text-slate-400" /> Digital upload accepted
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const ServiceDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = usePublicAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({});

  const { data: service, isLoading, error } = usePublicServiceDetail(slug);

  // Scroll to top on mount / slug change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);

  const handleApply = () => {
    if (!isAuthenticated) {
      // Redirect to login, then return here after login
      navigate(`/login?redirect=/e-services/${slug}/apply`);
    } else {
      navigate(`/e-services/${slug}/apply`);
    }
  };

  const toggleStep = (stepId: number) =>
    setExpandedSteps(prev => ({ ...prev, [stepId]: !prev[stepId] }));

  // Collect all unique documents across all steps
  const allDocs = Array.from(
    new Map(
      (service?.steps ?? [])
        .flatMap(step =>
          (step.documents ?? []).map(doc => ({
            id: doc.id,
            name: doc.name,
            code: doc.code,
            isRequired: !!doc.pivot?.is_required,
            isUploadable: doc.is_uploadable,
            maxSizeKb: doc.effective_max_file_size_kb,
            types: doc.effective_allowed_file_types ?? [],
            issuingAuthority: doc.issuing_authority,
          }))
        )
        .map(d => [d.id, d])
    ).values()
  );

  const requiredDocs = allDocs.filter(d => d.isRequired);
  const optionalDocs = allDocs.filter(d => !d.isRequired);

  if (isLoading) return <LoadingSkeleton />;

  if (error || !service) {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Breadcrumb placeholder */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-11 flex items-center gap-1.5 text-[12px] font-medium">
            <Link to="/" className="text-slate-400 hover:text-slate-700 transition-colors flex items-center gap-1">
              <Home size={12} /> Home
            </Link>
            <ChevronRight size={11} className="text-slate-300" />
            <Link to="/e-services" className="text-slate-400 hover:text-slate-700 transition-colors">
              E-Services
            </Link>
            <ChevronRight size={11} className="text-slate-300" />
            <span className="text-slate-400">Service Not Found</span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-24 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-center max-w-md w-full"
          >
            {/* Icon */}
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ backgroundColor: `${NAVY}12` }}
            >
              <AlertCircle size={28} style={{ color: NAVY }} />
            </div>

            <h1 className="text-[22px] font-bold text-[#003049] mb-2 tracking-tight">
              Service Not Found
            </h1>
            <p className="text-[14px] text-slate-500 leading-relaxed mb-8">
              This service may be temporarily unavailable, has been archived, or the link may be incorrect. Please browse all available services below.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => navigate('/e-services')}
                className="w-full sm:w-auto px-6 py-2.5 rounded text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: NAVY }}
              >
                Browse All Services
              </button>
              <button
                onClick={() => navigate(-1)}
                className="w-full sm:w-auto px-6 py-2.5 rounded text-[13px] font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                Go Back
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview',   label: 'Overview' },
    { id: 'steps',      label: 'Steps & Process' },
    { id: 'documents',  label: 'Required Documents' },
  ];

  const processingTime = service.days_min != null && service.days_max != null
    ? `${service.days_min} – ${service.days_max} Days`
    : 'Varies';

  const feeLabel = service.fee && Number(service.fee) > 0
    ? `${Number(service.fee).toLocaleString()} ETB`
    : 'Free';

  const updatedAt = new Date(service.updated_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Breadcrumb bar ─────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-11 flex items-center gap-1.5 text-[12px] font-medium">
          <Link to="/" className="text-slate-400 hover:text-slate-700 transition-colors flex items-center gap-1">
            <Home size={12} /> Home
          </Link>
          <ChevronRight size={11} className="text-slate-300" />
          <Link to="/e-services" className="text-slate-400 hover:text-slate-700 transition-colors">
            E-Services
          </Link>
          <ChevronRight size={11} className="text-slate-300" />
          <span className="font-semibold truncate max-w-[240px]" style={{ color: NAVY }}>{service.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ════════════════════════════════════════════════════════════════
              LEFT COLUMN — header, quick info, tabs, tab content
          ════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-2 space-y-6">

            {/* ── Service header ──────────────────────────────────────────── */}
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-[26px] font-bold text-[#003049] tracking-tight leading-tight">
                    {service.name}
                  </h1>
                  <span className={cn(
                    'px-2.5 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wide border',
                    service.is_active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                  )}>
                    {service.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[12px] font-semibold text-slate-500 mb-3">
                <Briefcase size={12} className="text-slate-400" />
                {service.category?.name ?? 'Government Service'}
              </div>

              <p className="text-[14px] text-slate-500 leading-relaxed max-w-2xl">
                {service.summary ?? `Apply for ${service.name} through the Galan Subcity Administration online portal.`}
              </p>
            </div>

            {/* ── Quick info bar ──────────────────────────────────────────── */}
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 md:divide-y-0 md:divide-x md:flex">
              {[
                { icon: <Clock size={14} />,      label: 'Processing Time', value: processingTime },
                { icon: <CreditCard size={14} />,  label: 'Service Fee',     value: feeLabel },
                { icon: <Hash size={14} />,        label: 'Version',         value: `${service.version}.0` },
                { icon: <Calendar size={14} />,    label: 'Last Updated',    value: updatedAt },
              ].map((item, i) => (
                <div key={i} className="flex-1 px-5 py-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5">
                    <span className="text-slate-400">{item.icon}</span>
                    {item.label}
                  </div>
                  <div className="text-[14px] font-bold text-[#003049]">{item.value}</div>
                </div>
              ))}
            </div>

            {/* ── Tabs ────────────────────────────────────────────────────── */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="flex items-center border-b border-slate-200 overflow-x-auto">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'px-5 py-3.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors shrink-0',
                      activeTab === tab.id
                        ? 'border-[#0d1f3c] text-[#0d1f3c] bg-slate-50/60'
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="p-6 space-y-8">
                  {/* Description */}
                  <div>
                    <h2 className="text-[13px] font-bold text-[#003049] uppercase tracking-widest mb-3 pb-2 border-b border-slate-100">
                      Service Description
                    </h2>
                    <div className="text-[14px] text-slate-600 leading-relaxed space-y-3">
                      {service.description
                        ? service.description.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)
                        : <p>This service is provided by the Galan Subcity Administration. Please review the steps and required documents before applying.</p>
                      }
                    </div>
                  </div>

                  {/* Process preview */}
                  {service.steps && service.steps.length > 0 && (
                    <div>
                      <h2 className="text-[13px] font-bold text-[#003049] uppercase tracking-widest mb-4 pb-2 border-b border-slate-100">
                        Service Process
                      </h2>
                      <div>
                        {service.steps.map((step, idx) => {
                          const cfg = STEP_TYPE_CONFIG[step.step_type] ?? STEP_TYPE_CONFIG.other;
                          const isLast = idx === service.steps!.length - 1;
                          const docCount = step.documents?.length ?? 0;
                          return (
                            <div key={step.id} className="flex gap-4">
                              {/* Timeline */}
                              <div className="flex flex-col items-center shrink-0">
                                <div
                                  className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold text-white shrink-0"
                                  style={{ backgroundColor: NAVY }}
                                >
                                  {idx + 1}
                                </div>
                                {!isLast && <div className="w-px flex-1 bg-slate-200 my-1.5" />}
                              </div>
                              {/* Content */}
                              <div className={cn('pb-5 flex-1', isLast && 'pb-0')}>
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <h3 className="text-[14px] font-semibold text-[#003049]">{step.title}</h3>
                                  <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded border', cfg.bg, cfg.text, cfg.border)}>
                                    {cfg.label}
                                  </span>
                                  {step.is_optional && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-slate-50 text-slate-400 border-slate-200">
                                      Optional
                                    </span>
                                  )}
                                </div>
                                {step.instructions && (
                                  <p className="text-[13px] text-slate-500 leading-relaxed mb-2">
                                    {step.instructions}
                                  </p>
                                )}
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-400">
                                  {step.office_location && (
                                    <span className="flex items-center gap-1.5">
                                      <MapPin size={11} /> {step.office_location}
                                    </span>
                                  )}
                                  {step.office_contacts?.phone && (
                                    <span className="flex items-center gap-1.5">
                                      <Phone size={11} /> {step.office_contacts.phone}
                                    </span>
                                  )}
                                  {docCount > 0 && (
                                    <span className="flex items-center gap-1.5 text-slate-400">
                                      <FileText size={11} /> {docCount} document{docCount !== 1 ? 's' : ''}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <button
                        onClick={() => setActiveTab('steps')}
                        className="mt-4 text-[12px] font-semibold transition-colors hover:opacity-80"
                        style={{ color: NAVY }}
                      >
                        View full step details →
                      </button>
                    </div>
                  )}

                  {/* Important note */}
                  <div className="flex gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <Info size={15} className="text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] font-semibold text-amber-800 mb-0.5">Important Note</p>
                      <p className="text-[13px] text-amber-700 leading-relaxed">
                        Processing time may vary depending on the completeness of submitted documents and current workload. Ensure all required documents are prepared before visiting the office.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* STEPS TAB */}
              {activeTab === 'steps' && (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                    <div>
                      <h2 className="text-[13px] font-bold text-[#003049] uppercase tracking-widest">Steps & Process</h2>
                      <p className="text-[12px] text-slate-400 mt-0.5">
                        Follow each step in order to complete your application
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
                      {service.steps?.length ?? 0} steps
                    </span>
                  </div>

                  {service.steps && service.steps.length > 0 ? (
                    <div>
                      {service.steps.map((step, idx) => {
                        const cfg = STEP_TYPE_CONFIG[step.step_type] ?? STEP_TYPE_CONFIG.other;
                        const isLast = idx === service.steps!.length - 1;
                        const isExpanded = !!expandedSteps[step.id];
                        const hasDocuments = step.documents && step.documents.length > 0;

                        return (
                          <div key={step.id} className="flex gap-4">
                            {/* Timeline column */}
                            <div className="flex flex-col items-center shrink-0 pt-1">
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold text-white shrink-0"
                                style={{ backgroundColor: NAVY }}
                              >
                                {idx + 1}
                              </div>
                              {!isLast && (
                                <div className="w-px flex-1 bg-slate-200 my-2 min-h-[16px]" />
                              )}
                            </div>

                            {/* Step card */}
                            <div className={cn(
                              'flex-1 border border-slate-200 rounded-lg overflow-hidden bg-white',
                              !isLast && 'mb-4'
                            )}>
                              {/* Step header */}
                              <div className="p-4">
                                <div className="flex items-start gap-2 flex-wrap mb-2">
                                  <h3 className="text-[14px] font-bold text-[#003049] leading-snug">{step.title}</h3>
                                  <span className={cn(
                                    'text-[10px] font-semibold px-2 py-0.5 rounded border shrink-0',
                                    cfg.bg, cfg.text, cfg.border
                                  )}>
                                    {cfg.label}
                                  </span>
                                  {step.is_optional && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-slate-50 text-slate-400 border-slate-200 shrink-0">
                                      Optional
                                    </span>
                                  )}
                                </div>

                                {step.instructions && (
                                  <p className="text-[13px] text-slate-500 leading-relaxed mb-3">
                                    {step.instructions}
                                  </p>
                                )}

                                {/* Office info row */}
                                {(step.office_name || step.office_location || step.office_contacts?.phone || step.office_contacts?.email) && (
                                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-slate-500 bg-slate-50 border border-slate-100 rounded px-3 py-2.5">
                                    {step.office_name && (
                                      <span className="flex items-center gap-1.5 font-medium">
                                        <Building2 size={11} className="text-slate-400 shrink-0" />
                                        {step.office_name}
                                      </span>
                                    )}
                                    {step.office_location && (
                                      <span className="flex items-center gap-1.5">
                                        <MapPin size={11} className="text-slate-400 shrink-0" />
                                        {step.office_location}
                                      </span>
                                    )}
                                    {step.office_contacts?.phone && (
                                      <a
                                        href={`tel:${step.office_contacts.phone}`}
                                        className="flex items-center gap-1.5 hover:text-[#0d1f3c] transition-colors"
                                      >
                                        <Phone size={11} className="text-slate-400 shrink-0" />
                                        {step.office_contacts.phone}
                                      </a>
                                    )}
                                    {step.office_contacts?.email && (
                                      <a
                                        href={`mailto:${step.office_contacts.email}`}
                                        className="flex items-center gap-1.5 hover:text-[#0d1f3c] transition-colors"
                                      >
                                        <Mail size={11} className="text-slate-400 shrink-0" />
                                        {step.office_contacts.email}
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Documents toggle */}
                              {hasDocuments && (
                                <>
                                  <button
                                    onClick={() => toggleStep(step.id)}
                                    className={cn(
                                      'w-full flex items-center justify-between px-4 py-2.5 border-t border-slate-200 text-[12px] font-semibold transition-colors',
                                      isExpanded
                                        ? 'bg-slate-50 text-slate-700'
                                        : 'bg-slate-50 text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                                    )}
                                  >
                                    <span className="flex items-center gap-2">
                                      <FileText size={12} className="text-slate-400" />
                                      {step.documents!.length} document{step.documents!.length !== 1 ? 's' : ''} required for this step
                                    </span>
                                    <motion.div
                                      animate={{ rotate: isExpanded ? 180 : 0 }}
                                      transition={{ duration: 0.18 }}
                                    >
                                      <ChevronDown size={13} className="text-slate-400" />
                                    </motion.div>
                                  </button>

                                  <AnimatePresence initial={false}>
                                    {isExpanded && (
                                      <motion.div
                                        key="docs"
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2, ease: 'easeInOut' }}
                                        className="overflow-hidden"
                                      >
                                        <div className="border-t border-slate-100 bg-white">
                                          {step.documents!.map((doc, docIdx) => {
                                            const sizeKb = doc.effective_max_file_size_kb;
                                            const sizeLabel = sizeKb
                                              ? sizeKb >= 1024 ? `Max ${(sizeKb / 1024).toFixed(0)}MB` : `Max ${sizeKb}KB`
                                              : null;
                                            const typesLabel = doc.effective_allowed_file_types?.length
                                              ? doc.effective_allowed_file_types.map(t => t.toUpperCase()).join(', ')
                                              : null;
                                            const isReq = !!doc.pivot?.is_required;
                                            const meta = [typesLabel, sizeLabel, doc.issuing_authority].filter(Boolean).join(' · ');

                                            return (
                                              <div
                                                key={doc.id}
                                                className={cn(
                                                  'flex items-start gap-3 px-4 py-3',
                                                  docIdx < step.documents!.length - 1 && 'border-b border-slate-100'
                                                )}
                                              >
                                                <div className="w-7 h-7 rounded bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                                                  <FileText size={12} className="text-slate-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                                                    <span className="text-[13px] font-semibold text-[#003049]">{doc.name}</span>
                                                    <span className={cn(
                                                      'text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide',
                                                      isReq
                                                        ? 'bg-red-50 text-red-600 border border-red-100'
                                                        : 'bg-slate-50 text-slate-500 border border-slate-200'
                                                    )}>
                                                      {isReq ? 'Required' : 'Optional'}
                                                    </span>
                                                  </div>
                                                  {(meta || doc.is_uploadable) && (
                                                    <p className="text-[11px] text-slate-400 leading-relaxed">
                                                      {meta}
                                                      {doc.is_uploadable && (
                                                        <span className={meta ? ' · ' : ''}>
                                                          <span className="inline-flex items-center gap-1">
                                                            <Upload size={9} /> Digital upload
                                                          </span>
                                                        </span>
                                                      )}
                                                    </p>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </>
                              )}

                              {/* No documents note */}
                              {!hasDocuments && (
                                <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50">
                                  <p className="text-[12px] text-slate-400 flex items-center gap-1.5">
                                    <CheckCircle2 size={12} className="text-slate-300" />
                                    No documents required for this step.
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-16 text-center text-slate-400">
                      <Info size={28} className="mx-auto mb-3 opacity-30" />
                      <p className="text-[14px]">No steps defined for this service yet.</p>
                    </div>
                  )}

                  {/* Note */}
                  <div className="flex gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4 mt-6">
                    <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-[13px] text-amber-700 leading-relaxed">
                      Processing time may vary depending on the completeness of submitted documents. Ensure all required documents are prepared before visiting the office.
                    </p>
                  </div>
                </div>
              )}

              {/* DOCUMENTS TAB */}
              {activeTab === 'documents' && (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                    <div>
                      <h2 className="text-[13px] font-bold text-[#003049] uppercase tracking-widest">Required Documents</h2>
                      <p className="text-[12px] text-slate-400 mt-0.5">
                        Prepare all documents before visiting the office
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
                      {allDocs.length} total
                    </span>
                  </div>

                  {allDocs.length === 0 ? (
                    <div className="py-16 text-center text-slate-400">
                      <FileText size={28} className="mx-auto mb-3 opacity-30" />
                      <p className="text-[14px]">No documents listed for this service.</p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {requiredDocs.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                              Mandatory Documents
                            </h3>
                            <div className="h-px flex-1 bg-slate-100" />
                            <span className="text-[10px] font-semibold bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded">
                              {requiredDocs.length}
                            </span>
                          </div>
                          <div className="border border-slate-200 rounded-lg overflow-hidden">
                            {requiredDocs.map(doc => (
                              <div key={doc.id} className="px-4">
                                <DocRow
                                  name={doc.name}
                                  code={doc.code}
                                  isRequired={doc.isRequired}
                                  isUploadable={doc.isUploadable}
                                  maxSizeKb={doc.maxSizeKb}
                                  types={doc.types}
                                  issuingAuthority={doc.issuingAuthority}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {optionalDocs.length > 0 && (
                        <div>
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                              Supporting / Optional
                            </h3>
                            <div className="h-px flex-1 bg-slate-100" />
                            <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded">
                              {optionalDocs.length}
                            </span>
                          </div>
                          <div className="border border-slate-200 rounded-lg overflow-hidden">
                            {optionalDocs.map(doc => (
                              <div key={doc.id} className="px-4">
                                <DocRow
                                  name={doc.name}
                                  code={doc.code}
                                  isRequired={doc.isRequired}
                                  isUploadable={doc.isUploadable}
                                  maxSizeKb={doc.maxSizeKb}
                                  types={doc.types}
                                  issuingAuthority={doc.issuingAuthority}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Per-step breakdown */}
                      {service.steps && service.steps.some(s => s.documents && s.documents.length > 0) && (
                        <div>
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                              Documents by Step
                            </h3>
                            <div className="h-px flex-1 bg-slate-100" />
                          </div>
                          <div className="space-y-3">
                            {service.steps.filter(s => s.documents && s.documents.length > 0).map((step) => (
                              <div key={step.id} className="border border-slate-200 rounded-lg overflow-hidden">
                                <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                                  <div
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                                    style={{ backgroundColor: NAVY }}
                                  >
                                    {step.step_order}
                                  </div>
                                  <span className="text-[13px] font-semibold text-slate-700">{step.title}</span>
                                  <span className="ml-auto text-[11px] text-slate-400">
                                    {step.documents!.length} doc{step.documents!.length !== 1 ? 's' : ''}
                                  </span>
                                </div>
                                <div className="px-4">
                                  {step.documents!.map(doc => (
                                    <DocRow
                                      key={doc.id}
                                      name={doc.name}
                                      code={doc.code}
                                      isRequired={!!doc.pivot?.is_required}
                                      isUploadable={doc.is_uploadable}
                                      maxSizeKb={doc.effective_max_file_size_kb}
                                      types={doc.effective_allowed_file_types ?? []}
                                      issuingAuthority={doc.issuing_authority}
                                    />
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

            </div>{/* end tab panel */}
          </div>{/* end left column */}

          {/* ════════════════════════════════════════════════════════════════
              RIGHT COLUMN — summary card, required docs, help
          ════════════════════════════════════════════════════════════════ */}
          <div className="space-y-5 lg:sticky lg:top-28 lg:self-start">

            {/* Service Summary Card */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Service Summary</h3>
              </div>
              <div className="px-5 py-1">
                {[
                  { icon: <Clock size={13} />,      label: 'Processing Time', value: processingTime },
                  { icon: <CreditCard size={13} />,  label: 'Service Fee',     value: feeLabel },
                  { icon: <Hash size={13} />,        label: 'Version',         value: `${service.version}.0` },
                  { icon: <Calendar size={13} />,    label: 'Last Updated',    value: updatedAt },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-2 text-[12px] text-slate-500">
                      <span className="text-slate-400">{item.icon}</span>
                      {item.label}
                    </div>
                    <span className="text-[13px] font-bold text-[#003049]">{item.value}</span>
                  </div>
                ))}
              </div>
              <div className="px-5 pb-5 pt-3">
                <button
                  onClick={handleApply}
                  className="w-full py-3 rounded text-[14px] font-bold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: NAVY }}
                >
                  Apply for This Service
                </button>
              </div>
            </div>

            {/* Required Documents Card */}
            {requiredDocs.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                  <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Required Documents</h3>
                  <span className="text-[10px] font-semibold bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded">
                    {requiredDocs.length}
                  </span>
                </div>
                <div className="px-5 py-1">
                  {requiredDocs.slice(0, 6).map(doc => {
                    const sizeKb = doc.maxSizeKb;
                    const sizeLabel = sizeKb
                      ? sizeKb >= 1024 ? `Max ${(sizeKb / 1024).toFixed(0)}MB` : `Max ${sizeKb}KB`
                      : 'Max 2MB';
                    const typesLabel = doc.types?.length
                      ? doc.types.map(t => t.toUpperCase()).join(', ')
                      : 'PDF, JPG, PNG';
                    return (
                      <div key={doc.id} className="flex items-start gap-3 py-3 border-b border-slate-100 last:border-0">
                        <div className="w-7 h-7 rounded bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                          <FileText size={12} className="text-slate-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-semibold text-[#003049] leading-snug mb-0.5">{doc.name}</p>
                          <p className="text-[11px] text-slate-400">{typesLabel} · {sizeLabel}</p>
                        </div>
                      </div>
                    );
                  })}
                  {requiredDocs.length > 6 && (
                    <button
                      onClick={() => setActiveTab('documents')}
                      className="w-full py-3 text-[12px] font-semibold text-center transition-colors hover:opacity-80"
                      style={{ color: NAVY }}
                    >
                      View all {requiredDocs.length} documents →
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Need Help Card */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center gap-2.5">
                <Headphones size={14} className="text-slate-500" />
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Need Help?</h3>
              </div>
              <div className="px-5 py-4 space-y-3">
                <p className="text-[12px] text-slate-400 leading-relaxed">
                  Our support team is available to assist you with any questions about this service.
                </p>
                <div className="space-y-2.5 pt-1">
                  <a
                    href="tel:011-111-2222"
                    className="flex items-center gap-2.5 text-[13px] text-slate-700 hover:text-[#0d1f3c] transition-colors"
                  >
                    <Phone size={13} className="text-slate-400 shrink-0" />
                    011-111-2222
                  </a>
                  <a
                    href="mailto:support@gelansubcity.gov.et"
                    className="flex items-center gap-2.5 text-[13px] text-slate-700 hover:text-[#0d1f3c] transition-colors"
                  >
                    <Mail size={13} className="text-slate-400 shrink-0" />
                    support@gelansubcity.gov.et
                  </a>
                  <div className="flex items-center gap-2.5 text-[13px] text-slate-500">
                    <Clock size={13} className="text-slate-400 shrink-0" />
                    Mon – Fri: 8:00 AM – 5:00 PM
                  </div>
                </div>
              </div>
            </div>

          </div>{/* end right column */}
        </div>{/* end grid */}
      </div>{/* end container */}
    </div>
  );
};

export default ServiceDetail;
