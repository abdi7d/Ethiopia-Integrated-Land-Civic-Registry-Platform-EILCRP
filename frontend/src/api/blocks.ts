import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';
import type { Jurisdiction } from './jurisdictions';
import type { Road } from './roads';

export interface Block {
  id: number;
  jurisdiction_id: number;
  road_id: number | null;
  name: string;
  code: string;
  full_path_code: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  boundary_wkt?: string | null;
  polygon_geojson?: Record<string, any> | string | null;
  boundary_geojson?: Record<string, any> | string | null;
  is_active: boolean;
  houses_count?: number;       // legacy — kept for backward compatibility
  properties_count?: number;   // new name after rename
  jurisdiction?: Jurisdiction;
  road?: Road;
  created_at: string;
  updated_at: string;
}

export interface BlockFilters extends PaginationParams {
  search?: string;
  jurisdiction_id?: number;
  road_id?: number;
  status?: 'active' | 'inactive' | '';
  sort?: 'name' | 'code' | 'created_at';
  direction?: 'asc' | 'desc';
}

export interface CreateBlockPayload {
  jurisdiction_id: number;
  road_id?: number | null;
  name: string;
  code: string;
  description?: string;
  latitude?: number | null;
  longitude?: number | null;
  is_active?: boolean;
}

export type UpdateBlockPayload = Partial<CreateBlockPayload>;

export const blockApi = {
  getAll: async (filters?: BlockFilters): Promise<PaginatedResponse<Block>> => {
    const params: Record<string, string> = {};
    if (filters?.search)          params.search          = filters.search;
    if (filters?.jurisdiction_id) params.jurisdiction_id = String(filters.jurisdiction_id);
    if (filters?.road_id)         params.road_id         = String(filters.road_id);
    if (filters?.status)          params.status          = filters.status;
    if (filters?.sort)            params.sort            = filters.sort;
    if (filters?.direction)       params.direction       = filters.direction;
    if (filters?.page)            params.page            = String(filters.page);
    if (filters?.per_page)        params.per_page        = String(filters.per_page);
    const { data } = await api.get('/admin/blocks', { params });
    return { data: data.data, meta: data.meta };
  },
  getById: async (id: number): Promise<Block> => {
    const { data } = await api.get(`/admin/blocks/${id}`);
    return data.data;
  },
  create: async (payload: CreateBlockPayload): Promise<Block> => {
    const { data } = await api.post('/admin/blocks', payload);
    return data.data;
  },
  update: async (id: number, payload: UpdateBlockPayload): Promise<Block> => {
    const { data } = await api.put(`/admin/blocks/${id}`, payload);
    return data.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/blocks/${id}`);
  },
  getRoads: async (id: number): Promise<Array<{ id: number; name: string; road_type: string; code: string | null; is_primary: boolean; is_active: boolean; jurisdiction?: { id: number; name: string } | null }>> => {
    const { data } = await api.get(`/admin/blocks/${id}/roads`);
    return data.data ?? [];
  },
  syncRoads: async (id: number, payload: { road_ids: number[]; primary_road_id?: number | null }): Promise<Block> => {
    const { data } = await api.post(`/admin/blocks/${id}/roads`, payload);
    return data.data;
  },
};
