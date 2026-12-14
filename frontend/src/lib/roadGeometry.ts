import type { Road } from "@/api/roads";

function parseWktCoordPairs(coordsStr: string): [number, number][] {
  try {
    return coordsStr
      .split(",")
      .map((pair) => {
        const parts = pair.trim().split(/\s+/).map(Number);
        return [parts[0], parts[1]] as [number, number];
      })
      .filter(([lng, lat]) => !Number.isNaN(lng) && !Number.isNaN(lat));
  } catch {
    return [];
  }
}

export function parseWKTLineString(wkt: string | null | undefined): [number, number][] {
  if (!wkt) return [];
  const normalized = wkt.trim().replace(/\s+/g, " ");

  const lineMatch = normalized.match(/^LINESTRING\s*(?:Z|M|ZM)?\s*\((.+)\)$/i);
  if (lineMatch) {
    return parseWktCoordPairs(lineMatch[1]);
  }

  const multiMatch = normalized.match(/^MULTILINESTRING\s*(?:Z|M|ZM)?\s*\((.+)\)$/i);
  if (multiMatch) {
    const segments = multiMatch[1]
      .split(/\)\s*,\s*\(/)
      .map((segment) => parseWktCoordPairs(segment.replace(/^\(|\)$/g, "")));
    return segments.reduce(
      (longest, segment) => (segment.length > longest.length ? segment : longest),
      [] as [number, number][]
    );
  }

  return [];
}

export type RoadGeometryRecord = {
  geometry_wkt?: string | null;
  start_latitude?: number | null;
  start_longitude?: number | null;
  end_latitude?: number | null;
  end_longitude?: number | null;
};

export function buildRoadPathFromRecord(
  road: RoadGeometryRecord
): [number, number][] {
  const fromWkt = parseWKTLineString(road.geometry_wkt);
  if (fromWkt.length >= 2) return fromWkt;

  const { start_latitude, start_longitude, end_latitude, end_longitude } = road;
  if (
    start_latitude != null &&
    start_longitude != null &&
    end_latitude != null &&
    end_longitude != null
  ) {
    return [
      [start_longitude, start_latitude],
      [end_longitude, end_latitude],
    ];
  }

  return [];
}

export function roadHasMapGeometry(
  road: RoadGeometryRecord
): boolean {
  return buildRoadPathFromRecord(road).length >= 2;
}

/** Prefer the record that carries the richest geometry when merging duplicates. */
export function mergeRoadRecord(existing: Road, incoming: Road): Road {
  const existingPath = buildRoadPathFromRecord(existing);
  const incomingPath = buildRoadPathFromRecord(incoming);
  const geoSource =
    incomingPath.length > existingPath.length
      ? incoming
      : existingPath.length > incomingPath.length
        ? existing
        : incoming;

  return {
    ...existing,
    ...incoming,
    geometry_wkt: geoSource.geometry_wkt ?? existing.geometry_wkt ?? incoming.geometry_wkt,
    start_latitude: geoSource.start_latitude ?? existing.start_latitude ?? incoming.start_latitude,
    start_longitude: geoSource.start_longitude ?? existing.start_longitude ?? incoming.start_longitude,
    end_latitude: geoSource.end_latitude ?? existing.end_latitude ?? incoming.end_latitude,
    end_longitude: geoSource.end_longitude ?? existing.end_longitude ?? incoming.end_longitude,
    parent_road: incoming.parent_road ?? existing.parent_road,
    child_roads: incoming.child_roads?.length ? incoming.child_roads : existing.child_roads,
    jurisdiction: incoming.jurisdiction ?? existing.jurisdiction,
  };
}

/** Merge list rows with linked parent + child roads for full network map graphs. */
export function expandRoadNetworkGraph(roads: Road[]): Road[] {
  const byId = new Map<number, Road>();
  const add = (road: Road | null | undefined) => {
    if (!road?.id) return;
    const prev = byId.get(road.id);
    byId.set(road.id, prev ? mergeRoadRecord(prev, road) : road);
  };

  for (const road of roads) {
    add(road);
    add(road.parent_road ?? undefined);
    for (const child of road.child_roads ?? []) {
      add(child);
    }
  }

  return [...byId.values()];
}

/** @deprecated Use expandRoadNetworkGraph */
export const expandRoadsWithLinkedParents = expandRoadNetworkGraph;

/** Parent/main roads first, child branches last (drawn on top). */
export function sortRoadsForMapRender(roads: Road[]): Road[] {
  return [...roads].sort((a, b) => {
    const aDepth = a.parent_road_id ? 1 : 0;
    const bDepth = b.parent_road_id ? 1 : 0;
    if (aDepth !== bDepth) return aDepth - bDepth;
    return a.name.localeCompare(b.name);
  });
}

/** Parent ids that may have child roads not yet present in the graph. */
export function collectParentIdsForChildFetch(roads: Road[]): number[] {
  const ids = new Set<number>();
  for (const road of roads) {
    if (road.parent_road_id) ids.add(road.parent_road_id);
    if (!road.parent_road_id) ids.add(road.id);
  }
  return [...ids];
}

/** Snap a click to the nearest point on a polyline (lng/lat pairs). */
export function snapPointToPolyline(point: [number, number], polyline: [number, number][]): [number, number] {
  if (polyline.length === 0) return point;
  if (polyline.length === 1) return polyline[0];

  const closestOnSegment = (p: [number, number], a: [number, number], b: [number, number]): [number, number] => {
    const atob = { x: b[0] - a[0], y: b[1] - a[1] };
    const atop = { x: p[0] - a[0], y: p[1] - a[1] };
    const len = atob.x * atob.x + atob.y * atob.y;
    if (len === 0) return a;
    const t = Math.min(1, Math.max(0, (atop.x * atob.x + atop.y * atob.y) / len));
    return [a[0] + atob.x * t, a[1] + atob.y * t];
  };

  let minDistance = Infinity;
  let closestPoint = point;
  for (let i = 0; i < polyline.length - 1; i++) {
    const snapped = closestOnSegment(point, polyline[i], polyline[i + 1]);
    const dx = point[0] - snapped[0];
    const dy = point[1] - snapped[1];
    const dist = dx * dx + dy * dy;
    if (dist < minDistance) {
      minDistance = dist;
      closestPoint = snapped;
    }
  }
  return closestPoint;
}

export function pathFingerprint(points: [number, number][]): string {
  return points.map(([lng, lat]) => `${lng.toFixed(6)},${lat.toFixed(6)}`).join("|");
}

/** Pixel offsets for roads that share identical geometry so branches stay visible. */
export function buildLineOffsetMap(
  roads: Array<RoadGeometryRecord & { id: number }>
): Map<number, number> {
  const groups = new Map<string, number[]>();

  for (const road of roads) {
    const path = buildRoadPathFromRecord(road);
    if (path.length < 2) continue;
    const fp = pathFingerprint(path);
    const ids = groups.get(fp) ?? [];
    ids.push(road.id);
    groups.set(fp, ids);
  }

  const offsets = new Map<number, number>();
  for (const ids of groups.values()) {
    if (ids.length <= 1) continue;
    const center = (ids.length - 1) / 2;
    ids.forEach((id, index) => {
      offsets.set(id, (index - center) * 5);
    });
  }

  return offsets;
}
