<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\HouseRegistration\Road\StoreRoadRequest;
use App\Http\Requests\Admin\HouseRegistration\Road\UpdateRoadRequest;
use App\Http\Resources\RoadResource;
use App\Models\Road;
use App\Models\RoadAsset;
use App\Models\RoadTypeDefinition;
use App\Services\Road\RoadJurisdictionService;
use App\Services\Road\RoadRegistryContextService;
use App\Services\RoadNetworkGraphService;
use App\Services\SpatialService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoadController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly SpatialService $spatial,
        private readonly RoadNetworkGraphService $networkGraph,
        private readonly JurisdictionRegistryClient $registryClient,
        private readonly RoadJurisdictionService $roadJurisdictionService,
        private readonly RoadRegistryContextService $registryContext,
    ) {}

    /**
     * Preview traversed jurisdictions for a road centerline geometry.
     *
     * POST /admin/roads/preview-jurisdictions
     * Body: { geometry: GeoJSON | geometry_wkt: "LINESTRING(...)" }
     */
    public function previewJurisdictions(Request $request): JsonResponse
    {
        $geometry = $request->input('geometry')
            ?? $request->input('geometry_wkt')
            ?? $request->input('coordinates');

        if (empty($geometry)) {
            return $this->sendError('Geometry is required for previewing traversed jurisdictions.', [], 422);
        }

        $jurisdictions = $this->roadJurisdictionService->detectIntersectingJurisdictions($geometry);

        return $this->sendResponse(
            $jurisdictions,
            'Traversed jurisdictions detected successfully'
        );
    }

    /**
     * Expanded road graph for the network map (parents, children, batched geometry).
     *
     * Query params mirror index (search, jurisdiction_public_id, road_type, status).
     */
    public function networkMap(): JsonResponse
    {
        $query = $this->buildFilteredQuery();
        $roads = $this->networkGraph->buildGraph($query);

        $this->registryContext->hydrateRoads($roads);

        return $this->sendResponse(
            RoadResource::collection($roads),
            'Road network map retrieved successfully'
        );
    }

    /**
     * List roads with advanced search, filter, and pagination.
     */
    public function index(): JsonResponse
    {
        $query = $this->buildFilteredQuery();

        $sortField     = in_array(request('sort'), ['name', 'road_type', 'created_at'])
            ? request('sort') : 'created_at';
        $sortDirection = in_array(request('direction'), ['asc', 'desc'])
            ? request('direction') : 'desc';

        $perPage   = min((int) request('per_page', 15), 100);
        $paginator = $query->orderBy($sortField, $sortDirection)->paginate($perPage);

        $this->registryContext->hydrateRoads($paginator);

        return $this->sendPaginated(
            $paginator,
            RoadResource::collection($paginator->items()),
            'Roads retrieved successfully'
        );
    }

    /** Shared filters for index and network-map endpoints decoupled from direct jurisdiction queries. */
    private function buildFilteredQuery()
    {
        $query = Road::query()
            ->with(['parentRoad', 'roadTypeDefinition', 'roadJurisdictions']);

        if ($search = request('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('code', 'like', '%' . $search . '%')
                  ->orWhere('description', 'like', '%' . $search . '%');
            });
        }

        // Subtree filtering via JurisdictionRegistryClient (public_id)
        if ($publicId = request('jurisdiction_public_id')) {
            $descendantPublicIds = $this->registryClient->getDescendantPublicIds($publicId);
            $query->where(function ($q) use ($descendantPublicIds) {
                $q->whereIn('jurisdiction_public_id', $descendantPublicIds)
                  ->orWhereIn('id', function ($sub) use ($descendantPublicIds) {
                      $sub->from('road_jurisdiction')
                          ->whereIn('jurisdiction_public_id', $descendantPublicIds)
                          ->select('road_id');
                  });
            });
        }

        if ($roadType = request('road_type')) {
            $query->where('road_type', $roadType);
        }

        if (request()->has('parent_road_id')) {
            $query->where('parent_road_id', request('parent_road_id'));
        }

        if ($status = request('status')) {
            $query->where('is_active', $status === 'active');
        }

        $allowed = ['childRoads', 'roadJurisdictions'];
        if ($with = request('with')) {
            $extra = array_intersect(
                array_map('trim', explode(',', $with)),
                $allowed
            );
            if ($extra) {
                $query->with($extra);
            }
        }

        return $query;
    }

    public function store(StoreRoadRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // Resolve primary jurisdiction snapshot hierarchy_revision via Registry Client
        if (!empty($validated['jurisdiction_public_id'])) {
            $dto = $this->registryClient->getJurisdiction($validated['jurisdiction_public_id']);
            if ($dto) {
                $validated['hierarchy_revision'] = $dto->revision ?? 1;
            }
            if (empty($validated['hierarchy_revision'])) {
                $validated['hierarchy_revision'] = 1;
            }
        }

        // ── Cycle prevention: parent_road_id must not already be in this road's subtree ──
        if (!empty($validated['parent_road_id']) && !empty($validated['road_type'])) {
            $parentRoad = Road::withoutGlobalScopes()->find($validated['parent_road_id']);
            if ($parentRoad) {
                $validParentTypes = RoadTypeDefinition::allowedParentsFor($validated['road_type']);
                if (!empty($validParentTypes) && !in_array($parentRoad->road_type, $validParentTypes, true)) {
                    return $this->sendError(
                        "Invalid parent road: a '{$validated['road_type']}' road can only branch from: " . implode(', ', $validParentTypes) . '.',
                        [],
                        422
                    );
                }
            }
        }

        $road = Road::create($validated);

        $this->syncRoadGeometryAndJurisdictions($road, $validated);

        $road->load(['parentRoad', 'roadJurisdictions']);
        $this->registryContext->hydrateRoad($road);

        return $this->sendResponse(
            new RoadResource($road),
            'Road created successfully',
            201
        );
    }

    /**
     * Return all roads eligible to be a parent for a road in the given jurisdiction,
     * resolved via Registry ancestors and filtered by the PARENT_TYPE_MATRIX.
     *
     * GET /admin/roads/parent-candidates
     *   ?jurisdiction_public_id=UUID
     *   ?road_type=district
     *   ?exclude_road_id=12
     */
    public function parentCandidates(): JsonResponse
    {
        $publicId = request('jurisdiction_public_id');
        $roadType = request('road_type');

        if (! $publicId) {
            return $this->sendResponse([], 'No jurisdiction provided');
        }

        // Retrieve ancestor chain via JurisdictionRegistryClient
        $ancestorPublicIds = $this->registryClient->getAncestorPublicIds($publicId);
        if (empty($ancestorPublicIds)) {
            $ancestorPublicIds = [$publicId];
        }

        $query = Road::where(function ($q) use ($ancestorPublicIds) {
                $q->whereIn('jurisdiction_public_id', $ancestorPublicIds)
                  ->orWhereIn('id', function ($sub) use ($ancestorPublicIds) {
                      $sub->from('road_jurisdiction')
                          ->whereIn('jurisdiction_public_id', $ancestorPublicIds)
                          ->select('road_id');
                  });
            })
            ->where('is_active', true)
            ->orderBy('road_type')
            ->orderBy('name');

        // Filter by valid parent types from RoadTypeDefinition
        if ($roadType) {
            $validParentTypes = RoadTypeDefinition::allowedParentsFor($roadType);
            if (!empty($validParentTypes)) {
                $query->whereIn('road_type', $validParentTypes);
            } elseif (RoadTypeDefinition::where('code', $roadType)->exists()) {
                return $this->sendResponse([], 'This road type has no valid parent types');
            }
        }

        // Exclude current road AND all its descendants (prevents cycles)
        if ($excludeId = (int) request('exclude_road_id')) {
            $excludedRoad = Road::withoutGlobalScopes()->find($excludeId);
            $excludeIds   = [$excludeId];
            if ($excludedRoad) {
                $excludeIds = array_merge($excludeIds, $excludedRoad->descendantRoadIds());
            }
            $query->whereNotIn('id', $excludeIds);
        }

        $roads = $query->get();
        $this->registryContext->hydrateRoads($roads);

        return $this->sendResponse(
            RoadResource::collection($roads),
            'Parent road candidates retrieved successfully'
        );
    }

    public function show(Road $road): JsonResponse
    {
        $road->load(['parentRoad', 'childRoads', 'roadJurisdictions', 'roadTypeDefinition']);
        $road->loadCount([
            'assets as traffic_lights_count' => fn ($q) => $q->where('type', RoadAsset::TYPE_TRAFFIC_LIGHT),
            'assets as street_cameras_count' => fn ($q) => $q->where('type', RoadAsset::TYPE_STREET_CAMERA),
            'assets as speed_radars_count'   => fn ($q) => $q->where('type', RoadAsset::TYPE_SPEED_RADAR),
            'assets as street_lights_count'  => fn ($q) => $q->where('type', RoadAsset::TYPE_STREET_LIGHT),
            'assets as signage_boards_count' => fn ($q) => $q->where('type', RoadAsset::TYPE_SIGNAGE_BOARD),
            'assets as assets_count',
        ]);

        $this->registryContext->hydrateRoad($road);

        return $this->sendResponse(
            new RoadResource($road),
            'Road retrieved successfully'
        );
    }

    public function update(UpdateRoadRequest $request, Road $road): JsonResponse
    {
        $validated = $request->validated();

        // Resolve primary jurisdiction snapshot hierarchy_revision via Registry Client
        if (!empty($validated['jurisdiction_public_id'])) {
            $dto = $this->registryClient->getJurisdiction($validated['jurisdiction_public_id']);
            if ($dto) {
                $validated['hierarchy_revision'] = $dto->revision ?? 1;
            }
        }

        // ── Cycle prevention: new parent must not be a descendant of this road ──
        if (!empty($validated['parent_road_id'])) {
            $newParentId = (int) $validated['parent_road_id'];
            $descendants = $road->descendantRoadIds();
            if (in_array($newParentId, $descendants, true) || $newParentId === $road->id) {
                return $this->sendError(
                    'Cannot set a descendant or self as the parent road — this would create a circular hierarchy.',
                    [],
                    422
                );
            }

            // Validate parent type matrix
            $targetType = $validated['road_type'] ?? $road->road_type;
            $parentRoad = Road::withoutGlobalScopes()->find($newParentId);
            if ($parentRoad) {
                $validParentTypes = RoadTypeDefinition::allowedParentsFor($targetType);
                if (!empty($validParentTypes) && !in_array($parentRoad->road_type, $validParentTypes, true)) {
                    return $this->sendError(
                        "Invalid parent road: a '{$targetType}' road can only branch from: " . implode(', ', $validParentTypes) . '.',
                        [],
                        422
                    );
                }
            }
        }

        $road->update($validated);

        $this->syncRoadGeometryAndJurisdictions($road, $validated);

        $road->load(['parentRoad', 'roadJurisdictions']);
        $this->registryContext->hydrateRoad($road);

        return $this->sendResponse(
            new RoadResource($road),
            'Road updated successfully'
        );
    }

    /**
     * Attach / sync the list of served jurisdictions for a road.
     *
     * POST /admin/roads/{road}/jurisdictions
     */
    public function attachJurisdictions(Request $request, Road $road): JsonResponse
    {
        $data = $request->validate([
            'jurisdiction_public_ids'              => 'nullable|array',
            'jurisdiction_public_ids.*'            => 'string|size:36',
            'primary_public_id'                    => 'nullable|string|size:36',
        ]);

        $publicIds = $data['jurisdiction_public_ids'] ?? [];
        $primaryPublicId = $data['primary_public_id'] ?? $road->jurisdiction_public_id;

        $this->registryContext->syncTraversedJurisdictions($road, $publicIds, $primaryPublicId);

        if ($primaryPublicId && $primaryPublicId !== $road->jurisdiction_public_id) {
            $road->update(['jurisdiction_public_id' => $primaryPublicId]);
        }

        $road->load(['parentRoad', 'roadJurisdictions']);
        $this->registryContext->hydrateRoad($road);

        return $this->sendResponse(
            new RoadResource($road),
            'Road jurisdictions updated successfully'
        );
    }

    public function destroy(Road $road): JsonResponse
    {
        $road->delete();

        return $this->sendResponse(null, 'Road deleted successfully');
    }

    /**
     * Persist road_geometry from WKT and auto-link all jurisdictions the road crosses spatially.
     */
    private function syncRoadGeometryAndJurisdictions(Road $road, array $validated): void
    {
        $wkt = isset($validated['geometry_wkt']) ? trim((string) $validated['geometry_wkt']) : '';

        // Fallback: build a 2-point line from start/end coordinates in the request
        if ($wkt === '' && $this->hasCoordinatePair($validated)) {
            $wkt = sprintf(
                'LINESTRING(%s %s, %s %s)',
                $validated['start_longitude'],
                $validated['start_latitude'],
                $validated['end_longitude'],
                $validated['end_latitude']
            );
            $road->update(['geometry_wkt' => $wkt]);
        }

        if ($wkt !== '') {
            $this->spatial->setRoadGeometry($road, $wkt);
            $length = $this->spatial->roadLengthMeters($road);
            if ($length && empty($validated['distance_meters'])) {
                $road->update(['distance_meters' => (int) $length]);
            }
        } else {
            $this->spatial->ensureRoadGeometry($road);
        }

        $road->refresh();

        // 1. If explicit intersecting_jurisdiction_public_ids provided by frontend, sync those
        if (!empty($validated['intersecting_jurisdiction_public_ids'])) {
            $publicIds = $validated['intersecting_jurisdiction_public_ids'];
            $primaryPublicId = $road->jurisdiction_public_id ?? ($publicIds[0] ?? null);
            $this->registryContext->syncTraversedJurisdictions($road, $publicIds, $primaryPublicId);
            return;
        }

        // 2. Spatial auto-detection via RoadRegistryContextService
        if (!empty($wkt)) {
            $detected = $this->registryContext->resolveCenterlineJurisdictions($wkt);
            if (!empty($detected)) {
                $primaryPublicId = $road->jurisdiction_public_id ?? ($detected[0]['public_id'] ?? null);
                $this->registryContext->syncTraversedJurisdictions($road, $detected, $primaryPublicId);
            }
        }
    }

    private function hasCoordinatePair(array $data): bool
    {
        return !empty($data['start_latitude'])
            && !empty($data['start_longitude'])
            && !empty($data['end_latitude'])
            && !empty($data['end_longitude']);
    }
}
