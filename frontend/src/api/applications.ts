/*
 * Frontend patterns confirmed by reading the codebase:
 * - publicApi (axios with user_token) for all citizen API calls
 * - TanStack Query (useQuery + useMutation) for all data fetching
 * - Zustand (usePublicAuthStore) for auth state only
 * - react-hook-form for forms
 * - react-hot-toast for notifications
 * - react-router-dom v7 for routing
 * - Tailwind CSS + shadcn/ui components
 * - Dashboard routes under /dashboard/* protected by PublicProtectedRoute
 * - Admin routes under /la/* (separate admin SPA)
 * - API responses: { status, message, data, meta? }
 */

import publicApi from './public/publicApi';
import type { PaginatedResponse } from './pagination';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApplicationStatus {
  value: string;
  label: string;
}

export interface ApplicationService {
  id: number;
  name: string;
  slug: string;
  fee?: string | null;
  description?: string | null;
  days_max?: number | null;
}

export interface ApplicationListItem {
  id: number;
  reference_no: string;
  status: ApplicationStatus;
  is_terminal: boolean;
  is_citizen_actionable: boolean;
  is_overdue: boolean;
  progress: { completed: number; total: number; percent: number } | null;
  service: ApplicationService;
  submitted_at: string | null;
  due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDocument {
  id: number;
  application_step_id: number | null;
  document: { id: number; name: string; code: string };
  original_filename: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  temporary_url: string | null;
  review_status: { value: string; label: string };
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationStep {
  id: number;
  status: { value: string; label: string };
  service_step: {
    id: number;
    title: string;
    instructions: string | null;
    step_type: string;
    step_order: number;
    is_optional: boolean;
    office_name: string | null;
    office_location: string | null;
    office_contacts: Record<string, string> | null;
    required_documents: Array<{
      document_id: number;
      name: string;
      code: string;
      is_required: boolean;
      allowed_file_types: string[] | null;
      max_file_size_kb: number | null;
    }>;
  };
  documents: ApplicationDocument[];
  completed_at: string | null;
  created_at: string;
}

export interface ApplicationFieldValue {
  id: number;
  intake_field: {
    id: number;
    field_key: string;
    label: string;
    field_type: string;
  };
  value_text: string | null;
  original_filename: string | null;
  mime_type: string | null;
  file_size_bytes: number | null;
  temporary_url: string | null;
}

export interface ApplicationStatusLog {
  id: number;
  old_status: { value: string; label: string } | null;
  new_status: { value: string; label: string };
  actor_name: string;
  note: string | null;
  created_at: string;
}

export interface ApplicationNote {
  id: number;
  note: string;
  is_visible_to_citizen: boolean;
  created_by: { id: number; name: string };
  created_at: string;
  updated_at: string;
}

export interface ApplicationDetail extends ApplicationListItem {
  rejection_reason: string | null;
  field_values: ApplicationFieldValue[];
  steps: ApplicationStep[];
  status_logs: ApplicationStatusLog[];
  notes: ApplicationNote[];
  submitted_at: string | null;
  decided_at: string | null;
  due_at: string | null;
}

export interface IntakeField {
  id: number;
  field_key: string;
  label: string;
  field_type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox' | 'file' | 'image' | 'photo';
  placeholder: string | null;
  help_text: string | null;
  is_required: boolean;
  sort_order: number;
  options: string[] | null;
  allowed_file_types: string[] | null;
  max_file_size_kb: number | null;
  validation_rules?: { min?: number; max?: number } | null;
}

export interface Step1Document {
  document_id: number;
  name: string;
  code: string;
  help_text: string | null;
  is_required: boolean;
  allowed_file_types: string[] | null;
  max_file_size_kb: number | null;
}

export interface ApplyFormData {
  service: ApplicationService;
  intake_fields: IntakeField[];
  step_1_documents: Step1Document[];
}

export interface DashboardSummary {
  active_count: number;
  pending_actions_count: number;
  approved_today_count: number;
}

// ─── API functions ────────────────────────────────────────────────────────────

export const applicationApi = {
  /** Fetch dashboard summary counts (stat cards) — lightweight, no pagination */
  getDashboardSummary: async (): Promise<DashboardSummary> => {
    const { data } = await publicApi.get('/citizen/dashboard/summary');
    return data.data;
  },

  /** Fetch the apply form data (intake fields + step-1 documents) */
  getApplyForm: async (serviceSlug: string): Promise<ApplyFormData> => {
    const { data } = await publicApi.get(`/citizen/services/${serviceSlug}/apply`);
    return data.data;
  },

  /** Submit a new application (multipart/form-data) */
  submit: async (serviceSlug: string, formData: FormData): Promise<ApplicationListItem> => {
    const { data } = await publicApi.post(`/citizen/services/${serviceSlug}/apply`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  /** Get the citizen's own applications (paginated, with optional filters) */
  list: async (filters: {
    status?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    per_page?: number;
  } = {}): Promise<PaginatedResponse<ApplicationListItem>> => {
    const params: Record<string, string> = {};
    if (filters.status)    params.status    = filters.status;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to)   params.date_to   = filters.date_to;
    if (filters.page)      params.page      = String(filters.page);
    if (filters.per_page)  params.per_page  = String(filters.per_page);

    const { data } = await publicApi.get('/citizen/applications', { params });
    return { data: data.data, meta: data.meta };
  },

  /** Get a single application detail */
  get: async (id: number): Promise<ApplicationDetail> => {
    const { data } = await publicApi.get(`/citizen/applications/${id}`);
    return data.data;
  },

  /** Re-upload a rejected document */
  reuploadDocument: async (documentId: number, file: File): Promise<ApplicationDocument> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await publicApi.post(
      `/citizen/application-documents/${documentId}/reupload`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data.data;
  },

  /** Upload a document for a specific step (when step is awaiting_citizen) */
  uploadStepDocument: async (applicationId: number, stepId: number, documentId: number, file: File): Promise<ApplicationDocument> => {
    const formData = new FormData();
    formData.append('document_id', String(documentId));
    formData.append('file', file);
    const { data } = await publicApi.post(
      `/citizen/applications/${applicationId}/steps/${stepId}/documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data.data;
  },
};
