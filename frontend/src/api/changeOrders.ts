import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';
import type { Jurisdiction, JurisdictionHierarchyVersion, JurisdictionBoundaryVersion } from './jurisdictions';

export type ChangeOrderType =
  | 'rename'
  | 'reclassify'
  | 'reparent'
  | 'boundary_revision'
  | 'merge'
  | 'split'
  | 'partial_transfer'
  | 'dissolution'
  | 'activation';

export type ChangeOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'revoked';

export interface JurisdictionLineageRecord {
  id: number;
  change_order_id: number;
  predecessor_id: number;
  successor_id: number;
  transition_type: string;
  effective_date: string;
  percentage_allocated?: number;
  notes?: string;
  predecessor?: Jurisdiction;
  successor?: Jurisdiction;
}

export interface JurisdictionChangeOrder {
  id: number;
  order_number: string;
  title: string;
  change_type: ChangeOrderType;
  status: ChangeOrderStatus;
  legal_reference_number?: string | null;
  legal_document_url?: string | null;
  proposed_effective_date: string;
  effective_date?: string | null;
  published_at?: string | null;
  reason?: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
  created_by?: number | null;
  approved_by?: number | null;
  rejected_by?: number | null;
  rejection_reason?: string | null;
  creator?: { id: number; name: string; email?: string };
  approver?: { id: number; name: string; email?: string };
  hierarchy_versions?: JurisdictionHierarchyVersion[];
  boundary_versions?: JurisdictionBoundaryVersion[];
  lineage_records?: JurisdictionLineageRecord[];
  hierarchy_versions_count?: number;
  boundary_versions_count?: number;
  lineage_records_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ChangeOrderFilters extends PaginationParams {
  search?: string;
  status?: ChangeOrderStatus | '';
  change_type?: ChangeOrderType | '';
}

export interface CreateChangeOrderPayload {
  change_type: ChangeOrderType;
  title: string;
  legal_reference_number?: string | null;
  legal_document_url?: string | null;
  proposed_effective_date: string;
  effective_date?: string | null;
  reason?: string | null;
  jurisdiction_id?: number | null;
  // Specific payload fields for rename / reclassify / reparent / merge / split / transfer:
  new_name?: string | null;
  new_code?: string | null;
  new_jurisdiction_type_id?: number | null;
  new_parent_id?: number | null;
  destination_jurisdiction_id?: number | null;
  predecessor_ids?: number[];
  successor_id?: number | null;
  successor_ids?: number[];
  auto_execute?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

export interface LineageTransition {
  from: string;
  to: string;
  type: string;
}

export interface ChangeOrderImpactPreview {
  change_type: ChangeOrderType;
  jurisdiction_id?: number | null;
  jurisdiction_name?: string | null;
  old_path?: string;
  proposed_new_path?: string;
  descendant_count: number;
  affected_jurisdictions_count: number;
  affected_properties_count: number;
  affected_roads_count: number;
  lineage_transitions: LineageTransition[];
  validation_warnings: string[];
}

export const changeOrderApi = {
  getAll: async (filters?: ChangeOrderFilters): Promise<PaginatedResponse<JurisdictionChangeOrder>> => {
    const params: Record<string, string> = {};
    if (filters?.search) params.search = filters.search;
    if (filters?.status) params.status = filters.status;
    if (filters?.change_type) params.change_type = filters.change_type;
    if (filters?.page) params.page = String(filters.page);
    if (filters?.per_page) params.per_page = String(filters.per_page);

    const { data } = await api.get('/admin/jurisdiction-change-orders', { params });
    return { data: data.data, meta: data.meta };
  },

  getById: async (id: number | string): Promise<JurisdictionChangeOrder> => {
    const { data } = await api.get(`/admin/jurisdiction-change-orders/${id}`);
    return data.data;
  },

  previewImpact: async (payload: Partial<CreateChangeOrderPayload>): Promise<ChangeOrderImpactPreview> => {
    const { data } = await api.post('/admin/jurisdiction-change-orders/preview-impact', payload);
    return data.data;
  },

  create: async (payload: CreateChangeOrderPayload): Promise<JurisdictionChangeOrder> => {
    const { data } = await api.post('/admin/jurisdiction-change-orders', payload);
    return data.data;
  },

  submit: async (id: number | string): Promise<JurisdictionChangeOrder> => {
    const { data } = await api.post(`/admin/jurisdiction-change-orders/${id}/submit`);
    return data.data;
  },

  approve: async (id: number | string): Promise<JurisdictionChangeOrder> => {
    const { data } = await api.post(`/admin/jurisdiction-change-orders/${id}/approve`);
    return data.data;
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  publish: async (id: number | string, payload?: Record<string, any>): Promise<JurisdictionChangeOrder> => {
    const { data } = await api.post(`/admin/jurisdiction-change-orders/${id}/publish`, payload || {});
    return data.data;
  },

  reject: async (id: number | string, reason: string): Promise<JurisdictionChangeOrder> => {
    const { data } = await api.post(`/admin/jurisdiction-change-orders/${id}/reject`, { reason });
    return data.data;
  },
};
