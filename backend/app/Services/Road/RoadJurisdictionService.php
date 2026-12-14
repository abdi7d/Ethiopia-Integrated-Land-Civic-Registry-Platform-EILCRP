<?php

namespace App\Services\Road;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;

/**
 * Service for detecting jurisdictions traversed by a road centerline geometry.
 *
 * Exclusively consumes the Jurisdiction Registry Line-Resolution Engine
 * (POST /api/v1/jurisdictions/resolve-line contract) via RoadRegistryContextService.
 */
class RoadJurisdictionService
{
    public function __construct(
        protected JurisdictionRegistryClient $registry,
        protected RoadRegistryContextService $contextService,
    ) {}

    /**
     * Spatially detect all jurisdictions traversed by a road centerline geometry.
     *
     * @param string|array $geometry WKT LineString string or GeoJSON geometry array
     * @return array<array{
     *     public_id: string,
     *     name: string,
     *     code: string|null,
     *     type: string|null,
     *     level: int,
     *     full_path: string|null,
     *     sequence: int,
     *     is_primary: bool,
     *     intersect_length_meters: float
     * }>
     */
    public function detectIntersectingJurisdictions(string|array $geometry): array
    {
        $detected = $this->contextService->resolveCenterlineJurisdictions($geometry);

        return array_map(function ($item) {
            return [
                'public_id'               => $item['public_id'],
                'name'                    => $item['name'],
                'code'                    => $item['code'],
                'type'                    => $item['type'],
                'level'                   => (int) $item['level'],
                'full_path'               => $item['full_path'],
                'sequence'                => (int) $item['sequence'],
                'is_primary'              => (bool) $item['is_primary'],
                'intersect_length_meters' => round((float) ($item['traversed_length_meters'] ?? 0), 2),
            ];
        }, $detected);
    }
}
