import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';

export type JurisdictionType =
  | 'country'
  | 'region'
  | 'chartered_city'  // Addis Ababa, Dire Dawa — federal-level city administrations
  | 'zone'
  | 'city'
  | 'sub_city'
  | 'woreda'
  | 'sector_zone'     // Zonii / Sectoral-Zonii (grouping under Woreda)
  | 'kebele'          // Ganda — primary sub-woreda neighborhood
  | 'got'             // Got / Armi (Gotii) — village grouping under Kebele
  | 'garee'           // Garee Xiqqaa — under Kebele or Sector Zone → Got | Blokii
  | 'blokii'          // Blokii — ⛔ TERMINAL (Oromia, links to Block model)
  | 'block';          // Block  — ⛔ TERMINAL (Amhara, Addis Ababa, General)

export interface BoundarySegment {
  id?: string;
  direction: "North" | "South" | "East" | "West" | "North-East" | "North-West" | "South-East" | "South-West" | "Custom";
  feature_type: string;
  feature_name?: string;
  neighbor_id?: number | null;
  neighbor_name?: string;
  legal_status?: string;
  monument_pillars?: string;
  notes?: string;
}

export interface PortalAnnouncement {
  id?: string;
  title: string;
  body: string;
  date: string;
  is_pinned?: boolean;
}

export interface PortalLink {
  label: string;
  url: string;
}

export interface JurisdictionProfile {
  id: number;
  jurisdiction_id: number;
  centroid_lat: string | null;
  centroid_lng: string | null;
  area_km2: string | null;
  elevation_m: number | null;
  population: number | null;
  population_year: number | null;
  bordering_names: string[];
  boundary_segments?: BoundarySegment[];
  boundary_wkt: string | null;
  established_year: number | null;
  timezone: string | null;
  data_source: string | null;
  office_address?: string | null;
  portal_tagline?: string | null;
  portal_description?: string | null;
  portal_vision?: string | null;
  portal_banner_url?: string | null;
  portal_announcements?: PortalAnnouncement[] | null;
  portal_links?: PortalLink[] | null;
  portal_is_published?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Jurisdiction {
  id: number;
  public_id?: string;
  name: string;
  name_om?: string | null;
  type: JurisdictionType;
  jurisdiction_type_id?: number | null;
  code: string;
  level: number;
  parent_id: number | null;
  road_id?: number | null;
  full_path: string | null;
  full_path_code: string | null;
  latitude: string | null;
  longitude: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  boundary_geojson?: Record<string, any> | null;
  has_boundary?: boolean;
  is_active: boolean;
  lifecycle_status?: 'draft' | 'proposed' | 'published' | 'superseded' | 'retired';
  revision?: number;
  published_at?: string | null;
  retired_at?: string | null;
  properties_count?: number;
  roads_count?: number;
  children_count?: number;
  parent?: Jurisdiction;
  road?: { id: number; name: string; code: string };
  children?: Jurisdiction[];
  profile?: JurisdictionProfile;
  boundaryVersions?: JurisdictionBoundaryVersion[];
  hierarchyVersions?: JurisdictionHierarchyVersion[];
  created_at: string;
  updated_at: string;
}

export interface JurisdictionHierarchyVersion {
  id: number;
  jurisdiction_id: number;
  parent_id: number | null;
  jurisdiction_type_id: number | null;
  name_snapshot: string;
  code_snapshot: string;
  type_snapshot: string;
  full_path_snapshot: string | null;
  full_path_code_snapshot: string | null;
  level: number;
  effective_from: string;
  effective_to: string | null;
  change_order_id: number | null;
  change_reason?: string | null;
  created_at: string;
  parent?: Jurisdiction;
  jurisdiction_type?: { id: number; name: string; code: string };
  change_order?: {
    id: number;
    order_number: string;
    title: string;
    change_type: string;
    status: string;
    creator?: { id: number; name: string };
  };
}

export interface JurisdictionFilters extends PaginationParams {
  all?: boolean;
  flat?: boolean;
  unscoped?: boolean;
  search?: string;
  type?: JurisdictionType | '';
  is_terminal?: boolean;
  parent_id?: number | null;
  level?: number;
  status?: 'active' | 'inactive' | '';
  with?: string;
  sort?: 'name' | 'level' | 'created_at' | 'code';
  direction?: 'asc' | 'desc';
}

export interface CreateJurisdictionPayload {
  name: string;
  type: JurisdictionType;
  code: string;
  parent_id?: number | null;
  road_id?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  boundary_geojson?: Record<string, any> | null;
  is_active?: boolean;
  profile?: {
    area_km2?: string | null;
    population?: number | null;
    population_year?: number | null;
    elevation_m?: number | null;
    established_year?: number | null;
    timezone?: string | null;
    data_source?: string | null;
    office_address?: string | null;
    bordering_names?: string | string[] | null;
    boundary_segments?: BoundarySegment[];
    portal_tagline?: string | null;
    portal_description?: string | null;
    portal_vision?: string | null;
    portal_banner_url?: string | null;
    portal_announcements?: PortalAnnouncement[] | null;
    portal_links?: PortalLink[] | null;
    portal_is_published?: boolean;
  };
}

export type UpdateJurisdictionPayload = Partial<CreateJurisdictionPayload>;

export interface JurisdictionStats {
  total_children: number;
  total_descendants: number;
  active_count: number;
  inactive_count: number;
  boundary_mapped_count: number;
  total_properties: number;
  total_terminals: number;
  total_population: number | null;
  children_by_type: Record<string, number>;
}

export interface JurisdictionRoadSummary {
  id: number;
  name: string;
  road_type: string;
  type_label: string;
  type_color: string | null;
  code: string | null;
  is_active: boolean;
  properties_count?: number;
  relationship: "administered" | "passing_through";
  primary_jurisdiction?: { id: number; name: string } | null;
  geometry_wkt?: string | null;
  start_latitude?: number | null;
  start_longitude?: number | null;
  end_latitude?: number | null;
  end_longitude?: number | null;
}

export interface JurisdictionRoadsPayload {
  jurisdiction: { id: number; name: string; type: string };
  administered: JurisdictionRoadSummary[];
  passing_through: JurisdictionRoadSummary[];
  total: number;
}

export const JURISDICTION_TYPES: JurisdictionType[] = [
  'country',
  'region',
  'chartered_city',
  'zone',
  'city',
  'sub_city',
  'woreda',
  'sector_zone',
  'kebele',
  'got',
  'garee',
  'blokii',
  'block',
];

export interface JurisdictionBoundaryVersion {
  id: number;
  jurisdiction_id: number;
  version_number: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  boundary_geojson: Record<string, any>;
  boundary_wkt?: string | null;
  centroid_lat?: string | null;
  centroid_lng?: string | null;
  area_km2?: string | null;
  source_dataset_name: string;
  source_dataset_version?: string | null;
  source_administrative_level?: string | null;
  source_feature_name?: string | null;
  source_parent_path?: string | null;
  source_feature_id?: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  source_properties_json?: Record<string, any> | null;
  validation_status: string;
  is_active: boolean;
  effective_date: string;
  superseded_date?: string | null;
  change_reason?: string | null;
  uploaded_by?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ImportBoundaryItem {
  action: 'create_new' | 'attach_existing' | 'skip';
  jurisdiction_id?: number | null;
  name?: string;
  type?: JurisdictionType | string;
  code?: string;
  parent_id?: number | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  boundary_geojson: Record<string, any>;
  provenance?: {
    source_dataset_name?: string;
    source_administrative_level?: string;
    source_feature_name?: string;
    source_feature_id?: string;
    source_parent_path?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    source_properties_json?: Record<string, any>;
  };
  change_reason?: string;
}

export interface ImportBoundariesPayload {
  items: ImportBoundaryItem[];
}

export interface ImportBoundariesResult {
  created_count: number;
  attached_count: number;
  skipped_count: number;
  errors: string[];
}

export const jurisdictionApi = {
  getAll: async (filters?: JurisdictionFilters): Promise<PaginatedResponse<Jurisdiction>> => {
    const params: Record<string, string> = {};
    if (filters?.all) params.all = 'true';
    if (filters?.flat) params.flat = 'true';
    if (filters?.unscoped) params.unscoped = 'true';
    if (filters?.search) params.search = filters.search;
    if (filters?.type) params.type = filters.type;
    if (filters?.is_terminal !== undefined) params.is_terminal = String(filters.is_terminal);
    if (filters?.parent_id !== undefined && filters?.parent_id !== null) {
      params.parent_id = String(filters.parent_id);
    }
    if (filters?.level != null) params.level = String(filters.level);
    if (filters?.status) params.status = filters.status;
    if (filters?.with) params.with = filters.with;
    if (filters?.sort) params.sort = filters.sort;
    if (filters?.direction) params.direction = filters.direction;
    if (filters?.page) params.page = String(filters.page);
    if (filters?.per_page) params.per_page = String(filters.per_page);
    const { data } = await api.get('/admin/jurisdictions', { params });
    return { data: data.data, meta: data.meta };
  },
  getByPublicId: async (publicId: string): Promise<Jurisdiction> => {
    const { data } = await api.get(`/admin/jurisdictions/${publicId}?with=parent,children,profile,boundaryVersions`);
    return data.data;
  },
  getBoundaryByPublicId: async (publicId: string): Promise<any> => {
    const { data } = await api.get(`/admin/jurisdictions/${publicId}`);
    return data.data?.boundary_geojson || data.data?.active_boundary_version?.boundary_geojson || data;
  },
  getById: async (id: number): Promise<Jurisdiction> => {
    const { data } = await api.get(`/admin/jurisdictions/${id}?with=parent,children,profile,boundaryVersions`);
    return data.data;
  },
  getTree: async (id: number): Promise<Jurisdiction> => {
    const { data } = await api.get(`/admin/jurisdictions/${id}/tree`);
    return data.data;
  },
  create: async (payload: CreateJurisdictionPayload): Promise<Jurisdiction> => {
    const { data } = await api.post('/admin/jurisdictions', payload);
    return data.data;
  },
  update: async (id: number, payload: UpdateJurisdictionPayload): Promise<Jurisdiction> => {
    const { data } = await api.put(`/admin/jurisdictions/${id}`, payload);
    return data.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/jurisdictions/${id}`);
  },
  importBoundaries: async (payload: ImportBoundariesPayload): Promise<ImportBoundariesResult> => {
    const { data } = await api.post('/admin/jurisdictions/import-boundaries', payload);
    return data.data;
  },
  getStats: async (id: number): Promise<JurisdictionStats> => {
    const { data } = await api.get(`/admin/jurisdictions/${id}/stats`);
    return data.data ?? data;
  },
  getChildren: async (id: number): Promise<Jurisdiction[]> => {
    const { data } = await api.get('/admin/jurisdictions', {
      params: { parent_id: String(id), per_page: '100', with: 'profile' },
    });
    return data.data;
  },
  suggestCode: async (type: string, parent_id?: number | string | null): Promise<{ suggested_code: string; prefix: string; sequence: number; parent_code?: string | null }> => {
    const params: Record<string, string> = { type };
    if (parent_id) params.parent_id = String(parent_id);
    const { data } = await api.get('/admin/jurisdictions/suggest-code', { params });
    return data.data;
  },
  getRoads: async (id: number): Promise<JurisdictionRoadsPayload> => {
    const { data } = await api.get(`/admin/jurisdictions/${id}/roads`);
    return data.data;
  },
  getHierarchyHistory: async (id: number): Promise<JurisdictionHierarchyVersion[]> => {
    const { data } = await api.get(`/admin/jurisdictions/${id}/hierarchy-history`);
    return data.data;
  },
  getBoundaryVersions: async (id: number): Promise<JurisdictionBoundaryVersion[]> => {
    const { data } = await api.get(`/admin/jurisdictions/${id}/boundary-versions`);
    return data.data;
  },
};
