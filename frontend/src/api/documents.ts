import api from "../api";
import type { PaginatedResponse, PaginationParams } from "./pagination";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Document {
  id: number;
  name: string;
  code: string;
  issuing_authority: string | null;
  is_uploadable: boolean;
  max_file_size_kb: number | null;
  allowed_file_types: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateDocumentPayload {
  name: string;
  code: string;
  issuing_authority?: string;
  is_uploadable?: boolean;
  max_file_size_kb?: number;
  allowed_file_types?: string[];
  is_active?: boolean;
}

export interface UpdateDocumentPayload {
  name?: string;
  code?: string;
  issuing_authority?: string;
  is_uploadable?: boolean;
  max_file_size_kb?: number | null;
  allowed_file_types?: string[];
  is_active?: boolean;
}

export interface DocumentFilters extends PaginationParams {
  search?: string;
  status?: "active" | "inactive" | "";
  uploadable?: boolean;
  sort?: "name" | "code" | "created_at";
  direction?: "asc" | "desc";
}

export const ALLOWED_FILE_TYPE_OPTIONS = [
  { value: "pdf",  label: "PDF" },
  { value: "jpg",  label: "JPG" },
  { value: "jpeg", label: "JPEG" },
  { value: "png",  label: "PNG" },
  { value: "webp", label: "WebP" },
  { value: "doc",  label: "DOC" },
  { value: "docx", label: "DOCX" },
] as const;

// ─── API ──────────────────────────────────────────────────────────────────────

export const documentApi = {
  getAll: async (filters?: DocumentFilters): Promise<PaginatedResponse<Document>> => {
    const params: Record<string, string> = {};
    if (filters?.search)                   params.search     = filters.search;
    if (filters?.status)                   params.status     = filters.status;
    if (filters?.uploadable !== undefined) params.uploadable = String(filters.uploadable);
    if (filters?.sort)                     params.sort       = filters.sort;
    if (filters?.direction)                params.direction  = filters.direction;
    if (filters?.page)                     params.page       = String(filters.page);
    if (filters?.per_page)                 params.per_page   = String(filters.per_page);
    const { data } = await api.get("/admin/documents", { params });
    return { data: data.data, meta: data.meta };
  },

  getById: async (id: number): Promise<Document> => {
    const { data } = await api.get(`/admin/documents/${id}`);
    return data.data;
  },

  create: async (payload: CreateDocumentPayload): Promise<Document> => {
    const { data } = await api.post("/admin/documents", payload);
    return data.data;
  },

  update: async (id: number, payload: UpdateDocumentPayload): Promise<Document> => {
    const { data } = await api.put(`/admin/documents/${id}`, payload);
    return data.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/documents/${id}`);
  },
};
