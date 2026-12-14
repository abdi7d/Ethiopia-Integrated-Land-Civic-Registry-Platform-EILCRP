import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, AlertCircle, Home, ChevronRight, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import type { AxiosError } from 'axios';
import { useApplyForm, useSubmitApplication } from '../../hooks/useApplications';
import { DynamicField } from '../../components/DynamicField';
import { cn } from '../../utils/cn';
import { COLORS, SHADOWS } from '../../styles/theme';

// ─── Loading skeleton ─────────────────────────────────────────────────────────

const LoadingSkeleton = () => (
  <div className="min-h-screen bg-slate-50 animate-pulse">
    <div className="bg-white border-b border-slate-200 h-11" />
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <div className="h-8 w-64 bg-slate-200" />
      <div className="h-4 w-48 bg-slate-100" />
      <div className="bg-white border border-slate-200 p-6 space-y-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 w-32 bg-slate-200" />
            <div className="h-10 w-full bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ─── Step indicator ───────────────────────────────────────────────────────────

interface StepIndicatorProps {
  step: number;
  label: string;
  active: boolean;
}

function StepIndicator({ step, label, active }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-7 h-7 flex items-center justify-center text-[12px] font-bold shrink-0"
        style={{
          background: active ? COLORS.navy : COLORS.slate200,
          color: active ? '#fff' : COLORS.slate500,
          borderRadius: 0,
        }}
      >
        {step}
      </div>
      <span
        className="text-[13px] font-semibold"
        style={{ color: active ? COLORS.navy : COLORS.slate400 }}
      >
        {label}
      </span>
    </div>
  );
}

// ─── Step-1 document upload field ─────────────────────────────────────────────

interface DocUploadFieldProps {
  documentId: number;
  name: string;
  isRequired: boolean;
  allowedTypes: string[] | null;
  maxKb: number | null;
  value: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  disabled?: boolean;
}

function DocUploadField({
  documentId, name, isRequired, allowedTypes, maxKb,
  value, onChange, error, disabled,
}: DocUploadFieldProps) {
  const fieldId = `step_doc_${documentId}`;
  const [clientError, setClientError] = useState<string | null>(null);

  const accept = allowedTypes?.length ? allowedTypes.map((t) => `.${t}`).join(',') : '';
  const sizeHint = maxKb ? (maxKb >= 1024 ? `Max ${(maxKb / 1024).toFixed(0)} MB` : `Max ${maxKb} KB`) : null;
  const typeHint = allowedTypes?.length ? `Accepted: ${allowedTypes.join(', ').toUpperCase()}` : null;
  const hint = [typeHint, sizeHint].filter(Boolean).join(' · ');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      onChange(null);
      return;
    }

    // Client-side extension validation
    if (allowedTypes?.length) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!allowedTypes.map((t) => t.toLowerCase()).includes(ext)) {
        setClientError(`Invalid file type. Accepted: ${allowedTypes.join(', ').toUpperCase()}`);
        e.target.value = '';
        return;
      }
    }

    // Client-side size validation
    if (maxKb && file.size > maxKb * 1024) {
      const limit = maxKb >= 1024 ? `${(maxKb / 1024).toFixed(0)} MB` : `${maxKb} KB`;
      setClientError(`File is too large. Maximum size is ${limit}`);
      e.target.value = '';
      return;
    }

    setClientError(null);
    onChange(file);
  };

  const displayError = clientError ?? error;
  const displayErrorId = `${fieldId}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-semibold text-slate-700 flex items-center gap-1">
        {name}
        {isRequired && <span className="text-red-500 text-[11px]" aria-label="required">*</span>}
      </label>

      <div className="flex items-center gap-3 border px-4 py-3 bg-white border-slate-200 hover:border-slate-300 transition-colors" style={{ borderRadius: 0 }}>
        <FileText size={16} className="text-slate-400 shrink-0" />
        <div className="flex-1 min-w-0">
          {value ? (
            <p className="text-[13px] font-medium text-slate-700 truncate">{value.name}</p>
          ) : (
            <label htmlFor={fieldId} className="text-[13px] text-slate-400 cursor-pointer">
              Choose file to upload
            </label>
          )}
          {hint && <p className="text-[11px] text-slate-400 mt-0.5">{hint}</p>}
        </div>
        <input
          id={fieldId}
          type="file"
          accept={accept}
          disabled={disabled}
          onChange={handleChange}
          aria-describedby={displayError ? displayErrorId : undefined}
          aria-invalid={!!displayError}
          className="text-[12px] text-slate-500 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-slate-100 file:text-slate-600 hover:file:bg-slate-200 cursor-pointer"
        />
      </div>

      {displayError && (
        <p id={displayErrorId} role="alert" className="text-[11px] text-red-600 font-medium flex items-center gap-1">
          <span aria-hidden="true">⚠</span> {displayError}
        </p>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const Apply = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: formData, isLoading, error: loadError } = useApplyForm(slug!);
  const submitMutation = useSubmitApplication(slug!);

  // Form state — keyed by field_key for intake fields, document_id for step docs
  const [fieldValues, setFieldValues] = useState<Record<string, string | boolean | File | null>>({});
  const [docValues, setDocValues] = useState<Record<number, File | null>>({});
  // Server-side validation errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const setFieldValue = (key: string, value: string | boolean | File | null) => {
    setFieldValues((prev) => ({ ...prev, [key]: value }));
    // Clear error on change
    if (fieldErrors[key]) {
      setFieldErrors((prev) => { const n = { ...prev }; delete n[key]; return n; });
    }
  };

  const setDocValue = (docId: number, file: File | null) => {
    setDocValues((prev) => ({ ...prev, [docId]: file }));
    const key = `step_documents.${docId}`;
    if (fieldErrors[key]) {
      setFieldErrors((prev) => { const n = { ...prev }; delete n[key]; return n; });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const fd = new FormData();

    // Append intake field values
    for (const field of formData?.intake_fields ?? []) {
      const val = fieldValues[field.field_key];
      if (val instanceof File) {
        fd.append(`intake_fields[${field.field_key}]`, val);
      } else if (typeof val === 'boolean') {
        fd.append(`intake_fields[${field.field_key}]`, val ? '1' : '0');
      } else if (val !== null && val !== undefined && val !== '') {
        fd.append(`intake_fields[${field.field_key}]`, String(val));
      }
    }

    // Append step-1 document files
    for (const doc of formData?.step_1_documents ?? []) {
      const file = docValues[doc.document_id];
      if (file) {
        fd.append(`step_documents[${doc.document_id}]`, file);
      }
    }

    submitMutation.mutate(fd, {
      onSuccess: (application) => {
        toast.success('Application submitted successfully!');
        navigate(`/dashboard/applications/${application.id}`);
      },
      onError: (err) => {
        const axiosErr = err as AxiosError<{ errors?: Record<string, string[]>; message?: string }>;
        const errors = axiosErr.response?.data?.errors;

        if (errors) {
          // Map server errors to field keys
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(errors)) {
            mapped[key] = messages[0];
          }
          setFieldErrors(mapped);
          toast.error('Please fix the errors below and try again.');

          // Scroll to first error field
          setTimeout(() => {
            const firstError = document.querySelector('[aria-invalid="true"]');
            if (firstError) {
              firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
              (firstError as HTMLElement).focus?.();
            }
          }, 100);
        } else {
          toast.error(axiosErr.response?.data?.message ?? 'Submission failed. Please try again.');
        }
      },
    });
  };

  if (isLoading) return <LoadingSkeleton />;

  if (loadError || !formData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <AlertCircle size={40} className="text-red-400 mx-auto mb-4" />
          <h2 className="text-[18px] font-bold text-[#003049] mb-2">Unable to load application form</h2>
          <p className="text-[13px] text-slate-500 mb-6">This service may be unavailable or inactive.</p>
          <Link to="/e-services" className="text-[13px] font-semibold text-[#0d1f3c] hover:underline">
            ← Back to services
          </Link>
        </div>
      </div>
    );
  }

  const { service, intake_fields, step_1_documents } = formData;
  const isSubmitting = submitMutation.isPending;

  // Step 2 is active once at least one intake field has a value (or there are no intake fields)
  const step1HasValues = intake_fields.some((f) => {
    const val = fieldValues[f.field_key];
    return val !== null && val !== undefined && val !== '' && val !== false;
  });

  // Real-time form completion indicator
  const requiredFieldCount =
    intake_fields.filter((f) => f.is_required).length +
    step_1_documents.filter((d) => d.is_required).length;
  const filledRequiredCount =
    intake_fields.filter((f) => {
      if (!f.is_required) return false;
      const val = fieldValues[f.field_key];
      return val !== null && val !== undefined && val !== '' && val !== false;
    }).length +
    step_1_documents.filter((d) => {
      if (!d.is_required) return false;
      return !!docValues[d.document_id];
    }).length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-6 h-11 flex items-center gap-1.5 text-[12px] font-medium">
          <Link to="/" className="text-slate-400 hover:text-slate-700 transition-colors flex items-center gap-1">
            <Home size={12} /> Home
          </Link>
          <ChevronRight size={11} className="text-slate-300" />
          <Link to="/e-services" className="text-slate-400 hover:text-slate-700 transition-colors">E-Services</Link>
          <ChevronRight size={11} className="text-slate-300" />
          <Link to={`/e-services/${slug}`} className="text-slate-400 hover:text-slate-700 transition-colors truncate max-w-[160px]">
            {service.name}
          </Link>
          <ChevronRight size={11} className="text-slate-300" />
          <span className="text-[#0d1f3c] font-semibold">Apply</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <Link
            to={`/e-services/${slug}`}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-400 hover:text-[#0d1f3c] transition-colors mb-4"
          >
            <ArrowLeft size={13} /> Back to service details
          </Link>

          {/* Service summary card */}
          <div className="p-4 mb-6 flex items-center justify-between" style={{ background: COLORS.navy, borderRadius: 0 }}>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Government Service
              </p>
              <h2 className="text-[18px] font-bold text-white">{service.name}</h2>
            </div>
            <div className="flex gap-4 text-[12px] text-white/70">
              {service.days_max && <span>&#x23F1; {service.days_max} days</span>}
              <span>&#x1F4B0; {service.fee && Number(service.fee) > 0 ? `${Number(service.fee).toLocaleString()} ETB` : 'Free'}</span>
            </div>
          </div>

          {/* Step indicator (8.1) */}
          <div className="flex items-center gap-3 mb-6">
            <StepIndicator step={1} label="Your Information" active={true} />
            <div className="flex-1 h-px bg-slate-200" />
            <StepIndicator step={2} label="Required Documents" active={intake_fields.length === 0 || step1HasValues} />
          </div>

          {/* Form completion indicator (8.4) */}
          {requiredFieldCount > 0 && (
            <p className="text-[12px] text-slate-500 mb-4">
              {filledRequiredCount} of {requiredFieldCount} required fields completed
            </p>
          )}

          <h1 className="text-[26px] font-black text-[#0d1f3c] leading-tight mb-1">
            Apply for {service.name}
          </h1>
          <p className="text-[13px] text-slate-500">
            Fill in all required fields and upload the necessary documents to submit your application.
          </p>
          {service.fee && Number(service.fee) > 0 && (
            <div className="mt-3 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 text-[12px] font-semibold text-amber-700">
              Service fee: {Number(service.fee).toLocaleString()} ETB
            </div>
          )}
        </div>

        {/* Two-column layout on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} noValidate>
              {/* ── Section 1: Intake fields ──────────────────────────────────── */}
              {intake_fields.length > 0 && (
                <section
                  className="bg-white border border-slate-200 p-6 mb-6"
                  style={{ borderRadius: 0 }}
                  aria-labelledby="intake-fields-heading"
                >
                  <h2 id="intake-fields-heading" className="text-[14px] font-bold text-[#003049] uppercase tracking-widest mb-5 pb-3 border-b border-slate-100">
                    Your Information
                  </h2>
                  <div className="space-y-5">
                    {intake_fields.map((field) => (
                      <DynamicField
                        key={field.id}
                        field={field}
                        value={fieldValues[field.field_key] ?? null}
                        onChange={(val) => setFieldValue(field.field_key, val)}
                        error={fieldErrors[`intake_fields.${field.field_key}`]}
                        disabled={isSubmitting}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* ── Section 2: Step-1 documents ───────────────────────────────── */}
              {step_1_documents.length > 0 && (
                <section
                  className="bg-white border border-slate-200 p-6 mb-6"
                  style={{ borderRadius: 0 }}
                  aria-labelledby="documents-heading"
                >
                  <h2 id="documents-heading" className="text-[14px] font-bold text-[#003049] uppercase tracking-widest mb-1 pb-3 border-b border-slate-100">
                    Required Documents
                  </h2>
                  <p className="text-[12px] text-slate-400 mb-5">
                    Upload clear, legible copies of the following documents.
                  </p>
                  <div className="space-y-5">
                    {step_1_documents.map((doc) => (
                      <DocUploadField
                        key={doc.document_id}
                        documentId={doc.document_id}
                        name={doc.name}
                        isRequired={doc.is_required}
                        allowedTypes={doc.allowed_file_types}
                        maxKb={doc.max_file_size_kb}
                        value={docValues[doc.document_id] ?? null}
                        onChange={(file) => setDocValue(doc.document_id, file)}
                        error={fieldErrors[`step_documents.${doc.document_id}`]}
                        disabled={isSubmitting}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Empty form state */}
              {intake_fields.length === 0 && step_1_documents.length === 0 && (
                <div
                  className="bg-white border border-slate-200 p-8 text-center mb-6"
                  style={{ borderRadius: 0 }}
                >
                  <p className="text-[14px] text-slate-500">
                    This service has no intake fields. Click submit to proceed.
                  </p>
                </div>
              )}

              {/* Submit button */}
              <div className="flex items-center justify-between">
                <Link
                  to={`/e-services/${slug}`}
                  className="text-[13px] font-semibold text-slate-500 hover:text-slate-700 transition-colors"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={cn(
                    'flex items-center gap-2.5 px-8 py-3.5 text-[13.5px] font-bold text-white transition-all',
                    'bg-[#0d1f3c] hover:bg-[#1a3a5c]',
                    'disabled:opacity-60 disabled:cursor-not-allowed'
                  )}
                  style={{ borderRadius: 0 }}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    <>Submit Application <ArrowRight size={15} /></>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Required Documents sidebar — desktop only */}
          <div className="hidden lg:block">
            <div
              className="sticky top-6 bg-white border border-slate-200 p-5"
              style={{ borderRadius: 0, boxShadow: SHADOWS.sm }}
            >
              <h3 className="text-[13px] font-bold text-[#003049] uppercase tracking-wider mb-4">
                Required Documents
              </h3>
              {step_1_documents.map((doc) => (
                <div key={doc.document_id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <span className="text-[13px] text-slate-700">{doc.name}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 uppercase ${
                    doc.is_required ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'
                  }`} style={{ borderRadius: 0 }}>
                    {doc.is_required ? 'Required' : 'Optional'}
                  </span>
                </div>
              ))}
              {step_1_documents.length === 0 && (
                <p className="text-[12px] text-slate-400">No documents required for this service.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Apply;
