import api from "../api";

export interface BoundaryLandmarkTypeItem {
  id: number;
  code: string;
  name: string;
  icon?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface BoundaryLegalStatusItem {
  id: number;
  code: string;
  name: string;
  color?: string | null;
  description?: string | null;
  is_active: boolean;
}

export interface BoundaryTypesResponse {
  landmark_types: BoundaryLandmarkTypeItem[];
  legal_statuses: BoundaryLegalStatusItem[];
}

export const boundaryTypesApi = {
  getAll: async (): Promise<BoundaryTypesResponse> => {
    const res = await api.get("/admin/boundary-types");
    return res.data.data;
  },

  createLandmarkType: async (payload: { name: string; code?: string; icon?: string; description?: string }): Promise<BoundaryLandmarkTypeItem> => {
    const res = await api.post("/admin/boundary-types/landmark-types", payload);
    return res.data.data;
  },

  updateLandmarkType: async ({ id, ...payload }: { id: number; name: string; code?: string; icon?: string; description?: string }): Promise<BoundaryLandmarkTypeItem> => {
    const res = await api.put(`/admin/boundary-types/landmark-types/${id}`, payload);
    return res.data.data;
  },

  deleteLandmarkType: async (id: number): Promise<void> => {
    await api.delete(`/admin/boundary-types/landmark-types/${id}`);
  },

  createLegalStatus: async (payload: { name: string; code?: string; color?: string; description?: string }): Promise<BoundaryLegalStatusItem> => {
    const res = await api.post("/admin/boundary-types/legal-statuses", payload);
    return res.data.data;
  },

  updateLegalStatus: async ({ id, ...payload }: { id: number; name: string; code?: string; color?: string; description?: string }): Promise<BoundaryLegalStatusItem> => {
    const res = await api.put(`/admin/boundary-types/legal-statuses/${id}`, payload);
    return res.data.data;
  },

  deleteLegalStatus: async (id: number): Promise<void> => {
    await api.delete(`/admin/boundary-types/legal-statuses/${id}`);
  },
};
