import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';

// ─── Status types (mirrors backend PropertyStatus enum) ───────────────────────

export type PropertyStatus =
  | 'draft'
  | 'pending'
  | 'active'
  | 'under_construction'
  | 'vacant'
  | 'demolished'
  | 'disputed';

export const PROPERTY_STATUSES: PropertyStatus[] = [
  'draft', 'pending', 'active', 'under_construction', 'vacant', 'demolished', 'disputed',
];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  draft:              'Draft (Awaiting ID)',
  pending:            'Pending Verification',
  active:             'Active',
  under_construction: 'Under Construction',
  vacant:             'Vacant',
  demolished:         'Demolished',
  disputed:           'Disputed',
};

/**
 * Client-side mirror of PropertyStatus::allowedTransitions() in the backend.
 * Keep in sync with backend/app/Enums/PropertyStatus.php::allowedTransitions().
 */
export const PROPERTY_STATUS_TRANSITIONS: Record<PropertyStatus, PropertyStatus[]> = {
  draft:              ['pending', 'active', 'demolished'],
  pending:            ['draft', 'active', 'under_construction', 'disputed'],
  active:             ['vacant', 'disputed', 'demolished'],
  under_construction: ['active', 'disputed'],
  vacant:             ['active', 'disputed', 'demolished'],
  disputed:           ['active', 'demolished'],
  demolished:         [], // terminal
};

// ─── Unit and Ownership types ─────────────────────────────────────────────────

export type UnitType = 'residential' | 'commercial' | 'storage' | 'mixed';
export type UnitStatus = 'available' | 'occupied' | 'reserved' | 'maintenance';
export type OwnershipType = 'sole' | 'joint' | 'co_ownership' | 'government_assigned';
export type OwnershipStatus = 'active' | 'transferred' | 'disputed' | 'revoked';

export interface PropertyUnit {
  id: number;
  property_id: number;
  unit_number: string;
  unit_name?: string | null;
  unit_type: UnitType;
  floor_number: number | null;
  area_sqm: string | null;
  room_count?: number | null;
  bathroom_count?: number | null;
  sub_meter_water?: string | null;
  sub_meter_electricity?: string | null;
  status: UnitStatus;
  active_resident_count?: number;
  active_owner?: { person_full_name: string; ownership_type: string } | null;
  ownerships?: Array<{
    id: number;
    ownership_type: string;
    ownership_share: string;
    status: string;
    person: { id: number; full_name: string } | null;
  }>;
  residency_records?: Array<{
    id: number;
    residency_type: string;
    status: string;
    started_at: string;
    person: { id: number; full_name: string; phone: string | null } | null;
  }>;
  created_at: string;
}

export interface PropertyOwnership {
  id: number;
  property_id: number;
  property_unit: { id: number; unit_number: string; unit_type: UnitType } | null;
  person: { id: number; full_name: string; verification_level: string } | null;
  ownership_type: OwnershipType;
  ownership_share: string;
  ownership_share_percent: string;
  title_deed_number: string | null;
  land_holding_certificate_number: string | null;
  acquisition_method: string | null;
  status: OwnershipStatus;
  started_at: string;
  ended_at: string | null;
}

export interface CreateUnitPayload {
  unit_number: string;
  unit_name?: string | null;
  unit_type: UnitType;
  floor_number?: number | null;
  area_sqm?: number | null;
  room_count?: number | null;
  bathroom_count?: number | null;
  sub_meter_water?: string | null;
  sub_meter_electricity?: string | null;
  status: UnitStatus;
}

export interface UpdateUnitPayload {
  unit_number?: string;
  unit_name?: string | null;
  unit_type?: UnitType;
  floor_number?: number | null;
  area_sqm?: number | null;
  room_count?: number | null;
  bathroom_count?: number | null;
  sub_meter_water?: string | null;
  sub_meter_electricity?: string | null;
  status?: UnitStatus;
}

export interface CreateOwnershipPayload {
  person_id: number;
  property_unit_id?: number | null;
  ownership_type: OwnershipType;
  ownership_share: number;
  title_deed_number?: string | null;
  land_holding_certificate_number?: string | null;
  acquisition_method?: string | null;
}

// ─── Property type (from backend dynamic classification engine) ───────────────

export interface PropertyTypeSummary {
  id: number;
  code: string;
  name: string;
  supports_units: boolean;
  category_name?: string;
  schema_version?: number;
  category?: {
    id: number;
    code: string;
    name: string;
  } | null;
}

export interface PropertyCategorySummary {
  id: number;
  code: string;
  name: string;
}

// ─── Property interfaces ──────────────────────────────────────────────────────

export interface Property {
  id: number;
  jurisdiction_public_id?: string | null;
  boundary_version_public_id?: string | null;
  jurisdiction_snapshot?: Record<string, any> | null;
  road_id: number | null;
  property_number: number;
  property_number_formatted: string;
  full_code: string;
  property_type: PropertyTypeSummary | null;
  is_multi_unit: boolean;
  status: PropertyStatus;
  status_label: string;
  qr_token: string;
  latitude: string | null;
  longitude: string | null;
  land_area_sqm?: number | string | null;
  total_floors: number | null;
  basement_floors?: number | null;
  year_of_construction: number | null;
  structure_type?: string | null;
  physical_condition?: string | null;
  construction_status?: string | null;
  water_utility_id: string | null;
  electricity_utility_id: string | null;
  boundary_map_path: string | null;
  boundary_map_url: string | null;
  upi?: string;
  building_name?: string;
  house_number?: string;
  category?: PropertyCategorySummary;
  woreda?: { id: number; name: string };
  kebele?: { id: number; name: string };
  qr_code_path?: string;
  qr_image_path?: string | null;
  qr_url?: string | null;
  units_count?: number;
  building_size_sqm?: number;
  compound_size_sqm?: number;
  construction_year?: number;
  registration_date?: string;
  block?: { id: number; name: string; code: string } | null;
  road?: { id: number; name: string; road_type: string; code: string | null } | null;
  registered_by: { id: number; name: string } | null;
  created_at: string;
  updated_at: string;
}

export interface PropertyDetail extends Property {
  dynamic_data: Record<string, unknown>;
  schema_version_id: number | null;
  metadata: Record<string, unknown> | null;
  allowed_status_transitions: Array<{ value: PropertyStatus; label: string }>;
  qr_image_url: string | null;
  verified_by: { id: number; name: string } | null;
  verified_at: string | null;
  recent_scans: Array<{
    id: number;
    scan_source: string;
    ip_address: string | null;
    scanned_at: string;
    scanned_by: { id: number; name: string } | null;
  }>;
  units?: PropertyUnit[];
  ownerships?: any[];
  households?: any[];
  residency_records?: any[];
}

// ─── Filter / payload types ───────────────────────────────────────────────────

export interface PropertyFilters extends PaginationParams {
  search?: string;
  jurisdiction_id?: number;
  jurisdiction_public_id?: string;
  property_type_id?: number;
  category_id?: number;
  status?: PropertyStatus | '';
  sort?: 'property_number' | 'full_code' | 'created_at' | 'status';
  direction?: 'asc' | 'desc';
}

export interface CreatePropertyPayload {
  jurisdiction_public_id?: string;
  boundary_version_public_id?: string;
  road_id?: number | null;
  property_type_id: number;
  is_multi_unit?: boolean;
  property_number?: number;
  latitude?: number | null;
  longitude?: number | null;
  land_area_sqm?: number | null;
  total_floors?: number | null;
  basement_floors?: number | null;
  year_of_construction?: number | null;
  structure_type?: string | null;
  physical_condition?: string | null;
  construction_status?: string | null;
  water_utility_id?: string | null;
  electricity_utility_id?: string | null;
  units?: CreateUnitPayload[];
  dynamic_data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface UpdatePropertyPayload {
  road_id?: number | null;
  property_type_id?: number;
  is_multi_unit?: boolean;
  property_number?: number;
  latitude?: number | null;
  longitude?: number | null;
  land_area_sqm?: number | null;
  total_floors?: number | null;
  basement_floors?: number | null;
  year_of_construction?: number | null;
  structure_type?: string | null;
  physical_condition?: string | null;
  construction_status?: string | null;
  water_utility_id?: string | null;
  electricity_utility_id?: string | null;
  dynamic_data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

// ─── Property API ─────────────────────────────────────────────────────────────

export const propertyApi = {
  getAll: async (filters?: PropertyFilters): Promise<PaginatedResponse<Property>> => {
    const params: Record<string, string> = {};
    if (filters?.search)           params.search           = filters.search;
    if (filters?.jurisdiction_id)  params.jurisdiction_id  = String(filters.jurisdiction_id);
    if (filters?.jurisdiction_public_id) params.jurisdiction_public_id = filters.jurisdiction_public_id;
    if (filters?.property_type_id) params.property_type_id = String(filters.property_type_id);
    if (filters?.category_id)      params.category_id      = String(filters.category_id);
    if (filters?.status)           params.status           = filters.status;
    if (filters?.sort)             params.sort             = filters.sort;
    if (filters?.direction)        params.direction        = filters.direction;
    if (filters?.page)             params.page             = String(filters.page);
    if (filters?.per_page)         params.per_page         = String(filters.per_page);
    const { data } = await api.get('/admin/properties', { params });
    return { data: data.data, meta: data.meta };
  },

  getById: async (id: number): Promise<PropertyDetail> => {
    const { data } = await api.get(`/admin/properties/${id}`);
    return data.data;
  },

  create: async (payload: CreatePropertyPayload): Promise<PropertyDetail> => {
    const { data } = await api.post('/admin/properties', payload);
    return data.data;
  },

  update: async (id: number, payload: UpdatePropertyPayload): Promise<PropertyDetail> => {
    const { data } = await api.put(`/admin/properties/${id}`, payload);
    return data.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/properties/${id}`);
  },

  transitionStatus: async (id: number, status: PropertyStatus): Promise<PropertyDetail> => {
    const { data } = await api.post(`/admin/properties/${id}/status`, { status });
    return data.data;
  },

  regenerateQr: async (id: number): Promise<{ qr_image_path: string; qr_url: string }> => {
    const { data } = await api.post(`/admin/properties/${id}/regenerate-qr`);
    return data.data;
  },

  getDynamicDataHistory: async (id: number): Promise<PaginatedResponse<{
    id: number;
    schema_version_id: number | null;
    old_data: Record<string, unknown>;
    new_data: Record<string, unknown>;
    changed_by: { id: number; name: string } | null;
    created_at: string;
  }>> => {
    const { data } = await api.get(`/admin/properties/${id}/dynamic-data-history`);
    return { data: data.data, meta: data.meta };
  },

  getResidents: async (id: number): Promise<{ residents: any[]; owners: any[] }> => {
    const { data } = await api.get(`/admin/properties/${id}/residents`);
    return data.data;
  },

  uploadBoundaryMap: async (id: number, file: File): Promise<PropertyDetail> => {
    const formData = new FormData();
    formData.append('boundary_map', file);
    const { data } = await api.post(`/admin/properties/${id}/boundary-map`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data.data;
  },
};

// ─── Unit API ─────────────────────────────────────────────────────────────────

export const unitApi = {
  list: async (propertyId: number): Promise<PropertyUnit[]> => {
    const { data } = await api.get(`/admin/properties/${propertyId}/units`);
    return data.data;
  },

  get: async (propertyId: number, unitId: number): Promise<PropertyUnit> => {
    const { data } = await api.get(`/admin/properties/${propertyId}/units/${unitId}`);
    return data.data;
  },

  create: async (propertyId: number, payload: CreateUnitPayload): Promise<PropertyUnit> => {
    const { data } = await api.post(`/admin/properties/${propertyId}/units`, payload);
    return data.data;
  },

  update: async (propertyId: number, unitId: number, payload: UpdateUnitPayload): Promise<PropertyUnit> => {
    const { data } = await api.put(`/admin/property-units/${unitId}`, payload);
    return data.data;
  },

  remove: async (propertyId: number, unitId: number): Promise<void> => {
    await api.delete(`/admin/property-units/${unitId}`);
  },
};

// ─── Ownership API ────────────────────────────────────────────────────────────

export const ownershipApi = {
  list: async (propertyId: number): Promise<PropertyOwnership[]> => {
    const { data } = await api.get(`/admin/properties/${propertyId}/ownerships`);
    return data.data;
  },

  create: async (propertyId: number, payload: CreateOwnershipPayload): Promise<PropertyOwnership> => {
    const { data } = await api.post(`/admin/properties/${propertyId}/ownerships`, payload);
    return data.data;
  },

  update: async (propertyId: number, ownershipId: number, payload: Partial<CreateOwnershipPayload>): Promise<PropertyOwnership> => {
    const { data } = await api.put(`/admin/properties/${propertyId}/ownerships/${ownershipId}`, payload);
    return data.data;
  },

  revoke: async (propertyId: number, ownershipId: number): Promise<PropertyOwnership> => {
    const { data } = await api.post(`/admin/properties/${propertyId}/ownerships/${ownershipId}/revoke`);
    return data.data;
  },
};
