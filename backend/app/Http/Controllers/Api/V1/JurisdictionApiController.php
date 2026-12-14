<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\DTOs\Spatial\Point;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ResolveLineRequest;
use App\Http\Resources\Api\V1\PublishedBoundaryResource;
use App\Http\Resources\Api\V1\PublishedBoundaryVersionResource;
use App\Http\Resources\Api\V1\PublishedJurisdictionResource;
use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionType;
use App\Services\Jurisdiction\JurisdictionSpatialLineResolver;
use App\Services\SpatialService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class JurisdictionApiController extends Controller
{
    public function __construct(
        protected JurisdictionRegistryClient $registryClient,
        protected SpatialService $spatialService
    ) {}

    /**
     * List published jurisdictions with filtering, pagination, and ETag caching.
     *
     * GET /api/v1/jurisdictions
     */
    public function index(Request $request): JsonResponse|AnonymousResourceCollection
    {
        $query = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent', 'activeBoundaryVersion']);

        // Filter by dynamic type
        if ($request->filled('type')) {
            $typeInput = $request->query('type');
            $query->where(function ($q) use ($typeInput) {
                $q->where('type', $typeInput)
                  ->orWhereHas('typeModel', fn ($tm) => $tm->where('code', $typeInput)->orWhere('public_id', $typeInput));
            });
        }

        // Filter by parent public ID
        if ($request->filled('parent_public_id')) {
            $parent = Jurisdiction::withoutGlobalScopes()->where('public_id', $request->query('parent_public_id'))->first();
            if ($parent) {
                $query->where('parent_id', $parent->id);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        // Filter by terminal flag
        if ($request->has('is_terminal')) {
            $isTerminal = filter_var($request->query('is_terminal'), FILTER_VALIDATE_BOOLEAN);
            $query->whereHas('typeModel', fn ($tm) => $tm->where('is_terminal', $isTerminal));
        }

        // Filter by hierarchy level
        if ($request->filled('level')) {
            $query->where('level', (int) $request->query('level'));
        }

        $perPage = min(max((int) $request->query('limit', 50), 1), 200);
        $paginator = $query->orderBy('level')->orderBy('name')->paginate($perPage);

        // Generate ETag for conditional caching
        $maxRevision = $paginator->max('revision') ?? 1;
        $maxUpdated = $paginator->max('updated_at')?->timestamp ?? 0;
        $etag = '"' . md5("jurisdictions-page-{$paginator->currentPage()}-{$maxRevision}-{$maxUpdated}") . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response()->json(null, 304, ['ETag' => $etag]);
        }

        return PublishedJurisdictionResource::collection($paginator)
            ->additional([
                'meta' => [
                    'api_version' => '1.0',
                    'generated_at' => now()->toIso8601String(),
                ],
            ])
            ->response()
            ->header('ETag', $etag);
    }

    /**
     * Retrieve canonical snapshot of a single published jurisdiction.
     *
     * GET /api/v1/jurisdictions/{publicId}
     */
    public function show(Request $request, string $publicId): JsonResponse
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent.parent.parent.parent', 'activeBoundaryVersion'])
            ->where('public_id', $publicId)
            ->firstOrFail();

        $etag = '"' . md5("jurisdiction-{$jurisdiction->public_id}-{$jurisdiction->revision}-{$jurisdiction->updated_at?->timestamp}") . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response()->json(null, 304, ['ETag' => $etag]);
        }

        return (new PublishedJurisdictionResource($jurisdiction))
            ->response()
            ->header('ETag', $etag);
    }

    /**
     * Retrieve immediate published child jurisdictions.
     *
     * GET /api/v1/jurisdictions/{publicId}/children
     */
    public function children(string $publicId): AnonymousResourceCollection
    {
        $parent = Jurisdiction::withoutGlobalScopes()->published()->where('public_id', $publicId)->firstOrFail();

        $children = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent', 'activeBoundaryVersion'])
            ->where('parent_id', $parent->id)
            ->orderBy('name')
            ->get();

        return PublishedJurisdictionResource::collection($children);
    }

    /**
     * Retrieve complete ancestor chain from root down to node.
     *
     * GET /api/v1/jurisdictions/{publicId}/ancestors
     */
    public function ancestors(string $publicId): AnonymousResourceCollection
    {
        $target = Jurisdiction::withoutGlobalScopes()->published()->where('public_id', $publicId)->firstOrFail();

        $ancestors = collect();
        $current = $target;

        while ($current) {
            $ancestors->prepend($current);
            $current = $current->parent;
        }

        return PublishedJurisdictionResource::collection($ancestors);
    }

    /**
     * Retrieve published GeoJSON boundary geometry for current or specific version.
     *
     * GET /api/v1/jurisdictions/{publicId}/boundary
     */
    public function boundary(Request $request, string $publicId): JsonResponse
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'activeBoundaryVersion'])
            ->where('public_id', $publicId)
            ->firstOrFail();

        $versionId = $request->query('version_id');

        if ($versionId) {
            $boundaryVersion = JurisdictionBoundaryVersion::where('public_id', $versionId)
                ->where('jurisdiction_id', $jurisdiction->id)
                ->firstOrFail();
        } else {
            $boundaryVersion = $jurisdiction->activeBoundaryVersion;
        }

        if (!$boundaryVersion || !$boundaryVersion->boundary_geojson) {
            return response()->json([
                'error'   => 'BoundaryNotFound',
                'message' => 'No active published boundary exists for this jurisdiction.',
            ], 404);
        }

        $boundaryVersion->setRelation('jurisdiction', $jurisdiction);

        $etag = '"' . md5("boundary-{$boundaryVersion->public_id}-{$boundaryVersion->version_number}-{$boundaryVersion->updated_at?->timestamp}") . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response()->json(null, 304, ['ETag' => $etag]);
        }

        return (new PublishedBoundaryResource($boundaryVersion))
            ->response()
            ->header('ETag', $etag)
            ->header('Content-Type', 'application/geo+json');
    }

    /**
     * Retrieve immutable audit history of published boundary versions.
     *
     * GET /api/v1/jurisdictions/{publicId}/boundary-versions
     */
    public function boundaryVersions(string $publicId): AnonymousResourceCollection
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->where('public_id', $publicId)
            ->firstOrFail();

        $versions = JurisdictionBoundaryVersion::where('jurisdiction_id', $jurisdiction->id)
            ->with('jurisdiction')
            ->orderByDesc('version_number')
            ->get();

        return PublishedBoundaryVersionResource::collection($versions);
    }

    /**
     * Search published jurisdictions by query within an optional subtree.
     *
     * GET /api/v1/jurisdictions/search
     */
    public function search(Request $request): AnonymousResourceCollection
    {
        $query = $request->query('q', '');
        $parentId = $request->query('parent_public_id');

        $results = $this->registryClient->searchJurisdictions($query, $parentId);

        // Map DTOs to models for consistent resource formatting
        $publicIds = array_map(fn ($dto) => $dto->publicId, $results);
        $models = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent', 'activeBoundaryVersion'])
            ->whereIn('public_id', $publicIds)
            ->get();

        return PublishedJurisdictionResource::collection($models);
    }

    /**
     * List all dynamic jurisdiction types and rules.
     *
     * GET /api/v1/jurisdiction-types
     */
    public function types(): JsonResponse
    {
        $types = JurisdictionType::where('is_active', true)
            ->orderBy('level')
            ->get()
            ->map(function ($t) {
                return [
                    'public_id'    => $t->public_id,
                    'code'         => $t->code,
                    'name'         => $t->name,
                    'level'        => (int) $t->level,
                    'is_terminal'  => (bool) $t->is_terminal,
                    'description'  => $t->description,
                ];
            });

        return response()->json([
            'data' => $types,
        ]);
    }

    /**
     * Resolve historical snapshot as of a specified ISO 8601 timestamp.
     *
     * GET /api/v1/jurisdictions/{publicId}/resolve
     */
    public function resolve(Request $request, string $publicId): JsonResponse
    {
        $request->validate([
            'as_of' => 'nullable|date',
        ]);

        $asOf = $request->query('as_of') ? Carbon::parse($request->query('as_of')) : now();
        $historicalDto = $this->registryClient->hierarchyVersionAsOf($publicId, $asOf);

        if (!$historicalDto) {
            return response()->json([
                'error'   => 'JurisdictionNotFoundAsOf',
                'message' => "Jurisdiction was not active as of {$asOf->toIso8601String()}",
            ], 404);
        }

        $ancestors = $this->registryClient->ancestorsAsOf($publicId, $asOf);

        return response()->json([
            'data' => [
                'public_id'      => $historicalDto->publicId,
                'name'           => $historicalDto->name,
                'code'           => $historicalDto->code,
                'type_code'      => $historicalDto->type,
                'level'          => $historicalDto->level,
                'full_path'      => $historicalDto->fullPath,
                'full_path_code' => $historicalDto->fullPathCode,
                'as_of'          => $asOf->toIso8601String(),
                'ancestor_chain' => array_map(fn ($a) => [
                    'public_id' => $a->publicId,
                    'name'      => $a->name,
                    'code'      => $a->code,
                    'type_code' => $a->type,
                    'level'     => $a->level,
                ], $ancestors),
            ],
        ]);
    }

    /**
     * Resolve jurisdiction hierarchy via Point-In-Polygon GPS coordinates.
     *
     * POST /api/v1/jurisdictions/resolve-point
     */
    public function resolvePoint(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'longitude'      => 'required|numeric|between:-180,180',
            'latitude'       => 'required|numeric|between:-90,90',
            'as_of'          => 'nullable|date',
            'type_public_id' => 'nullable|string',
        ]);

        $point = new Point((float) $validated['longitude'], (float) $validated['latitude']);
        $asOf = !empty($validated['as_of']) ? Carbon::parse($validated['as_of']) : now();

        $matchedJurisdiction = null;
        $matchedBoundary = null;

        $query = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'parent', 'activeBoundaryVersion'])
            ->whereNotNull('boundary_geojson');

        if (!empty($validated['type_public_id'])) {
            $typePublicId = $validated['type_public_id'];
            $query->where(function ($q) use ($typePublicId) {
                $q->where('type', $typePublicId)
                  ->orWhereHas('jurisdictionType', fn ($tm) => $tm->where('public_id', $typePublicId)->orWhere('code', $typePublicId))
                  ->orWhereHas('typeModel', fn ($tm) => $tm->where('public_id', $typePublicId)->orWhere('code', $typePublicId));
            });
        }

        $activeJurisdictions = $query->orderByDesc('level')->get();

        foreach ($activeJurisdictions as $jur) {
            $rawGeo = $jur->activeBoundaryVersion?->boundary_geojson ?? $jur->boundary_geojson;
            if ($rawGeo && $this->spatialService->pointInPolygon(
                $point->lat,
                $point->lng,
                $rawGeo
            )) {
                $matchedJurisdiction = $jur;
                $matchedBoundary = $jur->activeBoundaryVersion;
                break;
            }
        }

        if (!$matchedJurisdiction) {
            return response()->json([
                'matched' => false,
                'message' => 'Coordinate does not fall within any registered published boundary.',
                'point'   => [
                    'longitude' => $point->lng,
                    'latitude'  => $point->lat,
                ],
            ], 404);
        }

        $ancestors = $this->registryClient->getAncestors($matchedJurisdiction->public_id);

        return response()->json([
            'matched'      => true,
            'point'        => [
                'longitude' => $point->lng,
                'latitude'  => $point->lat,
            ],
            'jurisdiction' => [
                'public_id'                  => $matchedJurisdiction->public_id,
                'name'                       => $matchedJurisdiction->name,
                'code'                       => $matchedJurisdiction->code,
                'type_code'                  => $matchedJurisdiction->typeModel?->code ?? $matchedJurisdiction->type,
                'level'                      => (int) $matchedJurisdiction->level,
                'full_path'                  => $matchedJurisdiction->full_path,
                'full_path_code'             => $matchedJurisdiction->full_path_code,
                'boundary_version_public_id' => $matchedBoundary?->public_id,
                'ancestor_chain'             => array_map(fn ($a) => [
                    'public_id' => $a->publicId,
                    'name'      => $a->name,
                    'code'      => $a->code,
                    'type_code' => $a->type,
                    'level'     => $a->level,
                ], $ancestors),
            ],
        ]);
    }

    /**
     * Resolve all published jurisdictions traversed by a GeoJSON LineString.
     *
     * POST /api/v1/jurisdictions/resolve-line
     *
     * Request body:
     *   geometry              (required) GeoJSON LineString object
     *   as_of                 (optional) ISO8601 timestamp for historical resolution
     *   minimum_traversal_meters (optional, default 5.0) minimum metres inside a
     *                         jurisdiction to qualify it as traversed
     *
     * Response 200:
     *   {
     *     "data": [
     *       {
     *         "jurisdiction_public_id": "...",
     *         "name": "...",
     *         "type_code": "...",
     *         "traversal_class": "interior|boundary_following|tangent_touch",
     *         "length_meters": 1234.56,
     *         "fraction_of_route": 0.42,
     *         "entry_point": [lng, lat] | null,
     *         "exit_point":  [lng, lat] | null
     *       }
     *     ],
     *     "meta": {
     *       "total_route_meters": 2940.12,
     *       "vertex_count": 18,
     *       "jurisdiction_count": 3,
     *       "as_of": null,
     *       "minimum_traversal_meters": 5.0,
     *       "warnings": []
     *     }
     *   }
     */
    public function resolveLine(ResolveLineRequest $request): JsonResponse
    {
        try {
            $result = $this->registryClient->resolveLine(
                geometry:               $request->geometry(),
                asOf:                   $request->asOf(),
                minimumTraversalMeters: $request->minimumTraversalMeters(),
            );
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            report($e);
            return response()->json([
                'message' => 'Spatial resolution failed. Please try again later.',
            ], 500);
        }

        return response()->json([
            'data' => $result['jurisdictions'] ?? [],
            'meta' => [
                'total_route_meters'  => $result['road_length_meters'] ?? 0.0,
                'vertex_count'        => count(($request->geometry()['coordinates'] ?? [])),
                'jurisdiction_count'  => count($result['jurisdictions'] ?? []),
                'as_of'               => $result['as_of'] ?? $request->asOf(),
                'warnings'            => $result['warnings'] ?? [],
            ],
        ]);
    }
}
