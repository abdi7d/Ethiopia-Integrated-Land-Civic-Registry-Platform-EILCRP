import api from '../api';
import type { PaginatedResponse, PaginationParams } from './pagination';
import type { Jurisdiction } from './jurisdictions';

export type RoadType = string;
export const ROAD_TYPES: RoadType[] = []; // kept for legacy compat — use useRoadTypes() hook instead

export interface Road {
  id: number;
  jurisdiction_id?: number;
  jurisdiction_public_id?: string;
  hierarchy_revision?: number;
  parent_road_id: number | null;
  name: string;
  road_type: RoadType;
  code: string | null;
  description: string | null;
  geometry_wkt: string | null;
  start_latitude: number | null;
  start_longitude: number | null;
  end_latitude: number | null;
  end_longitude: number | null;
  distance_meters: number | null;
  direction: string | null;
  is_active: boolean;
  traffic_lights_count?: number;
  street_cameras_count?: number;
  speed_radars_count?: number;
  street_lights_count?: number;
  signage_boards_count?: number;
  assets_count?: number;
  jurisdiction?: Jurisdiction;
  /** Eager-loaded parent road — returned by index & show endpoints */
  parent_road?: Road | null;
  /** Eager-loaded child roads — returned by show endpoint */
  child_roads?: Road[];
  /** Served jurisdictions from the pivot table — returned by show & attachJurisdictions */
  served_jurisdictions?: Array<{
    id?: number;
    public_id?: string;
    name: string;
    type: string;
    full_path: string | null;
    code: string | null;
    sequence: number;
    is_primary: boolean;
    spatial_classification?: string | null;
  }>;
  created_at: string;
  updated_at: string;
}

export interface IntersectingJurisdictionPreview {
  public_id: string;
  name: string;
  code: string | null;
  type: string | null;
  level: number;
  full_path: string | null;
  sequence: number;
  is_primary: boolean;
  intersect_length_meters: number;
}

export interface RoadFilters extends PaginationParams {
  search?: string;
  jurisdiction_id?: number | string;
  jurisdiction_public_id?: string;
  parent_road_id?: number;
  road_type?: RoadType | '';
  status?: 'active' | 'inactive' | '';
  sort?: 'name' | 'road_type' | 'created_at';
  direction?: 'asc' | 'desc';
}

export interface CreateRoadPayload {
  jurisdiction_id?: number | string;
  jurisdiction_public_id?: string;
  intersecting_jurisdiction_public_ids?: string[];
  parent_road_id?: number | null;
  name: string;
  road_type: RoadType;
  code?: string;
  description?: string;
  start_latitude?: number | null;
  start_longitude?: number | null;
  end_latitude?: number | null;
  end_longitude?: number | null;
  distance_meters?: number | null;
  direction?: string | null;
  geometry_wkt?: string | null;
  is_active?: boolean;
}

export type UpdateRoadPayload = Partial<CreateRoadPayload>;

export type RoadAssetType =
  | "traffic_light"
  | "street_camera"
  | "speed_radar"
  | "street_light"
  | "signage_board";

export type RoadAssetStatus = "active" | "inactive" | "maintenance" | "offline";

export interface RoadAsset {
  id: number;
  road_id: number;
  type: RoadAssetType;
  name: string;
  code: string | null;
  status: RoadAssetStatus;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface CreateRoadAssetPayload {
  type: RoadAssetType;
  name: string;
  code?: string | null;
  status?: RoadAssetStatus;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
}

export type UpdateRoadAssetPayload = Partial<Omit<CreateRoadAssetPayload, "type">> & {
  type?: RoadAssetType;
};

export interface RoadNetworkMapFilters {
  search?: string;
  jurisdiction_id?: number | string;
  jurisdiction_public_id?: string;
  road_type?: RoadType | '';
  status?: 'active' | 'inactive' | '';
}

export const roadApi = {
  getAll: async (filters?: RoadFilters): Promise<PaginatedResponse<Road>> => {
    const params: Record<string, string> = {};
    if (filters?.search)                 params.search                 = filters.search;
    if (filters?.jurisdiction_public_id) params.jurisdiction_public_id = filters.jurisdiction_public_id;
    if (filters?.jurisdiction_id)        params.jurisdiction_id        = String(filters.jurisdiction_id);
    if (filters?.parent_road_id)         params.parent_road_id         = String(filters.parent_road_id);
    if (filters?.road_type)              params.road_type              = filters.road_type;
    if (filters?.status)                 params.status                 = filters.status;
    if (filters?.sort)                   params.sort                   = filters.sort;
    if (filters?.direction)              params.direction              = filters.direction;
    if (filters?.page)                   params.page                   = String(filters.page);
    if (filters?.per_page)               params.per_page               = String(filters.per_page);
    const { data } = await api.get('/admin/roads', { params });
    return { data: data.data, meta: data.meta };
  },
  /** Single payload for the road network map (graph + batched geometry). */
  getNetworkMap: async (filters?: RoadNetworkMapFilters): Promise<Road[]> => {
    const params: Record<string, string> = {};
    if (filters?.search)                 params.search                 = filters.search;
    if (filters?.jurisdiction_public_id) params.jurisdiction_public_id = filters.jurisdiction_public_id;
    if (filters?.jurisdiction_id)        params.jurisdiction_id        = String(filters.jurisdiction_id);
    if (filters?.road_type)              params.road_type              = filters.road_type;
    if (filters?.status)                 params.status                 = filters.status;
    const { data } = await api.get('/admin/roads/network-map', { params });
    return data.data ?? [];
  },
  getById: async (id: number): Promise<Road> => {
    const { data } = await api.get(`/admin/roads/${id}`);
    return data.data;
  },
  previewJurisdictions: async (geometry: string | Record<string, unknown> | [number, number][]): Promise<IntersectingJurisdictionPreview[]> => {
    const payload = typeof geometry === 'string'
      ? { geometry_wkt: geometry }
      : { geometry };
    const { data } = await api.post('/admin/roads/preview-jurisdictions', payload);
    return data.data ?? [];
  },
  create: async (payload: CreateRoadPayload): Promise<Road> => {
    const { data } = await api.post('/admin/roads', payload);
    return data.data;
  },
  update: async (id: number, payload: UpdateRoadPayload): Promise<Road> => {
    const { data } = await api.put(`/admin/roads/${id}`, payload);
    return data.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/admin/roads/${id}`);
  },
  /** Fetch all roads that can be a parent for a road in the given jurisdiction.
   *  Includes roads from the jurisdiction itself AND all its ancestor jurisdictions.
   */
  getParentCandidates: async (
    jurisdictionIdOrPublicId: number | string,
    excludeRoadId?: number,
    roadType?: string
  ): Promise<Road[]> => {
    const params: Record<string, string> = {};
    if (typeof jurisdictionIdOrPublicId === 'string' && jurisdictionIdOrPublicId.includes('-')) {
      params.jurisdiction_public_id = jurisdictionIdOrPublicId;
    } else {
      params.jurisdiction_id = String(jurisdictionIdOrPublicId);
    }
    if (excludeRoadId) params.exclude_road_id = String(excludeRoadId);
    if (roadType)      params.road_type       = roadType;
    const { data } = await api.get('/admin/roads/parent-candidates', { params });
    return data.data ?? [];
  },
  /** Sync the served jurisdictions for a road (multi-jurisdiction support). */
  attachJurisdictions: async (
    id: number,
    payload: {
      jurisdiction_ids?: number[];
      jurisdiction_public_ids?: string[];
      primary_id?: number;
      primary_public_id?: string;
    }
  ): Promise<Road> => {
    const { data } = await api.post(`/admin/roads/${id}/jurisdictions`, payload);
    return data.data;
  },
  getAssets: async (roadId: number, type?: RoadAssetType): Promise<RoadAsset[]> => {
    const params: Record<string, string> = {};
    if (type) params.type = type;
    const { data } = await api.get(`/admin/roads/${roadId}/assets`, { params });
    return data.data ?? [];
  },
  createAsset: async (roadId: number, payload: CreateRoadAssetPayload): Promise<RoadAsset> => {
    const { data } = await api.post(`/admin/roads/${roadId}/assets`, payload);
    return data.data;
  },
  updateAsset: async (
    roadId: number,
    assetId: number,
    payload: UpdateRoadAssetPayload
  ): Promise<RoadAsset> => {
    const { data } = await api.put(`/admin/roads/${roadId}/assets/${assetId}`, payload);
    return data.data;
  },
  deleteAsset: async (roadId: number, assetId: number): Promise<void> => {
    await api.delete(`/admin/roads/${roadId}/assets/${assetId}`);
  },
};
