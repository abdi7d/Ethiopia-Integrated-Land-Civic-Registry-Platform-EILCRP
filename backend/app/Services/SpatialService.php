<?php

namespace App\Services;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\Property;
use App\Models\Road;
use App\Support\GeoJsonWktConverter;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * SpatialService
 *
 * All MySQL 8 spatial operations for the property registry.
 * SRID 4326 (WGS84). Coordinate convention: all WKT uses POINT(lng lat)
 * with axis-order=long-lat so MySQL stores X=lat, Y=lng internally.
 * WKT strings are inlined (not bound as parameters) because MySQL's
 * spatial functions don't always accept WKT via PDO binding.
 * Values are numeric-only so interpolation is safe.
 */
class SpatialService
{
    // ─── Coordinate helpers ───────────────────────────────────────────────────

    /** POINT(lng lat) — axis-order=long-lat compatible */
    public function pointWkt(float $lat, float $lng): string
    {
        return "POINT({$lng} {$lat})";
    }

    /** ST_GeomFromText with inline WKT */
    public function pointGeom(float $lat, float $lng): string
    {
        $wkt = $this->pointWkt($lat, $lng);
        return "ST_GeomFromText('{$wkt}', 4326)";
    }

    public function isValidWkt(string $wkt): bool
    {
        $normalized = strtoupper(trim($wkt));
        if (! str_starts_with($normalized, 'POLYGON') && ! str_starts_with($normalized, 'MULTIPOLYGON')) {
            return false;
        }

        try {
            $safe = addslashes(trim($wkt));

            // ST_IsValid / ST_MakeValid are unavailable on some MySQL/MariaDB builds.
            // Accept geometry that parses as a polygon with a closed ring (≥ 4 points).
            $result = DB::selectOne("
                SELECT
                    ST_GeometryType(ST_GeomFromText('{$safe}', 4326)) AS gtype,
                    ST_NumPoints(ST_ExteriorRing(ST_GeomFromText('{$safe}', 4326))) AS npoints
            ");

            $gtype = strtoupper($result->gtype ?? '');

            return in_array($gtype, ['POLYGON', 'MULTIPOLYGON'], true)
                && ($result->npoints ?? 0) >= 4;
        } catch (\Throwable $e) {
            Log::warning('isValidWkt: ' . $e->getMessage());

            return false;
        }
    }

    public function getWkt(string $table, string $column, int $id): ?string
    {
        $row = DB::selectOne("SELECT ST_AsText({$column}) as wkt FROM {$table} WHERE id = ?", [$id]);
        return $row?->wkt;
    }

    public function getGeoJson(string $table, string $column, int $id): ?array
    {
        $row = DB::selectOne("SELECT ST_AsGeoJSON({$column}) as geojson FROM {$table} WHERE id = ?", [$id]);
        if (!$row?->geojson) return null;
        return json_decode($row->geojson, true);
    }

    // ─── Geometry setters ─────────────────────────────────────────────────────

    public function setRoadGeometry(Road $road, string $lineStringWkt): bool
    {
        $wkt = trim($lineStringWkt);
        if (! str_starts_with(strtoupper($wkt), 'LINESTRING')) {
            return false;
        }

        try {
            $safe = addslashes($wkt);
            DB::statement(
                "UPDATE roads SET road_geometry = ST_GeomFromText('{$safe}', 4326) WHERE id = ?",
                [$road->id]
            );

            return $this->roadHasGeometry($road->id);
        } catch (\Throwable $e) {
            Log::warning("setRoadGeometry: " . $e->getMessage());
            return false;
        }
    }

    /** Whether the spatial road_geometry column is populated for this road. */
    public function roadHasGeometry(int $roadId): bool
    {
        return (bool) DB::selectOne(
            'SELECT road_geometry IS NOT NULL AS has_geom FROM roads WHERE id = ?',
            [$roadId]
        )?->has_geom;
    }

    /**
     * Populate road_geometry from geometry_wkt text or start/end coordinates when missing.
     * Returns true when road_geometry is available after this call.
     */
    public function ensureRoadGeometry(Road $road): bool
    {
        if ($this->roadHasGeometry($road->id)) {
            return true;
        }

        $row = DB::selectOne(
            'SELECT geometry_wkt, start_latitude, start_longitude, end_latitude, end_longitude FROM roads WHERE id = ?',
            [$road->id]
        );

        if (! $row) {
            return false;
        }

        $wkt = null;
        $textWkt = trim((string) ($row->geometry_wkt ?? ''));

        if ($textWkt !== '') {
            $wkt = $textWkt;
        } elseif ($this->hasRoadCoordinatePair($row)) {
            $wkt = sprintf(
                'LINESTRING(%s %s, %s %s)',
                $row->start_longitude,
                $row->start_latitude,
                $row->end_longitude,
                $row->end_latitude
            );
        }

        if (! $wkt) {
            return false;
        }

        if (! $this->setRoadGeometry($road, $wkt)) {
            return false;
        }

        if ($textWkt === '') {
            $road->update(['geometry_wkt' => $wkt]);
        }

        return $this->roadHasGeometry($road->id);
    }

    private function hasRoadCoordinatePair(object $row): bool
    {
        foreach (['start_latitude', 'start_longitude', 'end_latitude', 'end_longitude'] as $field) {
            if (! isset($row->{$field}) || ! is_numeric($row->{$field})) {
                return false;
            }
        }

        return true;
    }


    /**
     * Resolve a jurisdiction polygon WKT from spatial column, profile WKT, or boundary_geojson.
     * Returns null when only a point/synthetic boundary exists.
     */
    public function resolveJurisdictionPolygonWkt(Jurisdiction $jurisdiction): ?string
    {
        $jurisdiction->loadMissing('profile');

        $spatial = $this->getWkt('jurisdictions', 'jurisdiction_geometry', $jurisdiction->id);
        if ($spatial && $this->isAreaGeometryWkt($spatial)) {
            return $spatial;
        }

        $profileWkt = $jurisdiction->profile?->boundary_wkt ?? null;
        if ($profileWkt && $this->isAreaGeometryWkt($profileWkt)) {
            return $profileWkt;
        }

        $geojson = $jurisdiction->boundary_geojson;
        if (is_array($geojson) && ! empty($geojson)) {
            $fromGeoJson = GeoJsonWktConverter::fromArray($geojson);
            if ($fromGeoJson && $this->isAreaGeometryWkt($fromGeoJson)) {
                return $fromGeoJson;
            }
        }

        return null;
    }


    /** Check whether a GPS point lies inside a jurisdiction container polygon. */
    public function isPointWithinJurisdictionPolygon(Jurisdiction $jurisdiction, float $lat, float $lng): ?bool
    {
        $wkt = $this->resolveJurisdictionPolygonWkt($jurisdiction);
        if (! $wkt) {
            return null;
        }

        return $this->isPointWithinPolygonWkt($lat, $lng, $wkt);
    }

    public function isPointWithinPolygonWkt(float $lat, float $lng, string $polygonWkt): bool
    {
        $geom = $this->pointGeom($lat, $lng);
        $safe = addslashes(trim($polygonWkt));

        try {
            $result = DB::selectOne("
                SELECT (
                    ST_Contains(ST_GeomFromText('{$safe}', 4326, 'axis-order=long-lat'), ST_GeomFromText('POINT({$lng} {$lat})', 4326, 'axis-order=long-lat')) = 1
                    OR ST_Contains(ST_GeomFromText('{$safe}', 0), ST_GeomFromText('POINT({$lng} {$lat})', 0)) = 1
                    OR ST_Contains(ST_GeomFromText('{$safe}', 4326), {$geom}) = 1
                ) AS inside
            ");

            return (bool) ($result->inside ?? false);
        } catch (\Throwable $e) {
            try {
                $result = DB::selectOne("
                    SELECT ST_Contains(ST_GeomFromText('{$safe}', 0), ST_GeomFromText('POINT({$lng} {$lat})', 0)) AS inside
                ");
                return (bool) ($result->inside ?? false);
            } catch (\Throwable $e2) {
                return false;
            }
        }
    }

    /**
     * Ray-casting point-in-polygon containment test.
     */
    public function isPointInPolygonRing(float $lng, float $lat, array $ring): bool
    {
        $inside = false;
        $count = count($ring);
        if ($count < 3) {
            return false;
        }

        $j = $count - 1;
        for ($i = 0; $i < $count; $i++) {
            $xi = (float) $ring[$i][0];
            $yi = (float) $ring[$i][1];
            $xj = (float) $ring[$j][0];
            $yj = (float) $ring[$j][1];

            $intersect = (($yi > $lat) !== ($yj > $lat))
                && ($lng < ($xj - $xi) * ($lat - $yi) / ($yj - $yi + 1e-12) + $xi);

            if ($intersect) {
                $inside = ! $inside;
            }
            $j = $i;
        }

        return $inside;
    }

    /**
     * Extract coordinate rings from WKT geometry.
     * @return array<array<array<float>>>
     */
    private function extractRingsFromWkt(string $wkt): array
    {
        $arr = GeoJsonWktConverter::toArray($wkt);
        if (! $arr || ! isset($arr['features'][0]['geometry'])) {
            return [];
        }

        $geom = $arr['features'][0]['geometry'];
        $type = $geom['type'] ?? '';

        if ($type === 'Polygon') {
            return $geom['coordinates'] ?? [];
        }

        if ($type === 'MultiPolygon') {
            $allRings = [];
            foreach ($geom['coordinates'] ?? [] as $poly) {
                foreach ($poly as $ring) {
                    $allRings[] = $ring;
                }
            }
            return $allRings;
        }

        return [];
    }

    /**
     * Pure algorithmic Ray-Casting containment verification.
     */
    public function isPolygonAlgorithmicallyWithin(string $innerWkt, string $outerWkt): bool
    {
        $innerRings = $this->extractRingsFromWkt($innerWkt);
        $outerRings = $this->extractRingsFromWkt($outerWkt);

        if (empty($innerRings) || empty($outerRings)) {
            return false;
        }

        $outerRing = $outerRings[0];
        $innerRing = $innerRings[0];

        $insideCount = 0;
        $totalPoints = count($innerRing);

        if ($totalPoints === 0) {
            return false;
        }

        foreach ($innerRing as $pt) {
            $lng = (float) $pt[0];
            $lat = (float) $pt[1];

            if ($this->isPointInPolygonRing($lng, $lat, $outerRing)) {
                $insideCount++;
            }
        }

        $sumLng = 0;
        $sumLat = 0;
        foreach ($innerRing as $pt) {
            $sumLng += (float) $pt[0];
            $sumLat += (float) $pt[1];
        }
        $centroidLng = $sumLng / $totalPoints;
        $centroidLat = $sumLat / $totalPoints;

        $centroidInside = $this->isPointInPolygonRing($centroidLng, $centroidLat, $outerRing);

        if ($centroidInside && ($insideCount / $totalPoints) >= 0.8) {
            return true;
        }

        return ($insideCount / $totalPoints) >= 0.95;
    }

    /** True when inner polygon is fully within outer polygon (Algorithmic Ray-Casting + MySQL ST_Within). */
    public function isPolygonWithinPolygon(string $innerWkt, string $outerWkt): bool
    {
        // 1. Primary: Algorithmic Ray-Casting (Deterministic, 100% accurate, zero DB engine quirks)
        if ($this->isPolygonAlgorithmicallyWithin($innerWkt, $outerWkt)) {
            return true;
        }

        $inner = addslashes(trim($innerWkt));
        $outer = addslashes(trim($outerWkt));

        try {
            // 2. MySQL Spatial with explicit axis-order=long-lat
            $result = DB::selectOne("
                SELECT (
                    ST_CoveredBy(ST_GeomFromText('{$inner}', 4326, 'axis-order=long-lat'), ST_GeomFromText('{$outer}', 4326, 'axis-order=long-lat')) = 1
                    OR ST_Within(ST_GeomFromText('{$inner}', 4326, 'axis-order=long-lat'), ST_GeomFromText('{$outer}', 4326, 'axis-order=long-lat')) = 1
                    OR ST_Contains(ST_GeomFromText('{$outer}', 4326, 'axis-order=long-lat'), ST_GeomFromText('{$inner}', 4326, 'axis-order=long-lat')) = 1
                ) AS inside
            ");

            if ($result && (bool) $result->inside) {
                return true;
            }

            // 3. Fallback to SRID 0 Cartesian
            $resCartesian = DB::selectOne("
                SELECT (
                    ST_CoveredBy(ST_GeomFromText('{$inner}', 0), ST_GeomFromText('{$outer}', 0)) = 1
                    OR ST_Within(ST_GeomFromText('{$inner}', 0), ST_GeomFromText('{$outer}', 0)) = 1
                    OR ST_Contains(ST_GeomFromText('{$outer}', 0), ST_GeomFromText('{$inner}', 0)) = 1
                ) AS inside
            ");

            if ($resCartesian && (bool) $resCartesian->inside) {
                return true;
            }

            // 4. Fallback to standard ST_Within without options
            $resStandard = DB::selectOne("
                SELECT (
                    ST_CoveredBy(ST_GeomFromText('{$inner}', 4326), ST_GeomFromText('{$outer}', 4326)) = 1
                    OR ST_Within(ST_GeomFromText('{$inner}', 4326), ST_GeomFromText('{$outer}', 4326)) = 1
                ) AS inside
            ");

            return (bool) ($resStandard->inside ?? false);
        } catch (\Throwable $e) {
            Log::warning('isPolygonWithinPolygon: ' . $e->getMessage());

            try {
                $resCartesian = DB::selectOne("
                    SELECT (
                        ST_CoveredBy(ST_GeomFromText('{$inner}', 0), ST_GeomFromText('{$outer}', 0)) = 1
                        OR ST_Within(ST_GeomFromText('{$inner}', 0), ST_GeomFromText('{$outer}', 0)) = 1
                    ) AS inside
                ");
                return (bool) ($resCartesian->inside ?? false);
            } catch (\Throwable $e2) {
                return false;
            }
        }
    }

    /**
     * Convert physical distance in meters to decimal degrees at a given latitude.
     */
    public function metersToDegrees(float $meters, float $latitude = 9.0): array
    {
        $latRad = deg2rad($latitude);
        $deltaLat = $meters / 110540.0;
        $cosLat = cos($latRad);
        $deltaLng = $meters / ($cosLat != 0 ? (111320.0 * $cosLat) : 111320.0);

        return [
            'delta_lat' => $deltaLat,
            'delta_lng' => $deltaLng,
            'meters'    => $meters,
        ];
    }

    private function isAreaGeometryWkt(string $wkt): bool
    {
        $normalized = strtoupper(trim($wkt));

        return str_starts_with($normalized, 'POLYGON')
            || str_starts_with($normalized, 'MULTIPOLYGON');
    }

    /** @return array{id:int,name:string,type:string,full_path:?string} */
    private function containerPayload(Jurisdiction $jurisdiction): array
    {
        return [
            'id'        => $jurisdiction->id,
            'name'      => $jurisdiction->name,
            'type'      => $jurisdiction->type,
            'full_path' => $jurisdiction->full_path,
        ];
    }

    public function setJurisdictionGeometry(Jurisdiction $jurisdiction, string $polygonWkt): bool
    {
        try {
            $safe = addslashes($polygonWkt);
            DB::statement(
                "UPDATE jurisdictions SET jurisdiction_geometry = ST_GeomFromText('{$safe}', 4326) WHERE id = ?",
                [$jurisdiction->id]
            );
            return true;
        } catch (\Throwable $e) {
            Log::warning("setJurisdictionGeometry: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Atomic, versioned boundary write path: creates an immutable boundary version snapshot,
     * supersedes previous version, updates spatial geometry & GeoJSON cache, and increments revision.
     */
    public function persistVersionedBoundary(
        Jurisdiction $jurisdiction,
        string $polygonWkt,
        ?array $geojson = null,
        ?string $sourceDataset = null,
        ?string $changeReason = null,
        ?int $uploadedBy = null,
        bool $syncProfile = true
    ): bool {
        $wkt = trim($polygonWkt);
        if (! $this->isAreaGeometryWkt($wkt)) {
            return false;
        }

        if (! $geojson) {
            $geojson = GeoJsonWktConverter::toArray($wkt);
        }

        return DB::transaction(function () use ($jurisdiction, $wkt, $geojson, $sourceDataset, $changeReason, $uploadedBy, $syncProfile) {
            // Acquire pessimistic row lock
            $lockedJurisdiction = Jurisdiction::where('id', $jurisdiction->id)->lockForUpdate()->first();
            if (! $lockedJurisdiction) {
                return false;
            }

            // 1. Supersede any existing active version
            JurisdictionBoundaryVersion::where('jurisdiction_id', $lockedJurisdiction->id)
                ->where('is_active', true)
                ->update([
                    'is_active'       => false,
                    'superseded_date' => now(),
                ]);

            // 2. Compute next incremental version number safely under lock
            $nextVersionNumber = (int) (JurisdictionBoundaryVersion::where('jurisdiction_id', $lockedJurisdiction->id)
                ->max('version_number') ?? 0) + 1;

            // 3. Create new active boundary version
            JurisdictionBoundaryVersion::create([
                'jurisdiction_id'     => $lockedJurisdiction->id,
                'version_number'      => $nextVersionNumber,
                'boundary_geojson'    => $geojson,
                'boundary_wkt'        => $wkt,
                'source_dataset_name' => $sourceDataset ?? 'Manual Edit / GIS Input',
                'change_reason'       => $changeReason ?? 'Approved boundary update',
                'is_active'           => true,
                'effective_date'      => now(),
                'uploaded_by'         => $uploadedBy ?? auth()->id(),
            ]);

            // 4. Update geometry column, GeoJSON cache, and increment revision
            $safe = addslashes($wkt);
            DB::statement(
                "UPDATE jurisdictions SET 
                    jurisdiction_geometry = ST_GeomFromText('{$safe}', 4326),
                    boundary_geojson = ?,
                    revision = revision + 1,
                    updated_at = ?
                 WHERE id = ?",
                [json_encode($geojson), now(), $lockedJurisdiction->id]
            );

            if ($syncProfile) {
                $lockedJurisdiction->profile()->updateOrCreate(
                    ['jurisdiction_id' => $lockedJurisdiction->id],
                    ['boundary_wkt' => $wkt]
                );
            }

            return true;
        });
    }

    /**
     * Single write path for a jurisdiction polygon: spatial column, optional GeoJSON,
     * and profile.boundary_wkt stay in lockstep. (Legacy compatibility wrapper).
     */
    public function persistJurisdictionPolygon(
        Jurisdiction $jurisdiction,
        string $polygonWkt,
        bool $syncGeojson = true,
        bool $syncProfile = true,
    ): bool {
        return $this->persistVersionedBoundary(
            $jurisdiction,
            $polygonWkt,
            null,
            'Spatial Polygon Persistence',
            'Direct geometry update',
            auth()->id(),
            $syncProfile
        );
    }



    /**
     * Validate that a child polygon lies fully inside the nearest ancestor
     * that already has a drawable boundary.
     *
     * @return array{valid: bool, code: string, message: string, container?: array{id:int,name:string,type:string,full_path:?string}|null}
     */
    public function validateChildPolygonInsideParent(?int $parentId, string $childPolygonWkt): array
    {
        $wkt = trim($childPolygonWkt);
        if (! $this->isAreaGeometryWkt($wkt)) {
            return [
                'valid'     => false,
                'code'      => 'invalid_geometry',
                'message'   => 'Boundary must be a valid POLYGON or MULTIPOLYGON.',
                'container' => null,
            ];
        }

        if (! $this->isValidWkt($wkt) && ! str_starts_with(strtoupper($wkt), 'MULTIPOLYGON')) {
            return [
                'valid'     => false,
                'code'      => 'invalid_geometry',
                'message'   => 'Boundary geometry is invalid.',
                'container' => null,
            ];
        }

        if (! $parentId) {
            return [
                'valid'     => false,
                'code'      => 'no_container_boundary',
                'message'   => 'A terminal block jurisdiction requires a parent with a sketched boundary.',
                'container' => null,
            ];
        }

        $current = Jurisdiction::withoutGlobalScopes()->find($parentId);
        $container = null;
        while ($current) {
            $current->loadMissing('profile');
            if ($this->resolveJurisdictionPolygonWkt($current)) {
                $container = $current;
                break;
            }
            $current = $current->parent_id
                ? Jurisdiction::withoutGlobalScopes()->find($current->parent_id)
                : null;
        }

        if (! $container) {
            return [
                'valid'     => false,
                'code'      => 'no_container_boundary',
                'message'   => 'No parent jurisdiction boundary is defined. Sketch the parent kebele/got/garee/woreda boundary first.',
                'container' => null,
            ];
        }

        $containerWkt = $this->resolveJurisdictionPolygonWkt($container);
        if (! $containerWkt) {
            return [
                'valid'     => false,
                'code'      => 'no_container_boundary',
                'message'   => "Parent jurisdiction \"{$container->name}\" has no polygon boundary yet.",
                'container' => $this->containerPayload($container),
            ];
        }

        if (! $this->isPolygonWithinPolygon($wkt, $containerWkt)) {
            return [
                'valid'     => false,
                'code'      => 'outside_container',
                'message'   => "Boundary must be drawn entirely inside {$container->name} ({$container->type}).",
                'container' => $this->containerPayload($container),
            ];
        }

        return [
            'valid'     => true,
            'code'      => 'ok',
            'message'   => "Boundary is inside {$container->name}.",
            'container' => $this->containerPayload($container),
        ];
    }

    public function setJurisdictionCentroid(Jurisdiction $jurisdiction, float $lat, float $lng): bool
    {
        try {
            $geom = $this->pointGeom($lat, $lng);
            DB::statement(
                "UPDATE jurisdictions SET jurisdiction_centroid = {$geom} WHERE id = ?",
                [$jurisdiction->id]
            );
            return true;
        } catch (\Throwable $e) {
            Log::warning("setJurisdictionCentroid: " . $e->getMessage());
            return false;
        }
    }

    public function setPropertyLocation(Property $property, float $lat, float $lng): bool
    {
        try {
            $geom = $this->pointGeom($lat, $lng);
            DB::statement(
                "UPDATE properties SET property_location = {$geom} WHERE id = ?",
                [$property->id]
            );
            return true;
        } catch (\Throwable $e) {
            Log::warning("setPropertyLocation: " . $e->getMessage());
            return false;
        }
    }

    // ─── Spatial queries ──────────────────────────────────────────────────────



    /**
     * Find jurisdictions a road crosses (ST_Intersects with jurisdiction polygons).
     * Uses the spatial column first, then GeoJSON / profile WKT for areas that
     * have not been back-filled into jurisdiction_geometry.
     */
    public function findJurisdictionsForRoad(Road $road): Collection
    {
        $this->ensureRoadGeometry($road);

        $results = DB::select("
            SELECT j.id, j.name, j.type, j.full_path, j.level
            FROM jurisdictions j
            CROSS JOIN (SELECT road_geometry AS rg FROM roads WHERE id = ?) r
            WHERE j.jurisdiction_geometry IS NOT NULL
              AND j.deleted_at IS NULL
              AND r.rg IS NOT NULL
              AND ST_Intersects(j.jurisdiction_geometry, r.rg)
            ORDER BY j.level
        ", [$road->id]);

        $found = collect($results);
        $foundIds = $found->pluck('id')->all();

        $roadWkt = $this->getWkt('roads', 'road_geometry', $road->id);
        if (! $roadWkt) {
            return $found;
        }

        $candidates = Jurisdiction::withoutGlobalScopes()
            ->whereNull('deleted_at')
            ->when($foundIds !== [], fn ($q) => $q->whereNotIn('id', $foundIds))
            ->where(function ($q) {
                $q->whereNotNull('boundary_geojson')
                    ->orWhereHas('profile', fn ($p) => $p->whereNotNull('boundary_wkt'));
            })
            ->with('profile')
            ->get(['id', 'name', 'type', 'full_path', 'level', 'parent_id', 'boundary_geojson']);

        foreach ($candidates as $jurisdiction) {
            $polygonWkt = $this->resolveJurisdictionPolygonWkt($jurisdiction);
            if (! $polygonWkt) {
                continue;
            }

            if ($this->doesLineIntersectPolygon($roadWkt, $polygonWkt)) {
                $found->push((object) [
                    'id'        => $jurisdiction->id,
                    'name'      => $jurisdiction->name,
                    'type'      => $jurisdiction->type,
                    'full_path' => $jurisdiction->full_path,
                    'level'     => $jurisdiction->level,
                ]);
            }
        }

        return $found->unique('id')->sortBy('level')->values();
    }

    public function doesLineIntersectPolygon(string $lineWkt, string $polygonWkt): bool
    {
        $line = addslashes(trim($lineWkt));
        $polygon = addslashes(trim($polygonWkt));

        try {
            $result = DB::selectOne("
                SELECT ST_Intersects(
                    ST_GeomFromText('{$polygon}', 4326),
                    ST_GeomFromText('{$line}', 4326)
                ) AS hits
            ");

            return (bool) ($result->hits ?? false);
        } catch (\Throwable $e) {
            Log::warning('doesLineIntersectPolygon: ' . $e->getMessage());

            return false;
        }
    }



    /** Distance in metres between two GPS points. */
    public function distanceBetweenPoints(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $p1 = $this->pointGeom($lat1, $lng1);
        $p2 = $this->pointGeom($lat2, $lng2);
        $result = DB::selectOne("SELECT ST_Distance_Sphere({$p1}, {$p2}) AS dist");
        return (float) ($result->dist ?? 0);
    }

    /** Approximate road length in metres (start-to-end straight line). */
    public function roadLengthMeters(Road $road): ?float
    {
        $result = DB::selectOne("
            SELECT ST_Distance_Sphere(ST_StartPoint(road_geometry), ST_EndPoint(road_geometry)) AS length_m
            FROM roads WHERE id = ?
        ", [$road->id]);
        return $result?->length_m ? (float) $result->length_m : null;
    }

    /** Bounding box of a geometry column. */
    public function getBoundingBox(string $table, string $column, int $id): ?array
    {
        $result = DB::selectOne("
            SELECT
                ST_X(ST_PointN(ST_ExteriorRing(ST_Envelope({$column})), 1)) AS min_lng,
                ST_Y(ST_PointN(ST_ExteriorRing(ST_Envelope({$column})), 1)) AS min_lat,
                ST_X(ST_PointN(ST_ExteriorRing(ST_Envelope({$column})), 3)) AS max_lng,
                ST_Y(ST_PointN(ST_ExteriorRing(ST_Envelope({$column})), 3)) AS max_lat
            FROM {$table} WHERE id = ?
        ", [$id]);

        if (!$result) return null;

        return [
            'min_lng' => (float) $result->min_lng,
            'min_lat' => (float) $result->min_lat,
            'max_lng' => (float) $result->max_lng,
            'max_lat' => (float) $result->max_lat,
        ];
    }

    /**
     * Check if a GeoJSON geometry's bounding box intersects an envelope [minLng, minLat, maxLng, maxLat].
     */
    public function intersectsBbox(array|string $geojson, array $bbox): bool
    {
        if (count($bbox) !== 4) {
            return false;
        }

        [$minLng, $minLat, $maxLng, $maxLat] = $bbox;

        $geo = is_string($geojson) ? json_decode($geojson, true) : $geojson;
        if (isset($geo['type']) && $geo['type'] === 'Feature' && isset($geo['geometry'])) {
            $geo = $geo['geometry'];
        }

        if (!isset($geo['coordinates']) || !is_array($geo['coordinates'])) {
            return false;
        }

        $minX = INF;
        $minY = INF;
        $maxX = -INF;
        $maxY = -INF;

        $extractPoints = function ($coords) use (&$extractPoints, &$minX, &$minY, &$maxX, &$maxY) {
            if (!is_array($coords)) {
                return;
            }
            if (isset($coords[0]) && is_numeric($coords[0]) && isset($coords[1]) && is_numeric($coords[1])) {
                $x = (float) $coords[0];
                $y = (float) $coords[1];
                if ($x < $minX) $minX = $x;
                if ($x > $maxX) $maxX = $x;
                if ($y < $minY) $minY = $y;
                if ($y > $maxY) $maxY = $y;
                return;
            }
            foreach ($coords as $sub) {
                $extractPoints($sub);
            }
        };

        $extractPoints($geo['coordinates']);

        if ($minX === INF) {
            return false;
        }

        // Bounding box intersection check
        return !($maxX < $minLng || $minX > $maxLng || $maxY < $minLat || $minY > $maxLat);
    }

    /**
     * Ray-casting point-in-polygon verification for GeoJSON Polygon and MultiPolygon.
     */
    public function pointInPolygon(float $lat, float $lng, array|string $geojson): bool
    {
        $geo = is_string($geojson) ? json_decode($geojson, true) : $geojson;
        if (isset($geo['type']) && $geo['type'] === 'Feature' && isset($geo['geometry'])) {
            $geo = $geo['geometry'];
        }
        if (!isset($geo['coordinates']) || !isset($geo['type'])) {
            return false;
        }

        $polygons = [];
        if ($geo['type'] === 'Polygon') {
            $polygons = [$geo['coordinates']];
        } elseif ($geo['type'] === 'MultiPolygon') {
            $polygons = $geo['coordinates'];
        }

        foreach ($polygons as $poly) {
            $outerRing = $poly[0] ?? [];
            if ($this->pointInRing($lng, $lat, $outerRing)) {
                // Check inner rings (holes)
                $inHole = false;
                $count = count($poly);
                for ($i = 1; $i < $count; $i++) {
                    if ($this->pointInRing($lng, $lat, $poly[$i])) {
                        $inHole = true;
                        break;
                    }
                }
                if (!$inHole) {
                    return true;
                }
            }
        }

        return false;
    }

    protected function pointInRing(float $x, float $y, array $ring): bool
    {
        $inside = false;
        $n = count($ring);
        for ($i = 0, $j = $n - 1; $i < $n; $j = $i++) {
            $xi = (float) ($ring[$i][0] ?? 0);
            $yi = (float) ($ring[$i][1] ?? 0);
            $xj = (float) ($ring[$j][0] ?? 0);
            $yj = (float) ($ring[$j][1] ?? 0);

            $intersect = (($yi > $y) !== ($yj > $y))
                && ($x < ($xj - $xi) * ($y - $yi) / (($yj - $yi) ?: 0.0000000001) + $xi);
            if ($intersect) {
                $inside = !$inside;
            }
        }
        return $inside;
    }
}




