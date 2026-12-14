import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';

export interface AuditLogEntry {
  id: number;
  action: string;
  action_label: string;
  model_type: string;
  model_id: number;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user: { id: number; name: string } | null;
  created_at: string;
  created_at_human: string;
}

export interface AuditLogFilters extends PaginationParams {
  model_type?: string;
  model_id?: number;
  action?: string;
  user_id?: number;
}

export const auditLogApi = {
  getAll: async (filters?: AuditLogFilters): Promise<PaginatedResponse<AuditLogEntry>> => {
    const params: Record<string, string> = {};
    if (filters?.model_type) params.model_type = filters.model_type;
    if (filters?.model_id)   params.model_id   = String(filters.model_id);
    if (filters?.action)     params.action     = filters.action;
    if (filters?.user_id)    params.user_id    = String(filters.user_id);
    if (filters?.page)       params.page       = String(filters.page);
    if (filters?.per_page)   params.per_page   = String(filters.per_page);
    const { data } = await api.get('/admin/audit-logs', { params });
    return { data: data.data, meta: data.meta };
  },
};
