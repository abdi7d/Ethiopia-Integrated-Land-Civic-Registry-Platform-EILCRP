import {
  collectBoundaryFitGeoJsons,
  resolveJurisdictionBoundary,
  wktToFeatureGeoJson,
  type ResolvedJurisdictionBoundary,
} from "@/lib/jurisdictionBoundary";

type LngLat = [number, number];

/** Ray-casting point-in-ring test for a single polygon ring. */
function pointInRing(point: LngLat, ring: LngLat[]): boolean {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersects = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0) + xi;
    if (intersects) inside = !inside;
  }

  return inside;
}

function normalizeRings(boundary: ResolvedJurisdictionBoundary): LngLat[][] {
  if (boundary.wkt) {
    const feature = wktToFeatureGeoJson(boundary.wkt);
    if (!feature?.geometry) return [];
    if (feature.geometry.type === "Polygon") {
      return feature.geometry.coordinates as LngLat[][];
    }
    if (feature.geometry.type === "MultiPolygon") {
      return (feature.geometry.coordinates as LngLat[][][]).flatMap((poly) => poly);
    }
    return [];
  }

  if (!boundary.geojson) return [];

  const walkFeature = (feature: GeoJSON.Feature): LngLat[][] => {
    const geom = feature.geometry;
    if (!geom) return [];
    if (geom.type === "Polygon") return geom.coordinates as LngLat[][];
    if (geom.type === "MultiPolygon") {
      return (geom.coordinates as LngLat[][][]).flatMap((poly) => poly);
    }
    return [];
  };

  if (boundary.geojson.type === "FeatureCollection") {
    return boundary.geojson.features.flatMap((feature) => walkFeature(feature));
  }

  if (boundary.geojson.type === "Feature") {
    return walkFeature(boundary.geojson);
  }

  return [];
}

/** True when lng/lat lies inside a resolved jurisdiction boundary polygon. */
export function isPointInsideBoundary(
  lng: number,
  lat: number,
  boundary: ResolvedJurisdictionBoundary
): boolean | null {
  if (boundary.source === "none" || boundary.isSynthetic) return null;

  const rings = normalizeRings(boundary);
  if (rings.length === 0) return null;

  const point: LngLat = [lng, lat];
  return rings.some((ring) => ring.length >= 3 && pointInRing(point, ring));
}

/** Collect fit-bounds geojson for a container boundary payload. */
export function containerBoundaryToFitGeojson(
  wkt: string | null | undefined
): Array<GeoJSON.Feature | GeoJSON.FeatureCollection> {
  if (!wkt) return [];
  const boundary = resolveJurisdictionBoundary(null, wkt);
  return collectBoundaryFitGeoJsons([{ ...boundary, wkt, source: "spatial_wkt" }]);
}

/** Validate every vertex of a block polygon against a container boundary. */
export function areBlockPointsInsideBoundary(
  points: LngLat[],
  boundary: ResolvedJurisdictionBoundary
): boolean | null {
  if (points.length === 0) return null;
  for (const [lng, lat] of points) {
    const inside = isPointInsideBoundary(lng, lat, boundary);
    if (inside === false) return false;
    if (inside === null) return null;
  }
  return true;
}
