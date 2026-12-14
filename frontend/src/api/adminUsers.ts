import api from '../api';
import type { PaginatedResponse } from './pagination';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  roles: string[];
}

export interface AdminUsersParams {
  page?: number;
  role?: string;
  per_page?: number;
}

// ─── API functions ────────────────────────────────────────────────────────────

export const adminUsersApi = {
  /**
   * Fetch a paginated list of admin users, optionally filtered by Spatie role.
   * Used by officer assignment dropdowns and filter panels.
   */
  list: async (params: AdminUsersParams = {}): Promise<PaginatedResponse<AdminUser>> => {
    const queryParams: Record<string, string> = {};
    if (params.page)     queryParams.page     = String(params.page);
    if (params.role)     queryParams.role     = params.role;
    if (params.per_page) queryParams.per_page = String(params.per_page);

    const { data } = await api.get('/admin/users', { params: queryParams });
    return { data: data.data, meta: data.meta };
  },
};
