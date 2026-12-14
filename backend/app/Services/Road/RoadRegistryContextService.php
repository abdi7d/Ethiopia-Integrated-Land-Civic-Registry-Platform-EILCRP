<?php

namespace App\Services\Road;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\DTOs\Jurisdiction\JurisdictionDto;
use App\Models\Road;
use App\Models\RoadJurisdiction;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Assembler service for the Road bounded context.
 *
 * Provides explicit batched resolution and hydration of Jurisdiction Registry
 * data for Road entities without direct foreign keys or Eloquent relationships
 * to the Jurisdiction Registry module tables.
 */
class RoadRegistryContextService
{
    public function __construct(
        protected JurisdictionRegistryClient $registryClient
    ) {}

    /**
     * Hydrate a single Road with its primary jurisdiction and served jurisdictions context.
     */
    public function hydrateRoad(Road $road): Road
    {
        $this->hydrateRoads(collect([$road]));
        return $road;
    }

    /**
     * Batched hydration of jurisdiction context onto a collection or paginator of Roads.
     *
     * @param iterable<Road>|LengthAwarePaginator $roads
     * @return iterable<Road>
     */
    public function hydrateRoads(iterable $roads): iterable
    {
        $roadItems = $roads instanceof LengthAwarePaginator ? $roads->items() : $roads;
        $roadCollection = $roadItems instanceof Collection ? $roadItems : collect($roadItems);

        if ($roadCollection->isEmpty()) {
            return $roads;
        }

        // 1. Ensure roadJurisdictions relation is loaded
        $unloaded = $roadCollection->filter(fn (Road $r) => !$r->relationLoaded('roadJurisdictions'));
        if ($unloaded->isNotEmpty()) {
            $unloadedRoadIds = $unloaded->pluck('id')->filter()->all();
            if (!empty($unloadedRoadIds)) {
                $allPivots = RoadJurisdiction::whereIn('road_id', $unloadedRoadIds)
                    ->orderBy('sequence')
                    ->get()
                    ->groupBy('road_id');

                foreach ($unloaded as $r) {
                    $r->setRelation('roadJurisdictions', $allPivots->get($r->id, new EloquentCollection()));
                }
            }
        }

        // 2. Collect all unique jurisdiction_public_ids
        $publicIds = [];
        foreach ($roadCollection as $road) {
            if (!empty($road->jurisdiction_public_id)) {
                $publicIds[] = $road->jurisdiction_public_id;
            }
            if ($road->relationLoaded('roadJurisdictions')) {
                foreach ($road->roadJurisdictions as $rj) {
                    if (!empty($rj->jurisdiction_public_id)) {
                        $publicIds[] = $rj->jurisdiction_public_id;
                    }
                }
            }
        }
        $publicIds = array_values(array_unique(array_filter($publicIds)));

        // 3. Resolve all DTOs in a single batch
        $dtoMap = [];
        foreach ($publicIds as $publicId) {
            $dto = $this->registryClient->getJurisdiction($publicId);
            if ($dto) {
                $dtoMap[$publicId] = $dto;
            }
        }

        // 4. Attach formatted jurisdiction context to each road
        foreach ($roadCollection as $road) {
            // Primary jurisdiction context
            $primaryDto = !empty($road->jurisdiction_public_id) ? ($dtoMap[$road->jurisdiction_public_id] ?? null) : null;
            $road->setAttribute('jurisdiction_context', $primaryDto ? $this->formatJurisdictionDto($primaryDto) : null);

            // Served jurisdictions context
            $served = [];
            if ($road->relationLoaded('roadJurisdictions')) {
                foreach ($road->roadJurisdictions as $rj) {
                    $dto = $dtoMap[$rj->jurisdiction_public_id] ?? null;
                    $served[] = [
                        'public_id'               => $rj->jurisdiction_public_id,
                        'name'                    => $dto ? $dto->name : null,
                        'type'                    => $dto ? $dto->type : null,
                        'full_path'               => $dto ? $dto->fullPath : null,
                        'code'                    => $dto ? $dto->code : null,
                        'level'                   => $dto ? $dto->level : null,
                        'sequence'                => $rj->sequence,
                        'is_primary'              => (bool) $rj->is_primary,
                        'spatial_classification'  => $rj->spatial_classification,
                        'traversed_length_meters' => $rj->traversed_length_meters ? (float) $rj->traversed_length_meters : null,
                    ];
                }
            }
            $road->setAttribute('served_jurisdictions_context', $served);
        }

        return $roads;
    }

    /**
     * Resolve centerline geometry against the Jurisdiction Registry spatial engine.
     *
     * Consumes POST /api/v1/jurisdictions/resolve-line contract via JurisdictionRegistryClient.
     *
     * @param string|array $geometry GeoJSON LineString array or WKT string
     * @return array
     */
    public function resolveCenterlineJurisdictions(string|array $geometry): array
    {
        $geoJson = $this->normalizeToGeoJsonLineString($geometry);
        if (!$geoJson) {
            return [];
        }

        $resolution = $this->registryClient->resolveLine($geoJson);
        $items = $resolution['jurisdictions'] ?? [];

        return array_map(function ($item) {
            return [
                'public_id'               => $item['jurisdiction_public_id'],
                'name'                    => $item['name'] ?? null,
                'code'                    => $item['type_code'] ?? null,
                'type'                    => $item['type_code'] ?? null,
                'level'                   => $item['level'] ?? 0,
                'full_path'               => $item['full_path'] ?? null,
                'sequence'                => $item['sequence'] ?? 1,
                'is_primary'              => ($item['sequence'] ?? 1) === 1,
                'spatial_classification'  => $item['spatial_classification'] ?? 'traverses_interior',
                'traversed_length_meters' => (float) ($item['traversed_length_meters'] ?? 0),
                'registry_revision'       => $item['registry_revision'] ?? 1,
            ];
        }, $items);
    }

    /**
     * Synchronize traversed jurisdictions onto a Road's road_jurisdiction table.
     *
     * Operates purely on the Road-owned persistence layer with zero FKs to Registry tables.
     *
     * @param Road $road
     * @param array $traversedItems Array of items returned from resolveCenterlineJurisdictions or public IDs
     * @param string|null $primaryPublicId Authoritative primary jurisdiction UUID
     */
    public function syncRoadJurisdictions(Road $road, array $traversedItems, ?string $primaryPublicId = null): Road
    {
        $this->syncTraversedJurisdictions($road, $traversedItems, $primaryPublicId);
        return $road;
    }

    public function syncTraversedJurisdictions(Road $road, array $traversedItems, ?string $primaryPublicId = null): void
    {
        $primaryPublicId = $primaryPublicId ?? $road->jurisdiction_public_id;

        DB::transaction(function () use ($road, $traversedItems, $primaryPublicId) {
            // Delete existing active records for this road
            RoadJurisdiction::where('road_id', $road->id)->delete();

            $sequence = 1;
            $rows = [];
            $seen = [];

            $hasExtendedCols = \Illuminate\Support\Facades\Schema::hasColumn('road_jurisdiction', 'assignment_source');

            // If primary is specified and not in traversedItems, ensure it's first
            if ($primaryPublicId) {
                $seen[$primaryPublicId] = true;
                $row = [
                    'road_id'                 => $road->id,
                    'jurisdiction_public_id'  => $primaryPublicId,
                    'sequence'                => $sequence++,
                    'is_primary'              => true,
                    'created_at'              => now(),
                    'updated_at'              => now(),
                ];
                if ($hasExtendedCols) {
                    $row['assignment_source'] = 'admin_confirmed';
                    $row['spatial_classification'] = 'traverses_interior';
                    $row['traversed_length_meters'] = 0.00;
                    $row['detected_at'] = now();
                }
                $rows[] = $row;
            }

            foreach ($traversedItems as $item) {
                $pubId = is_array($item) ? ($item['public_id'] ?? $item['jurisdiction_public_id'] ?? null) : $item;
                if (!$pubId || isset($seen[$pubId])) {
                    continue;
                }
                $seen[$pubId] = true;

                $row = [
                    'road_id'                 => $road->id,
                    'jurisdiction_public_id'  => $pubId,
                    'sequence'                => $sequence++,
                    'is_primary'              => ($pubId === $primaryPublicId),
                    'created_at'              => now(),
                    'updated_at'              => now(),
                ];
                if ($hasExtendedCols) {
                    $row['assignment_source'] = is_array($item) ? ($item['assignment_source'] ?? 'auto_detected') : 'admin_confirmed';
                    $row['spatial_classification'] = is_array($item) ? ($item['spatial_classification'] ?? 'traverses_interior') : 'traverses_interior';
                    $row['traversed_length_meters'] = is_array($item) ? (float) ($item['traversed_length_meters'] ?? 0) : 0.00;
                    $row['detected_at'] = now();
                    $row['registry_revision'] = is_array($item) ? ($item['registry_revision'] ?? null) : null;
                }
                $rows[] = $row;
            }

            if (!empty($rows)) {
                RoadJurisdiction::insert($rows);
            }
        });
    }

    /**
     * Normalize WKT or GeoJSON into a GeoJSON LineString array.
     */
    protected function normalizeToGeoJsonLineString(string|array $geometry): ?array
    {
        if (is_array($geometry)) {
            // Already GeoJSON
            if (isset($geometry['type']) && $geometry['type'] === 'LineString' && isset($geometry['coordinates'])) {
                return $geometry;
            }
            if (isset($geometry['geometry']['type']) && $geometry['geometry']['type'] === 'LineString') {
                return $geometry['geometry'];
            }
            // Array of [lng, lat] coordinate pairs
            if (isset($geometry[0]) && is_array($geometry[0]) && count($geometry[0]) >= 2) {
                return [
                    'type'        => 'LineString',
                    'coordinates' => $geometry,
                ];
            }
        }

        if (is_string($geometry)) {
            $trimmed = trim($geometry);
            if (str_starts_with($trimmed, '{')) {
                $decoded = json_decode($trimmed, true);
                if (is_array($decoded)) {
                    return $this->normalizeToGeoJsonLineString($decoded);
                }
            }

            // Parse WKT LINESTRING(...)
            if (preg_match('/LINESTRING\s*\(\s*(.+?)\s*\)/i', $trimmed, $matches)) {
                $parts = explode(',', $matches[1]);
                $coords = [];
                foreach ($parts as $p) {
                    $nums = preg_split('/\s+/', trim($p));
                    if (count($nums) >= 2 && is_numeric($nums[0]) && is_numeric($nums[1])) {
                        $coords[] = [(float) $nums[0], (float) $nums[1]];
                    }
                }
                if (count($coords) >= 2) {
                    return [
                        'type'        => 'LineString',
                        'coordinates' => $coords,
                    ];
                }
            }
        }

        return null;
    }

    /**
     * Format a JurisdictionDto for JSON resources.
     */
    protected function formatJurisdictionDto(JurisdictionDto $dto): array
    {
        return [
            'public_id'  => $dto->publicId,
            'name'       => $dto->name,
            'code'       => $dto->code,
            'type'       => $dto->type,
            'level'      => $dto->level,
            'full_path'  => $dto->fullPath,
            'revision'   => $dto->revision,
        ];
    }
}
