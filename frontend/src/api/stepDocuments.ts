import api from "../api";
import type { Document } from "./documents";

// ─── Types ────────────────────────────────────────────────────────────────────

/** A document as it appears attached to a step — includes pivot overrides */
export interface StepDocument extends Document {
  pivot: {
    is_required: boolean;
    max_file_size_kb: number | null;
    allowed_file_types: string[];
  };
  /** Resolved effective values (step override ?? document default) */
  effective_max_file_size_kb: number | null;
  effective_allowed_file_types: string[];
}

export interface AttachDocumentPayload {
  document_id: number;
  is_required?: boolean;
  max_file_size_kb?: number | null;
  allowed_file_types?: string[] | null;
}

export interface UpdateStepDocumentPayload {
  is_required?: boolean;
  max_file_size_kb?: number | null;
  allowed_file_types?: string[] | null;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const stepDocumentApi = {
  attach: async (
    serviceId: number,
    stepId: number,
    payload: AttachDocumentPayload
  ): Promise<StepDocument> => {
    const { data } = await api.post(
      `/admin/services/${serviceId}/steps/${stepId}/documents`,
      payload
    );
    return data.data;
  },

  update: async (
    serviceId: number,
    stepId: number,
    documentId: number,
    payload: UpdateStepDocumentPayload
  ): Promise<StepDocument> => {
    const { data } = await api.put(
      `/admin/services/${serviceId}/steps/${stepId}/documents/${documentId}`,
      payload
    );
    return data.data;
  },

  detach: async (
    serviceId: number,
    stepId: number,
    documentId: number
  ): Promise<void> => {
    await api.delete(
      `/admin/services/${serviceId}/steps/${stepId}/documents/${documentId}`
    );
  },
};
