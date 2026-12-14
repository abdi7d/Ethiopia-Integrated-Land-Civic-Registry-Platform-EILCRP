/**
 * Admin application API — uses the admin axios instance (la_token).
 * All endpoints are under /api/admin/applications.
 */
import api from '../api';
import type { PaginatedResponse } from './pagination';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminApplicationStatus {
  value: string;
  label: string;
  allowed_transitions?: Array<{ value: string; label: string }>;
}

export interface AdminApplicationListItem {
  id: number;
  reference_no: string;
  status: AdminApplicationStatus;
  is_terminal: boolean;
  is_citizen_actionable: boolean;
  is_overdue: boolean;
  service: { id: number; name: string; slug: string };
  citizen: { id: number; name: string; email: string };
  assigned_officer: { id: number; name: string } | null;
  submitted_at: string | null;
  due_at: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminApplicationDocument {
  id: number;
  application_step_id: number | null;
  document: { id: number; name: string; code: string };
  original_filename: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  temporary_url: string | null;
  review_status: { value: string; label: string };
  rejection_reason: string | null;
  review_note: string | null;
  reviewed_by: { id: number; name: string } | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminApplicationStep {
  id: number;
  status: { value: string; label: string };
  service_step: {
    id: number;
    title: string;
    instructions: string | null;
    step_type: string;
    step_order: number;
    is_optional: boolean;
    required_documents: Array<{
      document_id: number;
      name: string;
      code: string;
      is_required: boolean;
      allowed_file_types: string[] | null;
      max_file_size_kb: number | null;
    }>;
  };
  documents: AdminApplicationDocument[];
  officer_note: string | null;
  completed_by: { id: number; name: string } | null;
  completed_at: string | null;
  created_at: string;
}

export interface AdminApplicationNote {
  id: number;
  note: string;
  is_visible_to_citizen: boolean;
  created_by: { id: number; name: string };
  created_at: string;
  updated_at: string;
}

export interface AdminApplicationStatusLog {
  id: number;
  old_status: { value: string; label: string } | null;
  new_status: { value: string; label: string };
  actor_name: string;
  note: string | null;
  created_at: string;
}

export interface AdminApplicationFieldValue {
  id: number;
  intake_field: { id: number; field_key: string; label: string; field_type: string };
  value_text: string | null;
  original_filename: string | null;
  mime_type: string | null;
  file_size_bytes: number | null;
  temporary_url: string | null;
}

export interface AdminApplicationDetail extends AdminApplicationListItem {
  rejection_reason: string | null;
  service_version_at_submission: number;
  closed_by: { id: number; name: string } | null;
  field_values: AdminApplicationFieldValue[];
  steps: AdminApplicationStep[];
  status_logs: AdminApplicationStatusLog[];
  notes: AdminApplicationNote[];
  submitted_at: string | null;
  decided_at: string | null;
  closed_at: string | null;
  due_at: string | null;
}

export interface AdminApplicationFilters {
  status?: string[];
  search?: string;
  service_id?: number;
  assigned_to?: number;
  date_from?: string;
  date_to?: string;
  overdue?: boolean;
  unassigned?: boolean;
  page?: number;
  per_page?: number;
}

// ─── API functions ────────────────────────────────────────────────────────────

export const adminApplicationApi = {
  list: async (filters: AdminApplicationFilters = {}): Promise<PaginatedResponse<AdminApplicationListItem>> => {
    const params: Record<string, string | string[]> = {};
    if (filters.status?.length)  params['status[]'] = filters.status;
    if (filters.search)          params.search      = filters.search;
    if (filters.service_id)      params.service_id  = String(filters.service_id);
    if (filters.assigned_to)     params.assigned_to = String(filters.assigned_to);
    if (filters.date_from)       params.date_from   = filters.date_from;
    if (filters.date_to)         params.date_to     = filters.date_to;
    if (filters.overdue)         params.overdue     = '1';
    if (filters.unassigned)      params.unassigned  = '1';
    if (filters.page)            params.page        = String(filters.page);
    if (filters.per_page)        params.per_page    = String(filters.per_page);

    const { data } = await api.get('/admin/applications', { params });
    return { data: data.data, meta: data.meta };
  },

  get: async (id: number): Promise<AdminApplicationDetail> => {
    const { data } = await api.get(`/admin/applications/${id}`);
    return data.data;
  },

  assign: async (id: number, userId: number): Promise<AdminApplicationListItem> => {
    const { data } = await api.post(`/admin/applications/${id}/assign`, { user_id: userId });
    return data.data;
  },

  transition: async (
    id: number,
    payload: { status: string; note?: string; rejection_reason?: string }
  ): Promise<AdminApplicationListItem> => {
    const { data } = await api.post(`/admin/applications/${id}/transition`, payload);
    return data.data;
  },

  reviewDocument: async (
    documentId: number,
    payload: { review_status: string; rejection_reason?: string; review_note?: string }
  ): Promise<AdminApplicationDocument> => {
    const { data } = await api.post(`/admin/application-documents/${documentId}/review`, payload);
    return data.data;
  },

  addNote: async (
    applicationId: number,
    payload: { note: string; is_visible_to_citizen: boolean }
  ): Promise<AdminApplicationNote> => {
    const { data } = await api.post(`/admin/applications/${applicationId}/notes`, payload);
    return data.data;
  },

  updateStep: async (
    stepId: number,
    payload: { status: string; officer_note?: string }
  ): Promise<AdminApplicationStep> => {
    const { data } = await api.put(`/admin/application-steps/${stepId}`, payload);
    return data.data;
  },
};
