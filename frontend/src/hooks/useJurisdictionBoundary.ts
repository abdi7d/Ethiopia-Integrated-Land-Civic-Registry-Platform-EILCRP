import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useJurisdiction } from "./useJurisdictions";
import { spatialApi } from "@/api/spatial";
import {
  parseBoundaryGeoJson,
  resolveJurisdictionBoundary,
  type ResolvedJurisdictionBoundary,
} from "@/lib/jurisdictionBoundary";

/**
 * Loads a jurisdiction and resolves its map boundary from every available source:
 * boundary_geojson → profile WKT → spatial DB column → synthetic centroid box.
 */
export function useJurisdictionBoundary(jurisdictionId: number | undefined): {
  jurisdiction: ReturnType<typeof useJurisdiction>["data"];
  boundary: ResolvedJurisdictionBoundary;
  isLoading: boolean;
} {
  const { data: jurisdiction, isLoading: loadingJurisdiction } = useJurisdiction(jurisdictionId);

  const hasInlineBoundary = useMemo(() => {
    if (!jurisdiction) return false;
    if (parseBoundaryGeoJson(jurisdiction.boundary_geojson)) return true;
    if (jurisdiction.profile?.boundary_wkt) return true;
    const spatialWkt = (jurisdiction as { spatial_geometry_wkt?: string | null }).spatial_geometry_wkt;
    return !!spatialWkt;
  }, [jurisdiction]);

  const { data: spatialWkt, isLoading: loadingSpatial } = useQuery({
    queryKey: ["jurisdiction-boundary-wkt", jurisdictionId],
    queryFn: () => spatialApi.getJurisdictionGeometry(jurisdictionId!),
    enabled: !!jurisdictionId && !!jurisdiction && !hasInlineBoundary,
    staleTime: 1000 * 60 * 10,
  });

  const boundary = useMemo(
    () => resolveJurisdictionBoundary(jurisdiction, spatialWkt),
    [jurisdiction, spatialWkt]
  );

  return {
    jurisdiction,
    boundary,
    isLoading: loadingJurisdiction || loadingSpatial,
  };
}
