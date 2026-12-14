import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';

export interface ServiceCategory {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  icon_url: string | null;
  sort_order: number;
  is_active: boolean;
  /** Number of active services in this category — present when loaded via public API */
  services_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateServiceCategoryPayload {
  name: string;
  icon?: File | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface UpdateServiceCategoryPayload {
  name?: string;
  icon?: File | null;
  remove_icon?: boolean;
  sort_order?: number;
  is_active?: boolean;
}

function buildCreateFormData(payload: CreateServiceCategoryPayload): FormData {
  const fd = new FormData();
  fd.append('name', payload.name);
  if (payload.icon instanceof File) fd.append('icon', payload.icon);
  if (payload.sort_order !== undefined) fd.append('sort_order', String(payload.sort_order));
  if (payload.is_active !== undefined) fd.append('is_active', payload.is_active ? '1' : '0');
  return fd;
}

function buildUpdateFormData(payload: UpdateServiceCategoryPayload): FormData {
  const fd = new FormData();
  fd.append('_method', 'PUT');
  if (payload.name !== undefined) fd.append('name', payload.name);
  if (payload.icon instanceof File) fd.append('icon', payload.icon);
  if (payload.remove_icon) fd.append('remove_icon', '1');
  if (payload.sort_order !== undefined) fd.append('sort_order', String(payload.sort_order));
  if (payload.is_active !== undefined) fd.append('is_active', payload.is_active ? '1' : '0');
  return fd;
}

export interface CategoryFilters extends PaginationParams {
  search?: string;
  status?: 'active' | 'inactive' | '';
  sort?: 'sort_order' | 'name' | 'created_at';
  direction?: 'asc' | 'desc';
}

export const serviceCategoryApi = {
  getAll: async (filters?: CategoryFilters): Promise<PaginatedResponse<ServiceCategory>> => {
    const params: Record<string, string> = {};
    if (filters?.search)    params.search    = filters.search;
    if (filters?.status)    params.status    = filters.status;
    if (filters?.sort)      params.sort      = filters.sort;
    if (filters?.direction) params.direction = filters.direction;
    if (filters?.page)      params.page      = String(filters.page);
    if (filters?.per_page)  params.per_page  = String(filters.per_page);
    const { data } = await api.get('/admin/service-categories', { params });
    return { data: data.data, meta: data.meta };
  },

  getById: async (id: number): Promise<ServiceCategory> => {
    const { data } = await api.get(`/admin/service-categories/${id}`);
    return data.data;
  },

  create: async (payload: CreateServiceCategoryPayload): Promise<ServiceCategory> => {
    const { data } = await api.post('/admin/service-categories', buildCreateFormData(payload));
    return data.data;
  },

  update: async (id: number, payload: UpdateServiceCategoryPayload): Promise<ServiceCategory> => {
    const { data } = await api.post(`/admin/service-categories/${id}`, buildUpdateFormData(payload));
    return data.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/service-categories/${id}`);
  },
};
