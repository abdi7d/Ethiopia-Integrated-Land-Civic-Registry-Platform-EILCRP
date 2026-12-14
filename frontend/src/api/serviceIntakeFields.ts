import api from '../api';

export interface IntakeField {
  id: number;
  service_id: number;
  field_key: string;
  label: string;
  field_type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox' | 'file' | 'image' | 'photo';
  placeholder: string | null;
  help_text: string | null;
  is_required: boolean;
  sort_order: number;
  options: string[] | null;
  validation_rules: Record<string, unknown> | null;
  allowed_file_types: string[] | null;
  max_file_size_kb: number | null;
  created_at: string;
  updated_at: string;
}

export interface IntakeFieldPayload {
  field_key: string;
  label: string;
  field_type: IntakeField['field_type'];
  placeholder?: string;
  help_text?: string;
  is_required?: boolean;
  sort_order?: number;
  options?: string[];
  validation_rules?: Record<string, unknown>;
  allowed_file_types?: string[];
  max_file_size_kb?: number | null;
}

export const intakeFieldApi = {
  list: async (serviceId: number): Promise<IntakeField[]> => {
    const { data } = await api.get(`/admin/services/${serviceId}/intake-fields`);
    return data.data;
  },

  create: async (serviceId: number, payload: IntakeFieldPayload): Promise<IntakeField> => {
    const { data } = await api.post(`/admin/services/${serviceId}/intake-fields`, payload);
    return data.data;
  },

  update: async (serviceId: number, fieldId: number, payload: Partial<IntakeFieldPayload>): Promise<IntakeField> => {
    const { data } = await api.put(`/admin/services/${serviceId}/intake-fields/${fieldId}`, payload);
    return data.data;
  },

  delete: async (serviceId: number, fieldId: number): Promise<void> => {
    await api.delete(`/admin/services/${serviceId}/intake-fields/${fieldId}`);
  },

  reorder: async (serviceId: number, fields: { id: number; sort_order: number }[]): Promise<IntakeField[]> => {
    const { data } = await api.post(`/admin/services/${serviceId}/intake-fields/reorder`, { fields });
    return data.data;
  },
};
