import api from "../api";
import type { ServiceCategory } from "./serviceCategories";
import type { PaginatedResponse, PaginationParams } from "./pagination";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Service {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  summary: string | null;
  description: string | null;
  days_min: number | null;
  days_max: number | null;
  fee: string | null;
  version: number;
  is_active: boolean;
  steps_count?: number;
  category?: ServiceCategory;
  steps?: import("./serviceSteps").ServiceStep[];
  created_at: string;
  updated_at: string;
}

export interface CreateServicePayload {
  category_id: number;
  name: string;
  summary?: string;
  description?: string;
  days_min?: number;
  days_max?: number;
  fee?: number;
  is_active?: boolean;
}

export interface UpdateServicePayload {
  category_id?: number;
  name?: string;
  summary?: string;
  description?: string;
  days_min?: number | null;
  days_max?: number | null;
  fee?: number | null;
  is_active?: boolean;
}

export interface ServiceFilters extends PaginationParams {
  search?: string;
  category_id?: number;
  status?: "active" | "inactive" | "";
  sort?: "name" | "created_at" | "fee" | "days_min";
  direction?: "asc" | "desc";
  with?: string;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const serviceApi = {
  getAll: async (filters?: ServiceFilters): Promise<PaginatedResponse<Service>> => {
    const params: Record<string, string> = {};
    if (filters?.search)      params.search      = filters.search;
    if (filters?.category_id) params.category_id = String(filters.category_id);
    if (filters?.status)      params.status      = filters.status;
    if (filters?.sort)        params.sort        = filters.sort;
    if (filters?.direction)   params.direction   = filters.direction;
    if (filters?.with)        params.with        = filters.with;
    if (filters?.page)        params.page        = String(filters.page);
    if (filters?.per_page)    params.per_page    = String(filters.per_page);
    const { data } = await api.get("/admin/services", { params });
    return { data: data.data, meta: data.meta };
  },

  getById: async (id: number, withRelations = "category,steps.documents"): Promise<Service> => {
    const { data } = await api.get(`/admin/services/${id}`, {
      params: { with: withRelations },
    });
    return data.data;
  },

  create: async (payload: CreateServicePayload): Promise<Service> => {
    const { data } = await api.post("/admin/services", payload);
    return data.data;
  },

  update: async (id: number, payload: UpdateServicePayload): Promise<Service> => {
    const { data } = await api.put(`/admin/services/${id}`, payload);
    return data.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/services/${id}`);
  },
};
