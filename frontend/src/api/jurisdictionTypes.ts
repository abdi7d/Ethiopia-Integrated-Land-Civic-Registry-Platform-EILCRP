import api from "../api";

export interface JurisdictionType {
  id: number;
  code: string;
  code_prefix?: string | null;
  code_padding?: number;
  name: string;
  name_om: string | null;
  level: number;
  is_terminal: boolean;
  icon: string | null;
  color: string | null;
  dot_color: string | null;
  description: string | null;
  is_active: boolean;
  allowed_parents?: JurisdictionType[];
  allowed_children?: JurisdictionType[];
  created_at?: string;
  updated_at?: string;
}

export interface CreateJurisdictionTypePayload {
  code: string;
  code_prefix?: string;
  code_padding?: number;
  name: string;
  name_om?: string;
  level: number;
  is_terminal: boolean;
  icon?: string;
  color?: string;
  dot_color?: string;
  description?: string;
  is_active?: boolean;
  parent_type_ids?: number[];
}

export interface SyncHierarchyRulesPayload {
  rules: Array<{
    parent_type_id: number;
    child_type_id: number;
    is_active: boolean;
  }>;
}

export const jurisdictionTypesApi = {
  getAll: async (): Promise<JurisdictionType[]> => {
    const res = await api.get("/admin/jurisdiction-types");
    return res.data.data;
  },

  getOne: async (id: number): Promise<JurisdictionType> => {
    const res = await api.get(`/admin/jurisdiction-types/${id}`);
    return res.data.data;
  },

  create: async (payload: CreateJurisdictionTypePayload): Promise<JurisdictionType> => {
    const res = await api.post("/admin/jurisdiction-types", payload);
    return res.data.data;
  },

  update: async (id: number, payload: Partial<CreateJurisdictionTypePayload>): Promise<JurisdictionType> => {
    const res = await api.put(`/admin/jurisdiction-types/${id}`, payload);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/jurisdiction-types/${id}`);
  },

  syncRules: async (payload: SyncHierarchyRulesPayload): Promise<JurisdictionType[]> => {
    const res = await api.post("/admin/jurisdiction-types/sync-rules", payload);
    return res.data.data;
  },
};
