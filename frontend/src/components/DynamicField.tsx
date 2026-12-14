import { useRef, useState } from 'react';
import { cn } from '../utils/cn';
import type { IntakeField } from '../api/applications';

// ─── Props ────────────────────────────────────────────────────────────────────

interface DynamicFieldProps {
  field: IntakeField;
  /** Current value — string for text/number/date/select, boolean for checkbox, File for file types */
  value: string | boolean | File | null | undefined;
  onChange: (value: string | boolean | File | null) => void;
  /** Error message to display below the field */
  error?: string;
  disabled?: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Convert extension list to accept attribute string, e.g. ["pdf","jpg"] → ".pdf,.jpg" */
function buildAccept(allowedTypes: string[] | null): string {
  if (!allowedTypes || allowedTypes.length === 0) return '';
  return allowedTypes.map((t) => `.${t.toLowerCase()}`).join(',');
}

/** Format file size for display */
function formatSize(kb: number): string {
  return kb >= 1024 ? `${(kb / 1024).toFixed(0)} MB` : `${kb} KB`;
}

/** Client-side MIME check by extension */
function isAllowedFile(file: File, allowedTypes: string[] | null): boolean {
  if (!allowedTypes || allowedTypes.length === 0) return true;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return allowedTypes.map((t) => t.toLowerCase()).includes(ext);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface FieldWrapperProps {
  fieldId: string;
  label: string;
  isRequired: boolean;
  helpText: string | null;
  error?: string;
  children: React.ReactNode;
}

function FieldWrapper({ fieldId, label, isRequired, helpText, error, children }: FieldWrapperProps) {
  const errorId = `${fieldId}-error`;
  const helpId  = `${fieldId}-help`;

  return (
    <div className="flex flex-col gap-1.5">
      {/* Label */}
      <label
        htmlFor={fieldId}
        className="text-[13px] font-semibold text-slate-700 flex items-center gap-1"
      >
        {label}
        {isRequired && (
          <span className="text-red-500 text-[11px]" aria-label="required">*</span>
        )}
      </label>

      {/* Input slot */}
      <div aria-describedby={[helpText ? helpId : '', error ? errorId : ''].filter(Boolean).join(' ')}>
        {children}
      </div>

      {/* Help text */}
      {helpText && (
        <p id={helpId} className="text-[11px] text-slate-400 leading-relaxed">
          {helpText}
        </p>
      )}

      {/* Error message */}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[11px] text-red-600 font-medium flex items-center gap-1"
        >
          <span aria-hidden="true">⚠</span> {error}
        </p>
      )}
    </div>
  );
}

// ─── File upload sub-component ────────────────────────────────────────────────

interface FileFieldProps {
  fieldId: string;
  field: IntakeField;
  value: File | null | undefined;
  onChange: (file: File | null) => void;
  error?: string;
  disabled?: boolean;
  /** 'file' | 'image' | 'photo' */
  variant: 'file' | 'image' | 'photo';
}

function FileField({ fieldId, field, value, onChange, error, disabled, variant }: FileFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeError, setMimeError] = useState<string | null>(null);

  const accept = variant === 'file'
    ? buildAccept(field.allowed_file_types)
    : 'image/*';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setMimeError(null);

    if (file) {
      // Client-side extension check (server will also validate MIME)
      if (!isAllowedFile(file, field.allowed_file_types)) {
        setMimeError(
          `File type not allowed. Accepted: ${field.allowed_file_types?.join(', ') ?? 'any'}`
        );
        e.target.value = '';
        return;
      }

      // Show preview for image/photo
      if (variant !== 'file') {
        const url = URL.createObjectURL(file);
        setPreview(url);
      }
    } else {
      setPreview(null);
    }

    onChange(file);
  };

  const combinedError = error ?? mimeError ?? undefined;

  const sizeHint = field.max_file_size_kb
    ? `Max size: ${formatSize(field.max_file_size_kb)}`
    : null;

  const typeHint = field.allowed_file_types?.length
    ? `Accepted: ${field.allowed_file_types.join(', ').toUpperCase()}`
    : null;

  const hint = [typeHint, sizeHint].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-2">
      {/* Preview for image/photo */}
      {preview && variant !== 'file' && (
        <div
          className={cn(
            'overflow-hidden rounded-lg border border-slate-200 bg-slate-50',
            variant === 'photo' ? 'w-32 h-32' : 'w-full max-h-40'
          )}
        >
          <img
            src={preview}
            alt="Preview"
            className={cn(
              'object-cover',
              variant === 'photo' ? 'w-32 h-32' : 'w-full h-full'
            )}
          />
        </div>
      )}

      {/* File input trigger */}
      <div
        className={cn(
          'flex items-center gap-3 border rounded-lg px-4 py-3 cursor-pointer transition-colors',
          combinedError
            ? 'border-red-300 bg-red-50'
            : 'border-slate-200 bg-white hover:border-slate-300',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        aria-label={`Upload ${field.label}${field.is_required ? ' (required)' : ''}`}
      >
        <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        <div className="flex-1 min-w-0">
          {value instanceof File ? (
            <p className="text-[13px] font-medium text-slate-700 truncate">{value.name}</p>
          ) : (
            <p className="text-[13px] text-slate-400">
              {variant === 'photo' ? 'Upload photo or take a picture' : 'Choose file'}
            </p>
          )}
          {hint && <p className="text-[11px] text-slate-400 mt-0.5">{hint}</p>}
        </div>
        {value instanceof File && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onChange(null); setPreview(null); if (inputRef.current) inputRef.current.value = ''; }}
            className="text-slate-400 hover:text-red-500 transition-colors shrink-0"
            aria-label="Remove file"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Hidden actual input */}
      <input
        ref={inputRef}
        id={fieldId}
        type="file"
        accept={accept}
        capture={variant === 'photo' ? 'environment' : undefined}
        className="sr-only"
        disabled={disabled}
        onChange={handleChange}
        aria-label={field.label}
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * Renders the correct input element for any of the 9 intake field types.
 *
 * Accessibility:
 * - Every field has a <label> with htmlFor matching the input id
 * - Required fields have a visual indicator and aria-label="required"
 * - Error messages are linked via aria-describedby
 * - File inputs describe accepted types and size limits
 */
export function DynamicField({ field, value, onChange, error, disabled }: DynamicFieldProps) {
  const fieldId = `field-${field.field_key}`;

  const baseInputClass = cn(
    'w-full px-3 py-2.5 text-[13.5px] bg-white rounded-lg outline-none transition-all',
    'border border-slate-200 hover:border-slate-300',
    'focus:border-[#0d1f3c] focus:ring-2 focus:ring-[#0d1f3c]/10',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    error && 'border-red-300 focus:border-red-400 focus:ring-red-100'
  );

  const renderInput = () => {
    switch (field.field_type) {
      case 'text':
        return (
          <input
            id={fieldId}
            type="text"
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder ?? undefined}
            disabled={disabled}
            required={field.is_required}
            className={baseInputClass}
            aria-invalid={!!error}
          />
        );

      case 'textarea':
        return (
          <textarea
            id={fieldId}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder ?? undefined}
            disabled={disabled}
            required={field.is_required}
            rows={4}
            className={cn(baseInputClass, 'resize-y min-h-[100px]')}
            aria-invalid={!!error}
          />
        );

      case 'number':
        return (
          <input
            id={fieldId}
            type="number"
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder ?? undefined}
            disabled={disabled}
            required={field.is_required}
            min={field.validation_rules?.min}
            max={field.validation_rules?.max}
            className={baseInputClass}
            aria-invalid={!!error}
          />
        );

      case 'date':
        return (
          <input
            id={fieldId}
            type="date"
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            required={field.is_required}
            className={baseInputClass}
            aria-invalid={!!error}
          />
        );

      case 'select':
        return (
          <select
            id={fieldId}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            required={field.is_required}
            className={cn(baseInputClass, 'cursor-pointer')}
            aria-invalid={!!error}
          >
            <option value="">{field.placeholder ?? 'Select an option'}</option>
            {(field.options ?? []).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        );

      case 'checkbox':
        return (
          <div className="flex items-center gap-3">
            <input
              id={fieldId}
              type="checkbox"
              checked={(value as boolean) ?? false}
              onChange={(e) => onChange(e.target.checked)}
              disabled={disabled}
              required={field.is_required}
              className="w-4 h-4 rounded border-slate-300 text-[#0d1f3c] focus:ring-[#0d1f3c]/20 cursor-pointer"
              aria-invalid={!!error}
            />
            <span className="text-[13px] text-slate-600">{field.placeholder ?? field.label}</span>
          </div>
        );

      case 'file':
        return (
          <FileField
            fieldId={fieldId}
            field={field}
            value={value as File | null}
            onChange={onChange as (f: File | null) => void}
            error={error}
            disabled={disabled}
            variant="file"
          />
        );

      case 'image':
        return (
          <FileField
            fieldId={fieldId}
            field={field}
            value={value as File | null}
            onChange={onChange as (f: File | null) => void}
            error={error}
            disabled={disabled}
            variant="image"
          />
        );

      case 'photo':
        return (
          <FileField
            fieldId={fieldId}
            field={field}
            value={value as File | null}
            onChange={onChange as (f: File | null) => void}
            error={error}
            disabled={disabled}
            variant="photo"
          />
        );

      default:
        return (
          <input
            id={fieldId}
            type="text"
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder ?? undefined}
            disabled={disabled}
            className={baseInputClass}
          />
        );
    }
  };

  // Checkbox has its own label layout — render without wrapper label
  if (field.field_type === 'checkbox') {
    return (
      <FieldWrapper
        fieldId={fieldId}
        label={field.label}
        isRequired={field.is_required}
        helpText={field.help_text}
        error={error}
      >
        {renderInput()}
      </FieldWrapper>
    );
  }

  return (
    <FieldWrapper
      fieldId={fieldId}
      label={field.label}
      isRequired={field.is_required}
      helpText={field.help_text}
      error={error}
    >
      {renderInput()}
    </FieldWrapper>
  );
}

export default DynamicField;
