import type { Jurisdiction } from "@/api/jurisdictions";

export type BoundarySource = "geojson" | "profile_wkt" | "spatial_wkt" | "none";

export interface ResolvedJurisdictionBoundary {
  geojson?: GeoJSON.Feature | GeoJSON.FeatureCollection;
  wkt?: string;
  isSynthetic?: boolean;
  /** Centroid point from latitude/longitude or polygon center */
  point?: { lat: number; lng: number };
  source: BoundarySource;
}

function cleanCoordPair(pt: any): [number, number] | null {
  if (!Array.isArray(pt) || pt.length < 2) return null;
  const x = Number(pt[0]);
  const y = Number(pt[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  // Ethiopia heuristic: Lat is 2..16, Lng is 32..49
  if (x >= 2 && x <= 16 && y >= 32 && y <= 49) {
    return [y, x];
  }
  return [x, y];
}

function cleanLinearRing(ring: any): [number, number][] {
  if (!Array.isArray(ring)) return [];
  const valid: [number, number][] = [];
  for (const pt of ring) {
    const cleaned = cleanCoordPair(pt);
    if (cleaned) valid.push(cleaned);
  }
  if (valid.length >= 3) {
    const first = valid[0];
    const last = valid[valid.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      valid.push([first[0], first[1]]);
    }
  }
  return valid;
}

/** Auto-detect and fix inverted [Lat, Lng] coordinates for Ethiopia / East Africa region */
export function normalizeCoordinatesLngLat(coords: any): any {
  if (!Array.isArray(coords) || coords.length === 0) return coords;
  if (typeof coords[0] === "number" && typeof coords[1] === "number") {
    return cleanCoordPair(coords) || coords;
  }
  // If this is a linear ring (array of coordinate pairs)
  if (Array.isArray(coords[0]) && typeof coords[0][0] === "number") {
    return cleanLinearRing(coords);
  }
  return coords.map(normalizeCoordinatesLngLat);
}

/** Parse boundary_geojson whether stored as object or JSON string (handles recursive double-encoded strings). */
export function parseBoundaryGeoJson(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null;
  let parsed = raw;

  // Unpack recursive JSON strings if double-encoded
  while (typeof parsed === "string") {
    try {
      const next = JSON.parse(parsed);
      if (next === parsed) break;
      parsed = next;
    } catch {
      return null;
    }
  }

  if (typeof parsed === "object" && parsed !== null) {
    return parsed as Record<string, unknown>;
  }
  return null;
}

/** Normalize any GeoJSON shape into a Feature or FeatureCollection for MapLibre. */
export function normalizeToFeatureGeoJson(
  rawGeoJson: unknown
): GeoJSON.Feature | GeoJSON.FeatureCollection | null {
  const geojson = parseBoundaryGeoJson(rawGeoJson);
  if (!geojson || typeof geojson !== "object") return null;

  const type = (geojson as any).type as string | undefined;

  if (type === "Feature") {
    const geom = (geojson as any).geometry;
    if (geom && geom.coordinates) {
      geom.coordinates = normalizeCoordinatesLngLat(geom.coordinates);
    }
    return {
      type: "Feature",
      properties: (geojson as any).properties || {},
      geometry: geom || { type: "Polygon", coordinates: [] },
    } as unknown as GeoJSON.Feature;
  }

  if (type === "FeatureCollection") {
    const features = ((geojson as any).features || []).map((f: any) => {
      if (f?.geometry?.coordinates) {
        f.geometry.coordinates = normalizeCoordinatesLngLat(f.geometry.coordinates);
      }
      return {
        type: "Feature",
        properties: f?.properties || {},
        geometry: f?.geometry || { type: "Polygon", coordinates: [] },
      };
    });
    return {
      type: "FeatureCollection",
      features,
    } as unknown as GeoJSON.FeatureCollection;
  }

  if (type === "Polygon" || type === "MultiPolygon" || type === "LineString" || type === "Point") {
    const coords = normalizeCoordinatesLngLat((geojson as any).coordinates);
    return {
      type: "Feature",
      properties: {},
      geometry: {
        type,
        coordinates: coords,
      } as any,
    };
  }

  if (type === "GeometryCollection") {
    const geometries = ((geojson as any).geometries || [])
      .filter((g: any) => g && g.coordinates)
      .map((g: any) => ({
        type: "Feature",
        properties: {},
        geometry: {
          ...g,
          coordinates: normalizeCoordinatesLngLat(g.coordinates),
        },
      }));
    if (geometries.length > 0) {
      return {
        type: "FeatureCollection",
        features: geometries,
      } as unknown as GeoJSON.FeatureCollection;
    }
  }

  return null;
}

/** Extract polygon boundary or a point location from any supported GeoJSON upload. */
export function extractBoundaryFromGeoJson(
  rawGeoJson: unknown
): { polygon?: GeoJSON.Feature | GeoJSON.FeatureCollection; point?: { lat: number; lng: number } } {
  const geojson = parseBoundaryGeoJson(rawGeoJson);
  if (!geojson || typeof geojson !== "object") return {};

  const type = geojson.type as string | undefined;

  const pointFromCoords = (coords: unknown): { lat: number; lng: number } | undefined => {
    if (!Array.isArray(coords) || coords.length < 2) return undefined;
    let lng = Number(coords[0]);
    let lat = Number(coords[1]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return undefined;
    // Auto-fix if flipped
    if (lng >= 2 && lng <= 16 && lat >= 32 && lat <= 49) {
      const tmp = lng;
      lng = lat;
      lat = tmp;
    }
    return { lat, lng };
  };

  if (type === "Point") {
    const pt = pointFromCoords(geojson.coordinates);
    return pt ? { point: pt } : {};
  }

  if (type === "Polygon" || type === "MultiPolygon") {
    const normalized = normalizeToFeatureGeoJson(geojson);
    return normalized ? { polygon: normalized } : {};
  }

  if (type === "Feature") {
    const geom = geojson.geometry as { type?: string; coordinates?: unknown } | undefined;
    if (geom?.type === "Polygon" || geom?.type === "MultiPolygon") {
      const normalized = normalizeToFeatureGeoJson(geojson);
      return normalized ? { polygon: normalized } : {};
    }
    if (geom?.type === "Point") {
      const pt = pointFromCoords(geom.coordinates);
      return pt ? { point: pt } : {};
    }
  }

  if (type === "FeatureCollection") {
    const normalized = normalizeToFeatureGeoJson(geojson);
    if (normalized) {
      return { polygon: normalized };
    }
    const features = (geojson.features as Array<{ geometry?: { type?: string; coordinates?: unknown } }>) ?? [];
    const pointFeature = features.find((f) => f.geometry?.type === "Point");
    if (pointFeature?.geometry?.coordinates) {
      const pt = pointFromCoords(pointFeature.geometry.coordinates);
      return pt ? { point: pt } : {};
    }
  }

  return {};
}

/** True when boundary can be resolved from list/detail payload without a spatial API call. */
export function hasInlineJurisdictionBoundary(jurisdiction: Jurisdiction): boolean {
  if (parseBoundaryGeoJson(jurisdiction.boundary_geojson)) return true;
  if (jurisdiction.profile?.boundary_wkt) return true;
  const spatialWkt = (jurisdiction as Jurisdiction & { spatial_geometry_wkt?: string | null })
    .spatial_geometry_wkt;
  return !!spatialWkt;
}

/** Parse POLYGON / MULTIPOLYGON WKT into a GeoJSON Feature for map layers and fit-bounds. */
export function wktToFeatureGeoJson(wkt: string): GeoJSON.Feature | null {
  if (!wkt) return null;

  try {
    const cleaned = wkt.replace(/^SRID=\d+\s*;\s*/i, "").trim();
    const typeMatch = cleaned.match(/^(POLYGON|MULTIPOLYGON)\s*/i);
    if (!typeMatch) return null;

    const type = typeMatch[1].toUpperCase();
    const content = cleaned.substring(typeMatch[0].length).trim();

    if (type === "POLYGON") {
      const rings = content.slice(1, -1).split(/\)\s*,\s*\(/).map((ringStr) =>
        ringStr.replace(/[()]/g, "").split(",").map((pair) => {
          const [lng, lat] = pair.trim().split(/\s+/).map(Number);
          return [lng, lat];
        })
      );
      return {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: rings },
      };
    }

    if (type === "MULTIPOLYGON") {
      const polygons: number[][][][] = [];
      let currentPos = 1;

      while (currentPos < content.length - 1) {
        const start = content.indexOf("((", currentPos);
        if (start === -1) break;

        let depth = 0;
        let end = -1;
        for (let i = start; i < content.length; i++) {
          if (content[i] === "(") depth++;
          else if (content[i] === ")") depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }

        if (end === -1) break;

        const polyContent = content.substring(start + 1, end);
        const rings = polyContent.split(/\)\s*,\s*\(/).map((ringStr) =>
          ringStr.replace(/[()]/g, "").split(",").map((pair) => {
            const [lng, lat] = pair.trim().split(/\s+/).map(Number);
            return [lng, lat];
          })
        );
        polygons.push(rings);
        currentPos = end + 1;
        while (content[currentPos] === "," || content[currentPos] === " ") currentPos++;
      }

      return {
        type: "Feature",
        properties: {},
        geometry: { type: "MultiPolygon", coordinates: polygons },
      };
    }
  } catch {
    return null;
  }

  return null;
}

/** Collect GeoJSON features from resolved boundaries for map fit-bounds. */
export function collectBoundaryFitGeoJsons(
  boundaries: ResolvedJurisdictionBoundary[]
): Array<GeoJSON.Feature | GeoJSON.FeatureCollection> {
  const geos: Array<GeoJSON.Feature | GeoJSON.FeatureCollection> = [];
  for (const boundary of boundaries) {
    if (boundary.source === "none") continue;
    if (boundary.geojson) {
      geos.push(boundary.geojson);
      continue;
    }
    if (boundary.wkt) {
      const feature = wktToFeatureGeoJson(boundary.wkt);
      if (feature) geos.push(feature);
    }
  }
  return geos;
}

function getJurisdictionCentroid(jurisdiction: Jurisdiction): { lat: number; lng: number } | null {
  const latRaw =
    jurisdiction.latitude ??
    jurisdiction.profile?.centroid_lat ??
    null;
  const lngRaw =
    jurisdiction.longitude ??
    jurisdiction.profile?.centroid_lng ??
    null;

  if (latRaw == null || lngRaw == null) return null;

  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  return { lat, lng };
}

/** Extract a rough centroid from polygon/FeatureCollection coordinates. */
export function getGeoJsonCentroid(
  geojson: GeoJSON.Feature | GeoJSON.FeatureCollection | Record<string, unknown> | null | undefined
): { lat: number; lng: number } | null {
  if (!geojson) return null;
  const coords: [number, number][] = [];
  const walk = (c: unknown) => {
    if (!Array.isArray(c) || c.length === 0) return;
    if (typeof c[0] === "number" && typeof c[1] === "number") {
      coords.push([c[0] as number, c[1] as number]);
      return;
    }
    c.forEach(walk);
  };

  const type = (geojson as { type?: string }).type;
  if (type === "FeatureCollection") {
    ((geojson as GeoJSON.FeatureCollection).features ?? []).forEach((f) => {
      if (f.geometry && "coordinates" in f.geometry) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        walk((f.geometry as any).coordinates);
      }
    });
  } else if (type === "Feature") {
    const geom = (geojson as GeoJSON.Feature).geometry;
    if (geom && "coordinates" in geom) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      walk((geom as any).coordinates);
    }
  } else {
    walk((geojson as { coordinates?: unknown }).coordinates);
  }

  if (!coords.length) return null;
  const lng = coords.reduce((s, c) => s + c[0], 0) / coords.length;
  const lat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
  return { lat, lng };
}

/**
 * Resolve the canonical boundary for map display.
 * Strict: Never returns synthetic fake square boxes. If no authentic polygon exists, returns { source: "none" }.
 */
export function resolveJurisdictionBoundary(
  jurisdiction: Jurisdiction | null | undefined,
  spatialWkt?: string | null
): ResolvedJurisdictionBoundary {
  if (!jurisdiction) {
    if (spatialWkt) {
      return {
        wkt: spatialWkt,
        geojson: wktToFeatureGeoJson(spatialWkt) ?? undefined,
        source: "spatial_wkt",
      };
    }
    return { source: "none" };
  }

  // 1. Primary Canonical Source: boundary_geojson
  const geojsonRaw = parseBoundaryGeoJson(jurisdiction.boundary_geojson);
  if (geojsonRaw) {
    const extracted = extractBoundaryFromGeoJson(geojsonRaw);
    if (extracted.polygon) {
      const centroid = getGeoJsonCentroid(extracted.polygon);
      return {
        geojson: extracted.polygon,
        point: centroid ?? undefined,
        isSynthetic: false,
        source: "geojson",
      };
    }
    if (extracted.point) {
      return {
        point: extracted.point,
        source: "geojson",
      };
    }
  }

  // 2. Secondary Profile WKT
  const profileWkt = jurisdiction.profile?.boundary_wkt;
  if (profileWkt) {
    return {
      wkt: profileWkt,
      geojson: wktToFeatureGeoJson(profileWkt) ?? undefined,
      source: "profile_wkt",
    };
  }

  // 3. MySQL Spatial WKT
  const spatialFromRecord = (jurisdiction as Jurisdiction & { spatial_geometry_wkt?: string | null })
    .spatial_geometry_wkt;
  const resolvedSpatialWkt = spatialWkt || spatialFromRecord;
  if (resolvedSpatialWkt) {
    return {
      wkt: resolvedSpatialWkt,
      geojson: wktToFeatureGeoJson(resolvedSpatialWkt) ?? undefined,
      source: "spatial_wkt",
    };
  }

  // 4. Centroid coordinate fallback (point only — NEVER fake square boxes)
  const centroid = getJurisdictionCentroid(jurisdiction);
  if (centroid) {
    return {
      point: centroid,
      source: "none",
    };
  }

  return { source: "none" };
}

/**
 * Robust Point-in-Polygon (Ray Casting) algorithm.
 * Validates whether a given {lat, lng} coordinate is within a GeoJSON Polygon or MultiPolygon.
 */
export function isPointInPolygon(
  point: { lat: number; lng: number } | null | undefined,
  geojsonOrWkt: unknown
): boolean {
  if (!point || point.lat == null || point.lng == null || !geojsonOrWkt) return true;

  let feature: GeoJSON.Feature | GeoJSON.FeatureCollection | null = null;
  if (typeof geojsonOrWkt === "string") {
    const parsed = parseBoundaryGeoJson(geojsonOrWkt);
    feature = parsed ? normalizeToFeatureGeoJson(parsed) : wktToFeatureGeoJson(geojsonOrWkt);
  } else if (typeof geojsonOrWkt === "object") {
    feature = normalizeToFeatureGeoJson(geojsonOrWkt as Record<string, unknown>);
  }

  if (!feature) return true;

  const checkRing = (ring: [number, number][], lng: number, lat: number): boolean => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      const intersect = ((yi > lat) !== (yj > lat)) &&
        (lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const checkPolygon = (coords: [number, number][][], lng: number, lat: number): boolean => {
    if (!coords || coords.length === 0) return false;
    // Outer ring must contain point
    if (!checkRing(coords[0], lng, lat)) return false;
    // Inner holes must NOT contain point
    for (let i = 1; i < coords.length; i++) {
      if (checkRing(coords[i], lng, lat)) return false;
    }
    return true;
  };

  const geom = feature.type === "Feature" ? feature.geometry : (feature as any).features?.[0]?.geometry;
  if (!geom) return true;

  if (geom.type === "Polygon") {
    return checkPolygon(geom.coordinates as [number, number][][], point.lng, point.lat);
  }
  if (geom.type === "MultiPolygon") {
    return (geom.coordinates as [number, number][][][]).some((poly) =>
      checkPolygon(poly, point.lng, point.lat)
    );
  }

  return true;
}

