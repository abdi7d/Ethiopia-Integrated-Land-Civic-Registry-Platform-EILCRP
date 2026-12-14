/**
 * Spatial API client
 * Wraps spatial endpoints from SpatialController.
 */
import api from '../api';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DetectedJurisdiction {
  id: number;
  name: string;
  type: string;
  full_path: string | null;
}

export interface GeometryUpdateResult {
  geometry_saved: boolean;
  length_meters?: number | null;
  bounding_box?: { min_lng: number; min_lat: number; max_lng: number; max_lat: number } | null;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const spatialApi = {
  /**
   * Auto-detect which jurisdictions a road crosses based on its geometry.
   */
  detectRoadJurisdictions: async (roadId: number): Promise<{
    road: { id: number; name: string };
    detected: DetectedJurisdiction[];
    count: number;
    note: string;
  }> => {
    const { data } = await api.post(`/admin/spatial/roads/${roadId}/detect-jurisdictions`);
    return data.data;
  },

  /**
   * Save a road's geometry from a WKT LineString.
   */
  updateRoadGeometry: async (roadId: number, geometryWkt: string): Promise<GeometryUpdateResult> => {
    const { data } = await api.put(`/admin/spatial/roads/${roadId}/geometry`, {
      geometry_wkt: geometryWkt,
    });
    return data.data;
  },

  /**
   * Get a jurisdiction's current polygon geometry as WKT.
   */
  getJurisdictionGeometry: async (jurisdictionId: number): Promise<string | null> => {
    try {
      const { data } = await api.get(`/admin/spatial/jurisdictions/${jurisdictionId}/wkt`);
      return data.data?.wkt ?? null;
    } catch {
      return null;
    }
  },

  /**
   * Save a jurisdiction's polygon geometry from WKT.
   */
  updateJurisdictionGeometry: async (jurisdictionId: number, geometryWkt: string): Promise<GeometryUpdateResult> => {
    const { data } = await api.put(`/admin/spatial/jurisdictions/${jurisdictionId}/geometry`, {
      geometry_wkt: geometryWkt,
    });
    return data.data;
  },
};
