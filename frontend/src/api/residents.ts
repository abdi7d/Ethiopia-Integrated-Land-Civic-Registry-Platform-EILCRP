import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';

export interface ResidentDocument {
  id: string;
  title: string;
  category: string;
  file_path?: string;
  file_url?: string;
  file_type?: "pdf" | "image" | "document";
  file_size?: string;
  verified?: boolean;
}

export interface Resident {
  id: number | string;
  first_name: string;
  father_name: string;
  grandfather_name: string;
  full_name: string;
  nationality: string;
  ethnicity?: string;
  date_of_birth: string;
  gender: 'male' | 'female';
  marital_status: 'single' | 'married' | 'divorced' | 'widowed' | string;
  tenancy_type?: 'permanent' | 'temporary' | string;
  occupation?: string;
  employment_status?: string;
  id_number?: string;
  kebele_id_number?: string;
  previous_kebele_name?: string;
  digital_id?: string;
  digital_id_type?: string;
  photo_url?: string;
  documents?: ResidentDocument[];
  phone_number: string;
  property_id?: number | null;
  property?: any;
  property_code?: string;
  property_type?: string;
  membership_type?: string;
  is_primary?: boolean;
  status?: string;
  is_request?: boolean;
  mother_name?: string;
  birth_place?: string;
  blood_group?: string;
  disability_status?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  ownership_type?: string;
  ownership_share?: string;
  acquisition_method?: string;
  title_deed_number?: string;
  land_holding_certificate_number?: string;
  started_at?: string;
  registered_date?: string;
  registered_by?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ResidentFilters extends PaginationParams {
  search?: string;
  property_id?: number;
  status?: string;
  residency_category?: string;
}

export interface CreateResidentPayload {
  first_name: string;
  father_name: string;
  grandfather_name: string;
  nationality: string;
  ethnicity?: string;
  date_of_birth: string;
  gender: 'male' | 'female';
  marital_status: 'single' | 'married' | 'divorced' | 'widowed';
  tenancy_type: 'permanent' | 'temporary';
  occupation?: string;
  employment_status?: string;
  id_number?: string;
  digital_id?: string;
  phone_number: string;
  property_id: number;
}

export type UpdateResidentPayload = Partial<CreateResidentPayload>;

export const residentApi = {
  getAll: async (filters?: ResidentFilters): Promise<PaginatedResponse<Resident>> => {
    const params: Record<string, string> = {};
    if (filters?.search)              params.search             = filters.search;
    if (filters?.property_id)         params.property_id        = String(filters.property_id);
    if (filters?.status)              params.status             = filters.status;
    if (filters?.residency_category)  params.residency_category = filters.residency_category;
    if (filters?.page)                params.page               = String(filters.page);
    if (filters?.per_page)            params.per_page           = String(filters.per_page);
    
    const { data } = await api.get('/admin/residents', { params });
    return { 
      data: data.data, 
      meta: {
        current_page: data.current_page,
        last_page: data.last_page,
        per_page: data.per_page,
        total: data.total,
        from: data.from || 0,
        to: data.to || 0
      }
    };
  },
  getById: async (id: number | string): Promise<Resident> => {
    const { data } = await api.get(`/admin/residents/${id}`);
    return data;
  },
  create: async (payload: CreateResidentPayload): Promise<Resident> => {
    const { data } = await api.post('/admin/residents', payload);
    return data.resident;
  },
  update: async (id: number | string, payload: UpdateResidentPayload): Promise<Resident> => {
    const { data } = await api.put(`/admin/residents/${id}`, payload);
    return data.resident;
  },
  delete: async (id: number | string): Promise<void> => {
    await api.delete(`/admin/residents/${id}`);
  },
};
