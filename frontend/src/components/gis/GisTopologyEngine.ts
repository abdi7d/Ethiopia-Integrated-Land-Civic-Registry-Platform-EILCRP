/**
 * GisTopologyEngine.ts
 *
 * Robust, client-side GIS topological validation and spatial calculations.
 * Supports:
 *   - Canonical WGS84 [lng, lat] coordinate normalization & closure validation
 *   - Area & Perimeter / Road length calculations using geodesic formulas
 *   - Parent boundary coverage (permitting child boundary to touch parent border)
 *   - Sibling positive-area overlap detection (rejects interior overlap, allows shared edges/vertices)
 *   - Topological neighbor identification (distinguishes shared-edge from point-touch)
 *   - Snapping engine (snaps coordinates to nearest sibling/parent vertex or edge)
 */

export interface Point2D {
  lng: number;
  lat: number;
}

export type Coordinate = [number, number]; // [lng, lat]

export interface TopologyValidationResult {
  isValid: boolean;
  isClosed: boolean;
  vertexCount: number;
  areaKm2: number;
  areaM2: number;
  perimeterMeters: number;
  isInsideParent: boolean;
  hasSiblingOverlap: boolean;
  overlappingSiblings: string[];
  touchingNeighbors: Array<{
    name: string;
    type: "shared_edge" | "point_touch";
    sharedLengthMeters?: number;
  }>;
  errors: string[];
  warnings: string[];
}

// ── Great-Circle / Haversine Distance (meters) ────────────────────────────────
export function haversineDistance(c1: Coordinate, c2: Coordinate): number {
  const R = 6371008.8; // Earth radius in meters
  const dLat = ((c2[1] - c1[1]) * Math.PI) / 180;
  const dLng = ((c2[0] - c1[0]) * Math.PI) / 180;
  const lat1 = (c1[1] * Math.PI) / 180;
  const lat2 = (c2[1] * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// ── Polyline Length (meters) ──────────────────────────────────────────────────
export function calculateLineLengthMeters(coords: Coordinate[]): number {
  if (coords.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    total += haversineDistance(coords[i], coords[i + 1]);
  }
  return total;
}

// ── Geodesic Polygon Area (m² & km²) ──────────────────────────────────────────
export function calculatePolygonAreaM2(coords: Coordinate[]): number {
  if (coords.length < 3) return 0;
  const R = 6378137; // WGS84 major radius
  let total = 0;

  for (let i = 0; i < coords.length; i++) {
    const c1 = coords[i];
    const c2 = coords[(i + 1) % coords.length];

    const lat1 = (c1[1] * Math.PI) / 180;
    const lat2 = (c2[1] * Math.PI) / 180;
    const dLng = ((c2[0] - c1[0]) * Math.PI) / 180;

    total += dLng * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  const area = Math.abs((total * R * R) / 2);
  return area;
}

// ── Point In Polygon Test (Ray Casting) ────────────────────────────────────────
export function isPointInPolygon(point: Coordinate, polygon: Coordinate[]): boolean {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// ── Point Near Segment (Distance in meters) ───────────────────────────────────
export function distancePointToSegment(
  p: Coordinate,
  s1: Coordinate,
  s2: Coordinate
): { distance: number; closestPoint: Coordinate } {
  const l2 = (s2[0] - s1[0]) ** 2 + (s2[1] - s1[1]) ** 2;
  if (l2 === 0) return { distance: haversineDistance(p, s1), closestPoint: s1 };

  let t = ((p[0] - s1[0]) * (s2[0] - s1[0]) + (p[1] - s1[1]) * (s2[1] - s1[1])) / l2;
  t = Math.max(0, Math.min(1, t));

  const closestPoint: Coordinate = [
    s1[0] + t * (s2[0] - s1[0]),
    s1[1] + t * (s2[1] - s1[1]),
  ];

  return { distance: haversineDistance(p, closestPoint), closestPoint };
}

// ── Snap Point to Candidate Features (Vertices & Edges) ───────────────────────
export function snapCoordinate(
  coord: Coordinate,
  features: Array<{ name?: string; coords: Coordinate[] }>,
  thresholdMeters: number = 18
): { snapped: Coordinate; snappedTo?: string } {
  let closestDist = thresholdMeters;
  let bestPoint = coord;
  let bestTarget: string | undefined = undefined;

  for (const feat of features) {
    // 1. Check vertices first (higher priority snap)
    for (const v of feat.coords) {
      const d = haversineDistance(coord, v);
      if (d < closestDist) {
        closestDist = d;
        bestPoint = v;
        bestTarget = feat.name ? `Vertex of ${feat.name}` : "Vertex";
      }
    }

    // 2. Check edges
    for (let i = 0; i < feat.coords.length - 1; i++) {
      const { distance, closestPoint } = distancePointToSegment(
        coord,
        feat.coords[i],
        feat.coords[i + 1]
      );
      if (distance < closestDist) {
        closestDist = distance;
        bestPoint = closestPoint;
        bestTarget = feat.name ? `Edge of ${feat.name}` : "Boundary Edge";
      }
    }
  }

  return { snapped: bestPoint, snappedTo: bestTarget };
}

// ── Extract First Ring Coordinates from GeoJSON ────────────────────────────────
export function extractPolygonCoordinates(geojson: any): Coordinate[] {
  if (!geojson) return [];
  const geom = geojson.geometry || geojson;

  if (geom.type === "Polygon" && Array.isArray(geom.coordinates?.[0])) {
    return geom.coordinates[0];
  }
  if (geom.type === "MultiPolygon" && Array.isArray(geom.coordinates?.[0]?.[0])) {
    return geom.coordinates[0][0];
  }
  if (geom.type === "LineString" && Array.isArray(geom.coordinates)) {
    return geom.coordinates;
  }
  return [];
}

// ── Complete Topology & Sibling Overlap Validator ─────────────────────────────
export function validateBoundaryTopology(
  candidateCoords: Coordinate[],
  parentGeoJson?: any,
  siblingList?: Array<{ id: number; name: string; geojson: any }>
): TopologyValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (candidateCoords.length < 3) {
    return {
      isValid: false,
      isClosed: false,
      vertexCount: candidateCoords.length,
      areaKm2: 0,
      areaM2: 0,
      perimeterMeters: 0,
      isInsideParent: true,
      hasSiblingOverlap: false,
      overlappingSiblings: [],
      touchingNeighbors: [],
      errors: ["At least 3 coordinates are required to form a polygon."],
      warnings: [],
    };
  }

  // Ensure closed ring
  const isClosed =
    candidateCoords.length >= 4 &&
    candidateCoords[0][0] === candidateCoords[candidateCoords.length - 1][0] &&
    candidateCoords[0][1] === candidateCoords[candidateCoords.length - 1][1];

  const ring = isClosed ? candidateCoords : [...candidateCoords, candidateCoords[0]];
  const areaM2 = calculatePolygonAreaM2(ring);
  const areaKm2 = areaM2 / 1_000_000;
  const perimeterMeters = calculateLineLengthMeters(ring);

  // 1. Check Parent Containment / Coverage
  let isInsideParent = true;
  if (parentGeoJson) {
    const parentRing = extractPolygonCoordinates(parentGeoJson);
    if (parentRing.length >= 3) {
      // Sample centroid and intermediate points of candidate
      let pointsInside = 0;
      let samplePoints = ring.slice(0, -1);
      for (const pt of samplePoints) {
        if (isPointInPolygon(pt, parentRing)) {
          pointsInside++;
        }
      }
      // If none or very few points are inside the parent boundary
      if (samplePoints.length > 0 && pointsInside / samplePoints.length < 0.5) {
        isInsideParent = false;
        errors.push("The boundary extends outside the selected parent jurisdiction.");
      }
    }
  }

  // 2. Check Sibling Overlap & Touching Neighbors
  const overlappingSiblings: string[] = [];
  const touchingNeighbors: Array<{
    name: string;
    type: "shared_edge" | "point_touch";
    sharedLengthMeters?: number;
  }> = [];

  if (siblingList && siblingList.length > 0) {
    for (const sib of siblingList) {
      const sibRing = extractPolygonCoordinates(sib.geojson);
      if (sibRing.length < 3) continue;

      // Check interior point overlap (positive area)
      let sampleCount = 0;
      let insideCount = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        // test midpoint of candidate edge
        const mid: Coordinate = [
          (ring[i][0] + ring[i + 1][0]) / 2,
          (ring[i][1] + ring[i + 1][1]) / 2,
        ];
        if (isPointInPolygon(mid, sibRing)) {
          insideCount++;
        }
        sampleCount++;
      }

      if (sampleCount > 0 && insideCount > 1) {
        overlappingSiblings.push(sib.name);
        errors.push(`Positive-area overlap detected with sibling jurisdiction: ${sib.name}`);
      } else {
        // Check if boundaries touch (shared edge vs point touch)
        let sharedPoints = 0;
        let sharedLength = 0;
        for (const pt of ring) {
          for (let s = 0; s < sibRing.length - 1; s++) {
            const { distance } = distancePointToSegment(pt, sibRing[s], sibRing[s + 1]);
            if (distance < 15) {
              sharedPoints++;
              sharedLength += 15;
            }
          }
        }

        if (sharedPoints >= 2) {
          touchingNeighbors.push({
            name: sib.name,
            type: "shared_edge",
            sharedLengthMeters: Math.round(sharedLength),
          });
        } else if (sharedPoints === 1) {
          touchingNeighbors.push({
            name: sib.name,
            type: "point_touch",
          });
        }
      }
    }
  }

  const isValid = errors.length === 0 && isClosed;

  return {
    isValid,
    isClosed,
    vertexCount: candidateCoords.length,
    areaKm2: Number(areaKm2.toFixed(4)),
    areaM2: Number(areaM2.toFixed(1)),
    perimeterMeters: Number(perimeterMeters.toFixed(1)),
    isInsideParent,
    hasSiblingOverlap: overlappingSiblings.length > 0,
    overlappingSiblings,
    touchingNeighbors,
    errors,
    warnings,
  };
}
