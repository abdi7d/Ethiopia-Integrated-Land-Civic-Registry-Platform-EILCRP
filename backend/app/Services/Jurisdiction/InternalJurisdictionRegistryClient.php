<?php

namespace App\Services\Jurisdiction;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\DTOs\Jurisdiction\BoundaryDto;
use App\DTOs\Jurisdiction\JurisdictionDto;
use App\DTOs\Jurisdiction\ResolutionResult;
use App\DTOs\Spatial\Point;
use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Services\SpatialService;

class InternalJurisdictionRegistryClient implements JurisdictionRegistryClient
{
    public function __construct(
        protected SpatialService $spatial,
        protected JurisdictionSpatialLineResolver $lineResolver,
    ) {}

    /**
     * Retrieve the current approved jurisdiction snapshot by public UUID.
     */
    public function getJurisdiction(string $publicId): ?JurisdictionDto
    {
        $model = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent', 'activeBoundaryVersion'])
            ->where('public_id', $publicId)
            ->first();

        return $model ? JurisdictionDto::fromModel($model, true) : null;
    }

    /**
     * Retrieve ordered ancestor path from root to current node.
     *
     * @return array<JurisdictionDto>
     */
    public function getAncestors(string $publicId): array
    {
        $node = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['parent.parent.parent.parent'])
            ->where('public_id', $publicId)
            ->first();

        if (!$node) {
            return [];
        }

        $ancestors = [];
        $current = $node;
        while ($current) {
            array_unshift($ancestors, JurisdictionDto::fromModel($current));
            $current = $current->parent;
        }

        return $ancestors;
    }

    /**
     * Retrieve immediate published child jurisdictions.
     *
     * @return array<JurisdictionDto>
     */
    public function getChildren(string $publicId): array
    {
        $parent = Jurisdiction::withoutGlobalScopes()->published()->where('public_id', $publicId)->first();
        if (!$parent) {
            return [];
        }

        $children = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'activeBoundaryVersion'])
            ->where('parent_id', $parent->id)
            ->orderBy('name')
            ->get();

        return $children->map(fn (Jurisdiction $child) => JurisdictionDto::fromModel($child))->all();
    }

    /**
     * Retrieve approved boundary GeoJSON for a jurisdiction or a specific version.
     */
    public function getBoundary(string $publicId, ?string $versionId = null): ?BoundaryDto
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->published()->where('public_id', $publicId)->first();
        if (!$jurisdiction) {
            return null;
        }

        if ($versionId) {
            $version = JurisdictionBoundaryVersion::where('public_id', $versionId)
                ->where('jurisdiction_id', $jurisdiction->id)
                ->first();
        } else {
            $version = $jurisdiction->activeBoundaryVersion;
        }

        return $version ? BoundaryDto::fromModel($version) : null;
    }

    /**
     * Search approved jurisdictions by text query within an optional subtree.
     *
     * @return array<JurisdictionDto>
     */
    public function searchJurisdictions(string $query, ?string $parentId = null): array
    {
        $builder = Jurisdiction::withoutGlobalScopes()->published()->with(['typeModel', 'parent']);

        if ($parentId) {
            $parent = Jurisdiction::withoutGlobalScopes()->published()->where('public_id', $parentId)->first();
            if ($parent) {
                $builder->where(function ($q) use ($parent) {
                    $q->where('parent_id', $parent->id)
                      ->orWhere('full_path', 'LIKE', "{$parent->full_path}%");
                });
            }
        }

        $builder->where(function ($q) use ($query) {
            $q->where('name', 'LIKE', "%{$query}%")
              ->orWhere('code', 'LIKE', "%{$query}%")
              ->orWhere('full_path', 'LIKE', "%{$query}%");
        });

        return $builder->limit(50)->get()
            ->map(fn (Jurisdiction $item) => JurisdictionDto::fromModel($item))
            ->all();
    }

    /**
     * Resolve jurisdiction as of a historical date or point-in-polygon geometry.
     */
    public function resolveJurisdiction(
        string $publicId,
        ?string $asOf = null,
        ?Point $point = null
    ): ResolutionResult {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->where('public_id', $publicId)->first();
        if (!$jurisdiction) {
            return ResolutionResult::notFound();
        }

        // If temporal $asOf requested, look up historical hierarchy version
        if ($asOf !== null) {
            $version = $jurisdiction->hierarchyVersionAsOf($asOf);
            if ($version) {
                return new ResolutionResult(
                    status: 'active',
                    currentJurisdiction: JurisdictionDto::fromHierarchyVersion($version, true),
                    effectiveDate: $asOf
                );
            }
        }

        // If active and published, return directly
        if ($jurisdiction->lifecycle_status === 'published') {
            return ResolutionResult::active(JurisdictionDto::fromModel($jurisdiction, true));
        }

        // If retired/superseded, inspect lineage for direct successor
        $lineage = $jurisdiction->predecessorLineages()->with('successor')->latest()->first();
        if ($lineage && $lineage->successor && $lineage->successor->lifecycle_status === 'published') {
            return new ResolutionResult(
                status: 'superseded',
                currentJurisdiction: JurisdictionDto::fromModel($lineage->successor, true),
                reason: "Superseded by {$lineage->relation_type} into {$lineage->successor->name}.",
                effectiveDate: $lineage->effective_date?->toDateString(),
                lineage: [
                    'relation_type'  => $lineage->relation_type,
                    'successor_id'   => $lineage->successor->public_id,
                    'successor_name' => $lineage->successor->name,
                ]
            );
        }

        // If retired and point is provided, attempt geometry-based resolution
        if ($point) {
            $containing = Jurisdiction::withoutGlobalScopes()->published()
                ->whereNotNull('jurisdiction_geometry')
                ->whereRaw("ST_Contains(jurisdiction_geometry, ST_GeomFromText('POINT(? ?)', 4326))", [$point->lat, $point->lng])
                ->first();

            if ($containing) {
                return new ResolutionResult(
                    status: 'resolved_by_geometry',
                    currentJurisdiction: JurisdictionDto::fromModel($containing, true),
                    reason: 'Resolved through spatial point containment.'
                );
            }
        }

        return ResolutionResult::requiresReview(
            'Jurisdiction was superseded or retired without direct geometric resolution.',
            JurisdictionDto::fromModel($jurisdiction)
        );
    }

    /**
     * Retrieve ordered ancestor path from root to current node as of a historical timestamp.
     *
     * @return array<JurisdictionDto>
     */
    public function ancestorsAsOf(string $publicId, \Carbon\Carbon|string $asOf): array
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->where('public_id', $publicId)->first();
        if (!$jurisdiction) {
            return [];
        }

        $ancestorChain = $jurisdiction->ancestorsAsOf($asOf);

        return $ancestorChain->map(function ($item) {
            if ($item instanceof \App\Models\JurisdictionHierarchyVersion) {
                return JurisdictionDto::fromHierarchyVersion($item);
            }
            return JurisdictionDto::fromModel($item);
        })->all();
    }

    /**
     * Retrieve child jurisdictions active as of a historical timestamp.
     *
     * @return array<JurisdictionDto>
     */
    public function childrenAsOf(string $publicId, \Carbon\Carbon|string $asOf): array
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->where('public_id', $publicId)->first();
        if (!$jurisdiction) {
            return [];
        }

        $childrenVersions = $jurisdiction->childrenAsOf($asOf);

        return $childrenVersions->map(fn ($v) => JurisdictionDto::fromHierarchyVersion($v))->all();
    }

    /**
     * Retrieve a specific jurisdiction snapshot as of a historical timestamp.
     */
    public function hierarchyVersionAsOf(string $publicId, \Carbon\Carbon|string $asOf): ?JurisdictionDto
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->where('public_id', $publicId)->first();
        if (!$jurisdiction) {
            return null;
        }

        $version = $jurisdiction->hierarchyVersionAsOf($asOf);

        return $version ? JurisdictionDto::fromHierarchyVersion($version, true) : null;
    }

    /**
     * Verify whether a GPS coordinate falls inside a jurisdiction perimeter.
     */
    public function pointInJurisdiction(Point $point, string $jurisdictionPublicId): bool
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->published()->where('public_id', $jurisdictionPublicId)->first();
        if (!$jurisdiction) {
            return false;
        }

        $result = $this->spatial->isPointWithinJurisdictionPolygon($jurisdiction, $point->lat, $point->lng);
        return $result ?? false;
    }

    /**
     * Retrieve all descendant public UUIDs (including root node) for subtree scoping.
     *
     * @return array<string>
     */
    public function getDescendantPublicIds(string $rootPublicId): array
    {
        $root = Jurisdiction::withoutGlobalScopes()->where('public_id', $rootPublicId)->first();
        if (!$root) {
            return [$rootPublicId];
        }

        $descendantIds = $root->subtreeIds();

        return Jurisdiction::withoutGlobalScopes()
            ->whereIn('id', $descendantIds)
            ->pluck('public_id')
            ->filter()
            ->values()
            ->all();
    }

    /**
     * Retrieve all ancestor public UUIDs from root down to the given node.
     *
     * @return array<string>
     */
    public function getAncestorPublicIds(string $publicId): array
    {
        $ancestors = $this->getAncestors($publicId);

        return array_map(fn (JurisdictionDto $dto) => $dto->publicId, $ancestors);
    }

    /**
     * Resolve all published jurisdictions traversed by a LineString geometry.
     */
    public function resolveLine(array $geometry, ?string $asOf = null, float $minimumTraversalMeters = 5.0): array
    {
        return $this->lineResolver->resolve($geometry, $asOf, $minimumTraversalMeters);
    }

    /**
     * Retrieve multiple published jurisdictions in a single round-trip by public UUIDs.
     *
     * @param array<string> $publicIds
     * @return array<string, JurisdictionDto> Keyed by public_id
     */
    public function getJurisdictionsBatch(array $publicIds): array
    {
        $cleanIds = array_values(array_unique(array_filter($publicIds)));
        if (empty($cleanIds)) {
            return [];
        }

        $models = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent', 'activeBoundaryVersion'])
            ->whereIn('public_id', $cleanIds)
            ->get();

        $result = [];
        foreach ($models as $m) {
            $result[$m->public_id] = JurisdictionDto::fromModel($m, true);
        }

        return $result;
    }

    /**
     * Retrieve high-level terminal jurisdiction statistics and coverage for Property domain aggregation.
     */
    public function getTerminalSummary(?string $scopePublicId = null): array
    {
        $query = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->whereHas('typeModel', fn ($typeQuery) => $typeQuery->where('is_terminal', true))
            ->with('parent');

        if ($scopePublicId) {
            $descendantIds = $this->getDescendantPublicIds($scopePublicId);
            $query->whereIn('public_id', $descendantIds);
        }

        $terminals = $query->get();

        return [
            'total'     => $terminals->count(),
            'terminals' => $terminals->map(fn ($j) => [
                'id'             => $j->id,
                'public_id'      => $j->public_id,
                'name'           => $j->name,
                'code'           => $j->code,
                'full_path_code' => $j->full_path_code,
                'parent_name'    => $j->parent?->name,
            ])->values()->all(),
        ];
    }

    /**
     * Retrieve aggregate counts of published jurisdictions by type and total count.
     */
    public function getJurisdictionHierarchyStats(?string $scopePublicId = null): array
    {
        $baseQuery = Jurisdiction::withoutGlobalScopes()->published();

        if ($scopePublicId) {
            $descendantIds = $this->getDescendantPublicIds($scopePublicId);
            $baseQuery->whereIn('public_id', $descendantIds);
        }

        $total = (clone $baseQuery)->count();

        $byType = (clone $baseQuery)
            ->select('type', \Illuminate\Support\Facades\DB::raw('count(*) as total'))
            ->groupBy('type')
            ->pluck('total', 'type')
            ->toArray();

        $root = Jurisdiction::where('level', 0)->first();

        $spatialList = (clone $baseQuery)
            ->whereIn('type', ['woreda', 'kebele', 'sub_city'])
            ->orderBy('level')
            ->orderBy('name')
            ->get(['id', 'public_id', 'name', 'code', 'type'])
            ->map(fn ($j) => [
                'id'        => $j->id,
                'public_id' => $j->public_id,
                'name'      => $j->name,
                'code'      => $j->code,
                'type'      => $j->type,
            ])
            ->all();

        return [
            'total'        => $total,
            'by_type'      => $byType,
            'root_id'      => $root?->id,
            'spatial_list' => $spatialList,
        ];
    }
}
