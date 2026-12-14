/**
 * ServiceIntakeFields — Manage intake fields for a service.
 * Accessed via /la/dashboard/services/:id/intake-fields
 */

import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Trash2, GripVertical, Save, X, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  useIntakeFields,
  useCreateIntakeField,
  useUpdateIntakeField,
  useDeleteIntakeField,
} from '../../../hooks/useServiceIntakeFields';
import { useService } from '../../../hooks/useServices';
import type { IntakeField, IntakeFieldPayload } from '../../../api/serviceIntakeFields';

// ─── Field editor modal ───────────────────────────────────────────────────────

interface FieldEditorProps {
  field: IntakeField | null;
  serviceId: number;
  onClose: () => void;
}

function FieldEditor({ field, serviceId, onClose }: FieldEditorProps) {
  const createMutation = useCreateIntakeField(serviceId);
  const updateMutation = useUpdateIntakeField(serviceId);
  const isEditing = !!field;
  const isPending = createMutation.isPending || updateMutation.isPending;

  const { register, handleSubmit, watch, formState: { errors } } = useForm<IntakeFieldPayload & { options_text: string; allowed_types_text: string }>({
    defaultValues: {
      field_key:          field?.field_key ?? '',
      label:              field?.label ?? '',
      field_type:         field?.field_type ?? 'text',
      placeholder:        field?.placeholder ?? '',
      help_text:          field?.help_text ?? '',
      is_required:        field?.is_required ?? true,
      sort_order:         field?.sort_order ?? 0,
      options_text:       field?.options?.join(', ') ?? '',
      allowed_types_text: field?.allowed_file_types?.join(', ') ?? '',
      max_file_size_kb:   field?.max_file_size_kb ?? undefined,
    },
  });

  const fieldType = watch('field_type');
  const isFileType = ['file', 'image', 'photo'].includes(fieldType);
  const isSelect = fieldType === 'select';

  const onSubmit = (values: IntakeFieldPayload & { options_text: string; allowed_types_text: string }) => {
    const payload: IntakeFieldPayload = {
      field_key:          values.field_key,
      label:              values.label,
      field_type:         values.field_type,
      placeholder:        values.placeholder || undefined,
      help_text:          values.help_text || undefined,
      is_required:        values.is_required,
      sort_order:         values.sort_order,
      options:            isSelect && values.options_text
        ? values.options_text.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined,
      allowed_file_types: isFileType && values.allowed_types_text
        ? values.allowed_types_text.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
        : undefined,
      max_file_size_kb:   isFileType && values.max_file_size_kb ? Number(values.max_file_size_kb) : undefined,
    };

    if (isEditing && field) {
      updateMutation.mutate({ fieldId: field.id, payload }, { onSuccess: onClose });
    } else {
      createMutation.mutate(payload, { onSuccess: onClose });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" role="dialog" aria-modal="true">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-app-dark">
            {isEditing ? 'Edit Field' : 'Add Field'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="field_key" className="text-[12px] font-semibold text-slate-600 block mb-1">
                Field Key * <span className="text-slate-400 font-normal">(machine name, e.g. full_name)</span>
              </label>
              <input
                id="field_key"
                {...register('field_key', {
                  required: 'Field key is required',
                  pattern: { value: /^[a-z][a-z0-9_]*$/, message: 'Lowercase letters, numbers, underscores only' },
                })}
                placeholder="full_name"
                disabled={isEditing}
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c] disabled:bg-slate-50 disabled:text-slate-400"
              />
              {errors.field_key && <p className="text-[11px] text-red-500 mt-1">{errors.field_key.message}</p>}
            </div>

            <div>
              <label htmlFor="field_type" className="text-[12px] font-semibold text-slate-600 block mb-1">
                Field Type *
              </label>
              <select
                id="field_type"
                {...register('field_type')}
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c]"
              >
                <option value="text">Text</option>
                <option value="textarea">Textarea (long text)</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
                <option value="select">Select (dropdown)</option>
                <option value="checkbox">Checkbox (yes/no)</option>
                <option value="file">File Upload</option>
                <option value="image">Image Upload</option>
                <option value="photo">Photo (with camera)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="label" className="text-[12px] font-semibold text-slate-600 block mb-1">
              Label (shown to citizen) *
            </label>
            <input
              id="label"
              {...register('label', { required: 'Label is required' })}
              placeholder="Full Legal Name"
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c]"
            />
            {errors.label && <p className="text-[11px] text-red-500 mt-1">{errors.label.message}</p>}
          </div>

          <div>
            <label htmlFor="placeholder" className="text-[12px] font-semibold text-slate-600 block mb-1">
              Placeholder
            </label>
            <input
              id="placeholder"
              {...register('placeholder')}
              placeholder="Enter your full name as it appears on your ID"
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c]"
            />
          </div>

          <div>
            <label htmlFor="help_text" className="text-[12px] font-semibold text-slate-600 block mb-1">
              Help Text <span className="text-slate-400 font-normal">(shown below the input)</span>
            </label>
            <textarea
              id="help_text"
              {...register('help_text')}
              rows={2}
              placeholder="Additional instructions for the citizen..."
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c] resize-none"
            />
          </div>

          {isSelect && (
            <div>
              <label htmlFor="options_text" className="text-[12px] font-semibold text-slate-600 block mb-1">
                Options <span className="text-slate-400 font-normal">(comma-separated)</span>
              </label>
              <input
                id="options_text"
                {...register('options_text')}
                placeholder="Option A, Option B, Option C"
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c]"
              />
            </div>
          )}

          {isFileType && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="allowed_types_text" className="text-[12px] font-semibold text-slate-600 block mb-1">
                  Allowed File Types <span className="text-slate-400 font-normal">(comma-separated)</span>
                </label>
                <input
                  id="allowed_types_text"
                  {...register('allowed_types_text')}
                  placeholder="pdf, jpg, png"
                  className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c]"
                />
              </div>
              <div>
                <label htmlFor="max_file_size_kb" className="text-[12px] font-semibold text-slate-600 block mb-1">
                  Max File Size (KB)
                </label>
                <input
                  id="max_file_size_kb"
                  {...register('max_file_size_kb')}
                  type="number"
                  placeholder="2048"
                  className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:border-[#0d1f3c]"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              {...register('is_required')}
              className="w-4 h-4 rounded border-slate-300 text-[#0d1f3c]"
            />
            <span className="text-[13px] font-semibold text-slate-600">Required field</span>
          </label>

          <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg text-[13px] font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 py-2.5 rounded-lg text-[13px] font-bold text-white bg-[#0d1f3c] hover:bg-[#1a3a5c] transition-colors disabled:opacity-60"
            >
              {isPending ? 'Saving...' : <><Save size={13} className="inline mr-1.5" />{isEditing ? 'Update Field' : 'Add Field'}</>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const ServiceIntakeFields = () => {
  const { id } = useParams<{ id: string }>();
  const serviceId = Number(id);

  const { data: service, isLoading: serviceLoading } = useService(serviceId);
  const { data: fields = [], isLoading: fieldsLoading, error } = useIntakeFields(serviceId);
  const deleteMutation = useDeleteIntakeField(serviceId);

  const [editingField, setEditingField] = useState<IntakeField | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  const handleAdd = () => { setEditingField(null); setShowEditor(true); };
  const handleEdit = (field: IntakeField) => { setEditingField(field); setShowEditor(true); };
  const handleDelete = (field: IntakeField) => {
    if (confirm(`Delete field "${field.label}"? This cannot be undone.`)) {
      deleteMutation.mutate(field.id);
    }
  };

  const isLoading = serviceLoading || fieldsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            to={`/la/dashboard/services/${serviceId}/edit`}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-400 hover:text-[#0d1f3c] transition-colors mb-2"
          >
            <ArrowLeft size={13} /> Back to service
          </Link>
          <h1 className="text-[20px] font-black text-app-dark">Intake Fields</h1>
          <p className="text-[12px] text-slate-500 mt-0.5">
            {service?.name} — {fields.length} field{fields.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-bold text-white bg-[#0d1f3c] hover:bg-[#1a3a5c] transition-colors"
        >
          <Plus size={14} /> Add Field
        </button>
      </div>

      {/* Field editor modal */}
      {showEditor && (
        <FieldEditor
          field={editingField}
          serviceId={serviceId}
          onClose={() => setShowEditor(false)}
        />
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
          <AlertCircle size={16} className="text-red-500 shrink-0" />
          <p className="text-[13px] text-red-700">Failed to load intake fields.</p>
        </div>
      )}

      {/* Empty state */}
      {!error && fields.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-[14px] font-semibold text-slate-600 mb-2">No intake fields yet</p>
          <p className="text-[12px] text-slate-400 mb-6 max-w-sm mx-auto">
            Intake fields are the form inputs citizens fill when applying for this service.
            Add fields like "Full Name", "Business Type", "Date of Birth", etc.
          </p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-[13px] font-bold text-white bg-[#0d1f3c] hover:bg-[#1a3a5c] transition-colors"
          >
            <Plus size={14} /> Add First Field
          </button>
        </div>
      )}

      {/* Fields list */}
      {fields.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {fields.map((field, idx) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="text-slate-300 cursor-grab">
                <GripVertical size={16} />
              </div>

              <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-[11px] font-bold text-slate-500 shrink-0">
                {idx + 1}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <p className="text-[14px] font-semibold text-app-dark">{field.label}</p>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100 uppercase tracking-wide">
                    {field.field_type}
                  </span>
                  {field.is_required ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-600 border border-red-100 uppercase tracking-wide">
                      Required
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-50 text-slate-400 border border-slate-200 uppercase tracking-wide">
                      Optional
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 font-mono">{field.field_key}</p>
                {field.help_text && (
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-md">{field.help_text}</p>
                )}
                {field.options && field.options.length > 0 && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Options: {field.options.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleEdit(field)}
                  className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(field)}
                  disabled={deleteMutation.isPending}
                  className="p-1.5 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-40"
                  aria-label={`Delete ${field.label}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Info note */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
        <span className="text-blue-500 shrink-0 mt-0.5 text-[14px]">ℹ</span>
        <div>
          <p className="text-[12px] font-semibold text-blue-800 mb-0.5">How intake fields work</p>
          <p className="text-[12px] text-blue-700 leading-relaxed">
            These fields appear on the citizen-facing application form in the order shown above.
            The <strong>field key</strong> is used internally and cannot be changed after creation.
            Required fields must be filled before the citizen can submit.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ServiceIntakeFields;
