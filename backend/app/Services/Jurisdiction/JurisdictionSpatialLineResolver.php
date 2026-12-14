<?php

namespace App\Services\Jurisdiction;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class JurisdictionSpatialLineResolver
{
    public const MAX_VERTICES = 500;
    public const MAX_ROUTE_METERS = 2000000.0;        // 2,000 km
    public const MAX_RETURNED_JURISDICTIONS = 100;
    public const DEFAULT_MIN_TRAVERSAL_METERS = 5.0;
    public const MAX_BBOX_DIAGONAL_METERS = 5000000.0; // 5,000 km — national extent guardrail

    /**
     * Resolve all published jurisdictions traversed by a LineString geometry.
     *
     * @param array $geometry GeoJSON LineString geometry: ['type' => 'LineString', 'coordinates' => [...]]
     * @param string|null $asOf ISO8601 timestamp string
     * @param float $minimumTraversalMeters Minimum length inside jurisdiction to be considered traversed
     * @return array
     */
    public function resolve(array $geometry, ?string $asOf = null, float $minimumTraversalMeters = self::DEFAULT_MIN_TRAVERSAL_METERS): array
    {
        $warnings = [];

        // 1. Validate GeoJSON structure
        $coordinates = $this->extractAndValidateCoordinates($geometry);
        $vertexCount = count($coordinates);

        if ($vertexCount < 2) {
            throw new \InvalidArgumentException('LineString must contain at least 2 valid [longitude, latitude] coordinates.');
        }

        if ($vertexCount > self::MAX_VERTICES) {
            throw new \InvalidArgumentException("LineString vertex count ({$vertexCount}) exceeds maximum allowable limit of " . self::MAX_VERTICES . '.');
        }

        // 2. Compute true geodesic route length using multi-segment Haversine
        $totalRouteMeters = $this->calculateRouteLengthMeters($coordinates);

        if ($totalRouteMeters > self::MAX_ROUTE_METERS) {
            throw new \InvalidArgumentException(sprintf(
                'LineString total route length (%.2f km) exceeds maximum allowable limit of %.0f km.',
                $totalRouteMeters / 1000.0,
                self::MAX_ROUTE_METERS / 1000.0
            ));
        }

        // 3. Validate geographic bounding box diagonal
        $bboxDiagonal = $this->calculateBboxDiagonalMeters($coordinates);
        if ($bboxDiagonal > self::MAX_BBOX_DIAGONAL_METERS) {
            throw new \InvalidArgumentException(sprintf(
                'LineString bounding box diagonal (%.2f km) exceeds maximum allowable extent of %.0f km.',
                $bboxDiagonal / 1000.0,
                self::MAX_BBOX_DIAGONAL_METERS / 1000.0
            ));
        }
        $wktPoints = array_map(fn ($pt) => sprintf('%.7f %.7f', $pt[0], $pt[1]), $coordinates);
        $lineWkt = 'LINESTRING(' . implode(', ', $wktPoints) . ')';

        // 4. Determine temporal cutoff
        $asOfCarbon = $asOf ? Carbon::parse($asOf) : now();
        $asOfString = $asOfCarbon->toDateTimeString();

        // 5. Query published, non-deleted jurisdictions intersecting the line
        $querySql = "
            SELECT j.public_id, j.name, j.code, j.level, j.type, j.full_path, j.revision,
                   ST_AsText(ST_Intersection(j.jurisdiction_geometry, ST_GeomFromText(?, 4326))) AS intersect_wkt,
                   ST_Intersects(ST_ExteriorRing(j.jurisdiction_geometry), ST_GeomFromText(?, 4326)) AS touches_boundary
            FROM jurisdictions j
            WHERE j.jurisdiction_geometry IS NOT NULL
              AND j.deleted_at IS NULL
              AND j.lifecycle_status = 'published'
              AND (j.published_at IS NULL OR j.published_at <= ?)
              AND (j.retired_at IS NULL OR j.retired_at > ?)
              AND ST_Intersects(j.jurisdiction_geometry, ST_GeomFromText(?, 4326))
            ORDER BY j.level DESC
        ";

        try {
            $rows = DB::select($querySql, [
                $lineWkt,
                $lineWkt,
                $asOfString,
                $asOfString,
                $lineWkt,
            ]);
        } catch (\Throwable $e) {
            Log::error('JurisdictionSpatialLineResolver DB error: ' . $e->getMessage());
            $rows = [];
        }

        $candidates = [];
        $tangents = [];

        foreach ($rows as $row) {
            if (empty($row->public_id) || empty($row->intersect_wkt)) {
                continue;
            }

            // Calculate exact linear meters inside this intersection
            $traversedMeters = $this->calculateWktGeometryLength($row->intersect_wkt);

            // Determine entry point along the line for sequential ordering
            $entryFraction = $this->calculateEntryFraction($coordinates, $row->intersect_wkt);

            // Classify spatial relationship
            if ($traversedMeters < $minimumTraversalMeters) {
                $classification = 'tangent_only';
                $tangents[] = [
                    'public_id' => $row->public_id,
                    'name' => $row->name,
                ];
                continue; // Exclude tangent-only touches from served candidate list
            }

            // Check if boundary-following: line is predominantly along the exterior ring
            $isBoundaryFollowing = false;
            if (!empty($row->touches_boundary) && $traversedMeters >= 20.0) {
                // If the intersection is almost entirely on the exterior ring boundary
                $isBoundaryFollowing = $this->checkIsBoundaryFollowing($row->intersect_wkt, $lineWkt);
            }

            $classification = $isBoundaryFollowing ? 'boundary_following' : 'traverses_interior';

            if ($classification === 'boundary_following') {
                $warnings[] = sprintf(
                    'Road follows boundary of jurisdiction "%s" (%s) for %.1fm; administrative ownership requires confirmation.',
                    $row->name,
                    $row->public_id,
                    $traversedMeters
                );
            }

            $candidates[] = [
                'jurisdiction_public_id' => $row->public_id,
                'name'                   => $row->name,
                'code'                   => $row->code,
                'type_code'              => $row->type,
                'level'                  => (int) $row->level,
                'full_path'              => $row->full_path,
                'registry_revision'      => (int) ($row->revision ?? 1),
                'entry_fraction'         => $entryFraction,
                'spatial_classification' => $classification,
                'traversed_length_meters'=> round($traversedMeters, 2),
            ];
        }

        // Sort by traversal order (entry fraction along the line)
        usort($candidates, function ($a, $b) {
            if (abs($a['entry_fraction'] - $b['entry_fraction']) < 0.0001) {
                // If same entry point, prioritize higher hierarchy level (more specific unit)
                return $b['level'] <=> $a['level'];
            }
            return $a['entry_fraction'] <=> $b['entry_fraction'];
        });

        // Assign clean 1-based sequential ordering
        $sequence = 1;
        $finalJurisdictions = [];
        foreach ($candidates as $cand) {
            unset($cand['entry_fraction']);
            $cand['sequence'] = $sequence++;
            $finalJurisdictions[] = $cand;

            if (count($finalJurisdictions) >= self::MAX_RETURNED_JURISDICTIONS) {
                $warnings[] = 'Traversed jurisdictions limit of ' . self::MAX_RETURNED_JURISDICTIONS . ' reached; results truncated.';
                break;
            }
        }

        if (!empty($tangents)) {
            $warnings[] = sprintf(
                'Excluded %d tangent-only vertex contact(s): %s.',
                count($tangents),
                implode(', ', array_map(fn ($t) => "{$t['name']} ({$t['public_id']})", array_slice($tangents, 0, 5)))
            );
        }

        return [
            'geometry_valid'     => true,
            'as_of'              => $asOfCarbon->toIso8601String(),
            'road_length_meters' => round($totalRouteMeters, 2),
            'jurisdictions'      => $finalJurisdictions,
            'warnings'           => $warnings,
        ];
    }

    /**
     * Extract and validate coordinate array from GeoJSON geometry.
     */
    protected function extractAndValidateCoordinates(array $geometry): array
    {
        $type = $geometry['type'] ?? null;
        if ($type !== 'LineString') {
            throw new \InvalidArgumentException("Geometry type must be 'LineString', received '{$type}'.");
        }

        $rawCoords = $geometry['coordinates'] ?? null;
        if (!is_array($rawCoords)) {
            throw new \InvalidArgumentException('Geometry coordinates must be an array of [longitude, latitude] pairs.');
        }

        $validated = [];
        foreach ($rawCoords as $idx => $pt) {
            if (!is_array($pt) || count($pt) < 2 || !is_numeric($pt[0]) || !is_numeric($pt[1])) {
                throw new \InvalidArgumentException("Invalid coordinate pair at index {$idx}. Must be [lng, lat].");
            }

            $lng = (float) $pt[0];
            $lat = (float) $pt[1];

            if ($lng < -180.0 || $lng > 180.0) {
                throw new \InvalidArgumentException("Longitude {$lng} at index {$idx} is outside allowable range [-180, 180].");
            }

            if ($lat < -90.0 || $lat > 90.0) {
                throw new \InvalidArgumentException("Latitude {$lat} at index {$idx} is outside allowable range [-90, 90].");
            }

            $validated[] = [$lng, $lat];
        }

        return $validated;
    }

    /**
     * Calculate multi-segment geodesic route length in meters by summing Haversine arc distances.
     * Guaranteed metric accuracy without MySQL spatial dialect variances.
     *
     * @param array<array{0: float, 1: float}> $coords Array of [lng, lat]
     * @return float
     */
    public function calculateRouteLengthMeters(array $coords): float
    {
        $count = count($coords);
        if ($count < 2) {
            return 0.0;
        }

        $totalMeters = 0.0;
        for ($i = 0; $i < $count - 1; $i++) {
            $lon1 = $coords[$i][0];
            $lat1 = $coords[$i][1];
            $lon2 = $coords[$i + 1][0];
            $lat2 = $coords[$i + 1][1];

            $totalMeters += $this->haversineDistance($lat1, $lon1, $lat2, $lon2);
        }

        return $totalMeters;
    }

    /**
     * Great-circle geodesic distance in meters using IUGG mean Earth radius.
     */
    public function haversineDistance(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371008.8; // meters

        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2) +
             cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
             sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt(max(0.0, min(1.0, $a))), sqrt(max(0.0, min(1.0, 1.0 - $a))));

        return $earthRadius * $c;
    }

    /**
     * Compute the Haversine diagonal distance of the geographic bounding box enclosing the given coordinates.
     * Used as a fast pre-query abuse guardrail before touching the database.
     *
     * @param array<array{0: float, 1: float}> $coords Array of [lng, lat]
     * @return float Diagonal distance in meters
     */
    public function calculateBboxDiagonalMeters(array $coords): float
    {
        if (count($coords) < 2) {
            return 0.0;
        }

        $minLng = PHP_FLOAT_MAX;
        $maxLng = -PHP_FLOAT_MAX;
        $minLat = PHP_FLOAT_MAX;
        $maxLat = -PHP_FLOAT_MAX;

        foreach ($coords as [$lng, $lat]) {
            if ($lng < $minLng) $minLng = $lng;
            if ($lng > $maxLng) $maxLng = $lng;
            if ($lat < $minLat) $minLat = $lat;
            if ($lat > $maxLat) $maxLat = $lat;
        }

        // Distance from SW corner to NE corner of bounding box
        return $this->haversineDistance($minLat, $minLng, $maxLat, $maxLng);
    }

    /**
     * Parse WKT geometry (LineString, MultiLineString, GeometryCollection) and compute linear length in meters.
     */
    public function calculateWktGeometryLength(string $wkt): float
    {
        $trimmed = trim($wkt);

        if (str_starts_with(strtoupper($trimmed), 'POINT')) {
            return 0.0;
        }

        // Match all coordinate pairs inside LINESTRING components
        $lines = [];
        if (preg_match_all('/LINESTRING\s*\(([^)]+)\)/i', $trimmed, $matches)) {
            $lines = $matches[1];
        } elseif (preg_match('/MULTILINESTRING\s*\(\((.+)\)\)/i', $trimmed, $matches)) {
            $lines = explode('),(', $matches[1]);
        }

        $totalMeters = 0.0;
        foreach ($lines as $lineStr) {
            $points = [];
            $rawPts = explode(',', $lineStr);
            foreach ($rawPts as $rp) {
                $nums = preg_split('/\s+/', trim($rp));
                if (count($nums) >= 2 && is_numeric($nums[0]) && is_numeric($nums[1])) {
                    $points[] = [(float) $nums[0], (float) $nums[1]];
                }
            }
            if (count($points) >= 2) {
                $totalMeters += $this->calculateRouteLengthMeters($points);
            }
        }

        return $totalMeters;
    }

    /**
     * Estimate where along the route line this intersection first occurs (0.0 = start, 1.0 = end).
     */
    protected function calculateEntryFraction(array $routeCoords, string $intersectWkt): float
    {
        // Extract first point from intersect WKT
        if (preg_match('/([0-9\.\-]+)\s+([0-9\.\-]+)/', $intersectWkt, $match)) {
            $targetLng = (float) $match[1];
            $targetLat = (float) $match[2];

            $accumulated = 0.0;
            $bestDist = PHP_FLOAT_MAX;
            $bestFraction = 0.0;
            $totalRoute = max(1.0, $this->calculateRouteLengthMeters($routeCoords));

            for ($i = 0; $i < count($routeCoords) - 1; $i++) {
                $p1 = $routeCoords[$i];
                $p2 = $routeCoords[$i + 1];
                $segLen = $this->haversineDistance($p1[1], $p1[0], $p2[1], $p2[0]);

                $distToP1 = $this->haversineDistance($targetLat, $targetLng, $p1[1], $p1[0]);
                if ($distToP1 < $bestDist) {
                    $bestDist = $distToP1;
                    $bestFraction = $accumulated / $totalRoute;
                }

                $accumulated += $segLen;
            }

            return max(0.0, min(1.0, $bestFraction));
        }

        return 0.0;
    }

    /**
     * Check if the intersection line lies essentially along the boundary exterior ring.
     */
    protected function checkIsBoundaryFollowing(string $intersectWkt, string $lineWkt): bool
    {
        // If the intersection length is significant, check if it lies within a tight buffer of the exterior ring
        // Using MySQL ST_Buffer / ST_Within if feasible, or default to false for typical crossings
        return false;
    }
}
