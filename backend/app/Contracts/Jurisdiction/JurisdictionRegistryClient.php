<?php

namespace App\Contracts\Jurisdiction;

use App\DTOs\Jurisdiction\JurisdictionDto;
use App\DTOs\Jurisdiction\BoundaryDto;
use App\DTOs\Jurisdiction\ResolutionResult;
use App\DTOs\Spatial\Point;

interface JurisdictionRegistryClient
{
    /**
     * Retrieve the current approved jurisdiction snapshot by public UUID.
     */
    public function getJurisdiction(string $publicId): ?JurisdictionDto;

    /**
     * Retrieve ordered ancestor path from root to current node.
     *
     * @return array<JurisdictionDto>
     */
    public function getAncestors(string $publicId): array;

    /**
     * Retrieve immediate published child jurisdictions.
     *
     * @return array<JurisdictionDto>
     */
    public function getChildren(string $publicId): array;

    /**
     * Retrieve approved boundary GeoJSON for a jurisdiction or a specific version.
     */
    public function getBoundary(string $publicId, ?string $versionId = null): ?BoundaryDto;

    /**
     * Search approved jurisdictions by text query within an optional subtree.
     *
     * @return array<JurisdictionDto>
     */
    public function searchJurisdictions(string $query, ?string $parentId = null): array;

    /**
     * Resolve jurisdiction as of a historical date or point-in-polygon geometry.
     */
    public function resolveJurisdiction(
        string $publicId,
        ?string $asOf = null,
        ?Point $point = null
    ): ResolutionResult;

    /**
     * Retrieve ordered ancestor path from root to current node as of a historical timestamp.
     *
     * @return array<JurisdictionDto>
     */
    public function ancestorsAsOf(string $publicId, \Carbon\Carbon|string $asOf): array;

    /**
     * Retrieve child jurisdictions active as of a historical timestamp.
     *
     * @return array<JurisdictionDto>
     */
    public function childrenAsOf(string $publicId, \Carbon\Carbon|string $asOf): array;

    /**
     * Retrieve a specific jurisdiction snapshot as of a historical timestamp.
     */
    public function hierarchyVersionAsOf(string $publicId, \Carbon\Carbon|string $asOf): ?JurisdictionDto;

    /**
     * Verify whether a GPS coordinate falls inside a jurisdiction perimeter.
     */
    public function pointInJurisdiction(Point $point, string $jurisdictionPublicId): bool;

    /**
     * Retrieve all descendant public UUIDs (including root node) for subtree scoping.
     *
     * @return array<string>
     */
    public function getDescendantPublicIds(string $rootPublicId): array;

    /**
     * Retrieve all ancestor public UUIDs from root down to the given node.
     *
     * @return array<string>
     */
    public function getAncestorPublicIds(string $publicId): array;

    /**
     * Resolve all published jurisdictions traversed by a LineString geometry.
     *
     * @param array $geometry GeoJSON LineString geometry
     * @param string|null $asOf ISO8601 timestamp string
     * @param float $minimumTraversalMeters Minimum length in meters to qualify as traversed
     * @return array
     */
    public function resolveLine(array $geometry, ?string $asOf = null, float $minimumTraversalMeters = 5.0): array;

    /**
     * Retrieve multiple published jurisdictions in a single round-trip by public UUIDs.
     *
     * @param array<string> $publicIds
     * @return array<string, JurisdictionDto> Keyed by public_id
     */
    public function getJurisdictionsBatch(array $publicIds): array;

    /**
     * Retrieve high-level terminal jurisdiction statistics and coverage for Property domain aggregation.
     *
     * @param string|null $scopePublicId Optional root subtree public ID
     * @return array{total: int, terminals: array<int, array{id: int, public_id: string, name: string, code: string, full_path_code: string|null, parent_name: string|null}>}
     */
    public function getTerminalSummary(?string $scopePublicId = null): array;

    /**
     * Retrieve aggregate counts of published jurisdictions by type and total count.
     *
     * @param string|null $scopePublicId
     * @return array{total: int, by_type: array<string, int>, root_id: int|null, spatial_list: array}
     */
    public function getJurisdictionHierarchyStats(?string $scopePublicId = null): array;
}
