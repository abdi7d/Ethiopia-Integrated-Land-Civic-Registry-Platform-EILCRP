import api from "../api";
import type { StepDocument } from "./stepDocuments";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ServiceStep {
  id: number;
  service_id: number;
  step_order: number;
  title: string;
  instructions: string | null;
  step_type: string;
  office_name: string | null;
  office_location: string | null;
  office_contacts: Record<string, string> | null;
  is_optional: boolean;
  documents?: StepDocument[];
  created_at: string;
  updated_at: string;
}

export interface CreateStepPayload {
  step_order?: number;
  title: string;
  instructions?: string;
  step_type: string;
  office_name?: string;
  office_location?: string;
  office_contacts?: Record<string, string> | null;
  is_optional?: boolean;
}

export interface UpdateStepPayload {
  step_order?: number;
  title?: string;
  instructions?: string;
  step_type?: string;
  office_name?: string;
  office_location?: string;
  office_contacts?: Record<string, string> | null; // null explicitly clears contacts
  is_optional?: boolean;
}

export interface ReorderItem {
  id: number;
  step_order: number;
}

// ─── Step type options ────────────────────────────────────────────────────────

export const STEP_TYPES = [
  { value: "submission",  label: "Submission",  description: "Citizen submits documents" },
  { value: "payment",     label: "Payment",     description: "Fee payment required" },
  { value: "inspection",  label: "Inspection",  description: "Site or document inspection" },
  { value: "review",      label: "Review",      description: "Officer reviews application" },
  { value: "approval",    label: "Approval",    description: "Managerial approval" },
  { value: "collection",  label: "Collection",  description: "Citizen collects output" },
  { value: "notification",label: "Notification","description": "Citizen is notified" },
  { value: "other",       label: "Other",       description: "Custom step type" },
] as const;

// ─── API ──────────────────────────────────────────────────────────────────────

export const serviceStepApi = {
  getAll: async (serviceId: number): Promise<ServiceStep[]> => {
    const { data } = await api.get(`/admin/services/${serviceId}/steps`);
    return data.data;
  },

  getById: async (serviceId: number, stepId: number): Promise<ServiceStep> => {
    const { data } = await api.get(`/admin/services/${serviceId}/steps/${stepId}`);
    return data.data;
  },

  create: async (serviceId: number, payload: CreateStepPayload): Promise<ServiceStep> => {
    const { data } = await api.post(`/admin/services/${serviceId}/steps`, payload);
    return data.data;
  },

  update: async (serviceId: number, stepId: number, payload: UpdateStepPayload): Promise<ServiceStep> => {
    const { data } = await api.put(`/admin/services/${serviceId}/steps/${stepId}`, payload);
    return data.data;
  },

  delete: async (serviceId: number, stepId: number): Promise<void> => {
    await api.delete(`/admin/services/${serviceId}/steps/${stepId}`);
  },

  reorder: async (serviceId: number, steps: ReorderItem[]): Promise<ServiceStep[]> => {
    const { data } = await api.post(`/admin/services/${serviceId}/steps/reorder`, { steps });
    return data.data;
  },
};
