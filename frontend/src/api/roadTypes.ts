import api from '../api';

export interface RoadTypeDefinition {
  id: number;
  code: string;
  label: string;
  level: number;
  color: string | null;
  allowed_parent_codes: string[];
  code_prefix: string | null;
  is_active: boolean;
  sort_order: number;
  roads_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateRoadTypePayload {
  code: string;
  label: string;
  level: number;
  color?: string | null;
  allowed_parent_codes?: string[];
  code_prefix?: string | null;
  is_active?: boolean;
  sort_order?: number;
}

export type UpdateRoadTypePayload = Partial<CreateRoadTypePayload>;

export const roadTypeApi = {
  getAll: async (): Promise<RoadTypeDefinition[]> => {
    const { data } = await api.get('/admin/road-type-definitions');
    return data.data ?? [];
  },
  create: async (payload: CreateRoadTypePayload): Promise<RoadTypeDefinition> => {
    const { data } = await api.post('/admin/road-type-definitions', payload);
    return data.data;
  },
  update: async (id: number, payload: UpdateRoadTypePayload): Promise<RoadTypeDefinition> => {
    const { data } = await api.put(`/admin/road-type-definitions/${id}`, payload);
    return data.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/road-type-definitions/${id}`);
  },
};
