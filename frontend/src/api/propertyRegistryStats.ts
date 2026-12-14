import api from '../api';

export interface PropertyRegistryStats {
  properties: {
    total: number;
    active: number;
    pending: number;
    under_construction: number;
    vacant: number;
    demolished: number;
    disputed: number;
    by_status: Record<string, number>;
    by_category: Array<{ code: string; name: string; total: number }>;
    top_types: Array<{ code: string; name: string; total: number }>;
    registered_last_30_days: number;
    intake_timeline?: Array<{ date: string; label: string; count: number; cumulative: number }>;
    growth_trajectory?: {
      titles: { genesis: number; month: number; week: number; current: number };
      active: { genesis: number; month: number; week: number; current: number };
      scans: { genesis: number; month: number; week: number; current: number };
    };
  };
  terminals: {
    total: number;
    with_properties: number;
    empty: number;
    coverage_pct: number;
  };
  roads: {
    total: number;
    by_type: Record<string, number>;
    matrix?: Array<{ type: string; total: number }>;
  };
  jurisdictions: {
    total: number;
    by_type: Record<string, number>;
    root_id: number | null;
    regions: number;
    chartered_cities: number;
    zones: number;
    cities: number;
    sub_cities: number;
    woredas: number;
    kebeles: number;
    spatial_list?: Array<{
      id: number;
      name: string;
      code: string;
      properties_count: number;
    }>;
  };
  setup: {
    complete: boolean;
    has_woredas: boolean;
    has_roads: boolean;
    has_terminals?: boolean;
    has_properties: boolean;
    woreda_count: number;
    road_count: number;
    terminal_count?: number;
    property_count: number;
    empty_terminals?: number;
    disputed_properties: number;
  };
  qr_scans: {
    total: number;
    today: number;
    this_week: number;
    last_30_days: number;
  };
  users: {
    total: number;
    active: number;
  };
  recent_properties: Array<{
    id: number;
    full_code: string;
    property_number: string;
    property_type: string | null;
    category: string | null;
    status: string;
    status_label: string;
    terminal_name?: string | null;
    block_name?: string | null;
    registered_by: string | null;
    created_at: string;
  }>;
  pending_list: Array<{
    id: number;
    full_code: string;
    property_type: string | null;
    terminal_name?: string | null;
    block_name?: string | null;
    created_at: string;
  }>;
  terminal_coverage: Array<{
    id: number;
    name: string;
    code: string;
    full_path_code: string | null;
    properties_count: number;
    active_count?: number;
    pending_count?: number;
    jurisdiction: string | null;
  }>;
  block_coverage?: Array<{
    id: number;
    name: string;
    code: string;
    full_path_code: string | null;
    properties_count: number;
    active_count?: number;
    pending_count?: number;
    jurisdiction: string | null;
  }>;
}

export const propertyRegistryStatsApi = {
  getStats: async (): Promise<PropertyRegistryStats> => {
    const { data } = await api.get('/admin/property-registry/stats');
    return data.data;
  },
};
