<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\HouseRegistration\Jurisdiction\StoreJurisdictionRequest;
use App\Http\Requests\Admin\HouseRegistration\Jurisdiction\UpdateJurisdictionRequest;
use App\Http\Resources\JurisdictionResource;
use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\Road;
use App\Services\SpatialService;
use App\Support\GeoJsonWktConverter;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class JurisdictionController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly SpatialService $spatial) {}

    /**
     * List jurisdictions with search, filter, and pagination.
     *
     * Query params:
     *   ?search=Gelan          — filter by name (LIKE)
     *   ?type=woreda           — filter by type
     *   ?parent_id=5           — filter by parent (direct children only)
     *   ?level=3               — filter by depth level
     *   ?status=active         — filter by is_active (active | inactive)
     *   ?with=children,profile,boundaryVersions — eager load relations (comma-separated)
     *   ?sort=name|level|created_at
     *   ?direction=asc|desc
     *   ?per_page=15
     */
    public function index(): JsonResponse
    {
        $query = Jurisdiction::query()
            ->select([
                'id', 'public_id', 'name', 'type', 'code', 'level', 'parent_id', 'road_id',
                'full_path', 'full_path_code', 'latitude', 'longitude',
                'boundary_geojson', 'is_active', 'created_at', 'updated_at',
            ])
            ->withCount(['roads', 'children', 'properties']);

        if ($search = request('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('code', 'like', '%' . $search . '%')
                  ->orWhere('full_path', 'like', '%' . $search . '%')
                  ->orWhere('full_path_code', 'like', '%' . $search . '%');
            });
        }

        if ($type = request('type')) {
            $query->where('type', $type);
        }

        if (request()->has('is_terminal')) {
            $isTerminal = request()->boolean('is_terminal');
            $query->where(function ($sub) use ($isTerminal) {
                $sub->whereHas('typeModel', fn ($q) => $q->where('is_terminal', $isTerminal))
                    ->orWhereHas('jurisdictionType', fn ($q) => $q->where('is_terminal', $isTerminal));
            });
        }

        $isFlat = request()->boolean('all')
            || request()->boolean('flat')
            || request()->boolean('unscoped')
            || request()->has('is_terminal')
            || request('parent_id') === 'all'
            || request('parent_id') === '-1';

        if (!$isFlat) {
            if (request()->has('parent_id')) {
                $parentId = request('parent_id');
                if ($parentId !== null && $parentId !== '' && $parentId !== 'all' && $parentId !== '-1') {
                    if ($parentId === 'root') {
                        $rootId = \App\Models\SystemSetting::get('system_root_jurisdiction_id', false);
                        if ($rootId) {
                            $query->where('parent_id', $rootId);
                        } else {
                            $query->whereNull('parent_id');
                        }
                    } elseif ($parentId === 'null' || $parentId === 'none') {
                        $query->whereNull('parent_id');
                    } else {
                        $query->where('parent_id', $parentId);
                    }
                }
            } elseif (!request()->has('search') && !request()->has('type') && !request()->has('level') && !request()->has('is_terminal')) {
                $rootId = \App\Models\SystemSetting::get('system_root_jurisdiction_id', false);
                if ($rootId) {
                    $query->where('parent_id', $rootId);
                } else {
                    $query->whereNull('parent_id');
                }
            }
        }

        if ($level = request('level')) {
            $query->where('level', (int) $level);
        }

        if ($status = request('status')) {
            $query->where('is_active', $status === 'active');
        }

        $allowed = ['parent', 'road', 'children', 'profile', 'boundaryVersions', 'activeBoundaryVersion'];
        if ($with = request('with')) {
            $relations = array_intersect(
                array_map('trim', explode(',', $with)),
                $allowed
            );
            $query->with($relations);
        } else {
            $query->with(['parent', 'road']);
        }

        $sortField     = in_array(request('sort'), ['name', 'level', 'created_at', 'code'])
            ? request('sort') : 'level';
        $sortDirection = request('direction') === 'desc' ? 'desc' : 'asc';

        $perPage   = min((int) request('per_page', 15), 200);
        $paginator = $query->orderBy($sortField, $sortDirection)->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            JurisdictionResource::collection($paginator->items()),
            'Jurisdictions retrieved successfully'
        );
    }

    /**
     * Create a new jurisdiction.
     * Observer automatically computes full_path and full_path_code.
     */
    public function store(StoreJurisdictionRequest $request): JsonResponse
    {
        return DB::transaction(function () use ($request) {
            $data = $request->validated();
            $profileData = $data['profile'] ?? null;
            unset($data['profile']);

            // Use raw input for boundary_geojson to preserve full GeoJSON structure (unwrapping any string encoding)
            $normalizedGeoJson = $this->normalizeBoundaryGeoJsonInput($request->input('boundary_geojson'));
            if ($normalizedGeoJson !== null) {
                $data['boundary_geojson'] = $normalizedGeoJson;
            }

            $containment = $this->assertTerminalBoundaryInsideParent(
                $data['type'] ?? null,
                $data['parent_id'] ?? null,
                $data['boundary_geojson'] ?? null
            );
            if ($containment !== null) {
                return $containment;
            }

            // Default parent_id to system root if not provided to prevent orphaned root nodes
            if (empty($data['parent_id'])) {
                $rootId = \App\Models\SystemSetting::get('system_root_jurisdiction_id', false);
                if ($rootId) {
                    $data['parent_id'] = (int) $rootId;
                }
            }

            $jurisdiction = Jurisdiction::create($data);

            if ($profileData) {
                $jurisdiction->profile()->create($profileData);
            }

            // Persist boundary & record version in history if boundary was provided
            if (!empty($data['boundary_geojson'])) {
                $this->persistJurisdictionBoundary($jurisdiction);
                $this->recordBoundaryVersion(
                    $jurisdiction,
                    $data['boundary_geojson'],
                    provenance: $request->input('boundary_provenance') ?? []
                );
            }

            if ($jurisdiction->latitude && $jurisdiction->longitude) {
                $this->spatial->setJurisdictionCentroid(
                    $jurisdiction,
                    (float) $jurisdiction->latitude,
                    (float) $jurisdiction->longitude
                );
            }

            $jurisdiction->load(['parent', 'profile', 'activeBoundaryVersion']);

            return $this->sendResponse(
                new JurisdictionResource($jurisdiction),
                'Jurisdiction created successfully',
                201
            );
        });
    }

    /**
     * Show a single jurisdiction with its parent, children, profile, and boundary versions.
     */
    public function show(Jurisdiction $jurisdiction): JsonResponse
    {
        $jurisdiction->load([
            'parent',
            'road',
            'children' => fn ($q) => $q->select(['id', 'name', 'type', 'code', 'level', 'parent_id', 'is_active']),
            'profile',
            'boundaryVersions' => fn ($q) => $q->latest('version_number')->limit(10),
        ])->loadCount(['roads', 'children', 'properties']);

        return $this->sendResponse(
            new JurisdictionResource($jurisdiction),
            'Jurisdiction retrieved successfully'
        );
    }

    /**
     * Update a jurisdiction.
     * Observer cascades path changes to children, blocks, and houses.
     */
    public function update(UpdateJurisdictionRequest $request, Jurisdiction $jurisdiction): JsonResponse
    {
        return DB::transaction(function () use ($request, $jurisdiction) {
            $data = $request->validated();
            $profileData = $data['profile'] ?? null;
            unset($data['profile']);

            // Use raw input for boundary_geojson to preserve full GeoJSON structure
            $boundaryChanged = false;
            if ($request->has('boundary_geojson')) {
                $normalizedGeoJson = $this->normalizeBoundaryGeoJsonInput($request->input('boundary_geojson'));
                $data['boundary_geojson'] = $normalizedGeoJson;
                $boundaryChanged = true;
            }

            $type = $data['type'] ?? $jurisdiction->type;
            $parentId = array_key_exists('parent_id', $data) ? $data['parent_id'] : $jurisdiction->parent_id;
            $geojson = $data['boundary_geojson'] ?? null;
            $containment = $this->assertTerminalBoundaryInsideParent($type, $parentId, $geojson);
            if ($containment !== null) {
                return $containment;
            }

            $jurisdiction->update($data);

            if ($profileData) {
                $jurisdiction->profile()->updateOrCreate(
                    ['jurisdiction_id' => $jurisdiction->id],
                    $profileData
                );
            }

            // Sync spatial geometry from boundary_geojson if it changed
            if ($boundaryChanged && !empty($data['boundary_geojson'])) {
                $this->persistJurisdictionBoundary($jurisdiction);
                $this->recordBoundaryVersion(
                    $jurisdiction,
                    $data['boundary_geojson'],
                    provenance: $request->input('boundary_provenance') ?? [],
                    changeReason: $request->input('change_reason') ?? 'Boundary updated by administrator'
                );
            }

            // Sync centroid if lat/lng changed
            if (isset($data['latitude']) && isset($data['longitude'])) {
                $this->spatial->setJurisdictionCentroid(
                    $jurisdiction,
                    (float) $data['latitude'],
                    (float) $data['longitude']
                );
            }

            $jurisdiction->load(['parent', 'profile', 'boundaryVersions']);

            return $this->sendResponse(
                new JurisdictionResource($jurisdiction),
                'Jurisdiction updated successfully'
            );
        });
    }

    /**
     * Soft-delete a jurisdiction.
     */
    public function destroy(Jurisdiction $jurisdiction): JsonResponse
    {
        $jurisdiction->delete();

        return $this->sendResponse(null, 'Jurisdiction deleted successfully');
    }

    /**
     * Return the full subtree of a jurisdiction as a nested tree.
     */
    public function tree(Jurisdiction $jurisdiction): JsonResponse
    {
        $root = Jurisdiction::withoutGlobalScopes()->whereNull('deleted_at')->findOrFail($jurisdiction->id);
        $subtreeIds = $root->subtreeIds();

        // Fetch root and all active/non-deleted descendants
        $allNodes = Jurisdiction::withoutGlobalScopes()
            ->whereNull('deleted_at')
            ->whereIn('id', $subtreeIds)
            ->withCount(['roads', 'children'])
            ->select([
                'id', 'name', 'type', 'code', 'level', 'parent_id', 'road_id',
                'full_path', 'full_path_code', 'latitude', 'longitude',
                'boundary_geojson', 'is_active', 'created_at', 'updated_at',
            ])
            ->orderBy('level')
            ->orderBy('name')
            ->get();

        // Build tree in-memory in O(N) single pass
        $nodeMap = [];
        foreach ($allNodes as $node) {
            $node->setRelation('children', collect());
            $nodeMap[$node->id] = $node;
        }

        foreach ($allNodes as $node) {
            if ($node->parent_id && isset($nodeMap[$node->parent_id]) && $node->id !== $root->id) {
                $nodeMap[$node->parent_id]->children->push($node);
            }
        }

        $tree = $nodeMap[$root->id] ?? $root;

        return $this->sendResponse(
            new JurisdictionResource($tree),
            'Jurisdiction tree retrieved successfully'
        );
    }

    /**
     * Generic bulk import & boundary attachment endpoint.
     * Accepts an array of matched/mapped features from a GIS file (GeoJSON, KML, Shapefile).
     * POST /admin/jurisdictions/import-boundaries
     */
    public function importBoundaries(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'items'                                  => 'required|array|min:1',
            'items.*.action'                         => 'required|in:create_new,attach_existing,skip',
            'items.*.jurisdiction_id'                => 'nullable|integer|exists:jurisdictions,id',
            'items.*.name'                           => 'nullable|string|max:255',
            'items.*.type'                           => 'nullable|string|max:50',
            'items.*.code'                           => 'nullable|string|max:30',
            'items.*.parent_id'                      => 'nullable|integer|exists:jurisdictions,id',
            'items.*.boundary_geojson'               => 'required_unless:items.*.action,skip|array',
            'items.*.provenance'                     => 'nullable|array',
            'items.*.provenance.source_dataset_name' => 'nullable|string|max:255',
            'items.*.provenance.source_administrative_level' => 'nullable|string|max:50',
            'items.*.provenance.source_feature_name' => 'nullable|string|max:255',
            'items.*.provenance.source_feature_id'   => 'nullable|string|max:100',
            'items.*.provenance.source_parent_path'  => 'nullable|string|max:500',
            'items.*.change_reason'                  => 'nullable|string|max:500',
        ]);

        $createdCount = 0;
        $attachedCount = 0;
        $skippedCount = 0;
        $errors = [];

        DB::transaction(function () use ($validated, &$createdCount, &$attachedCount, &$skippedCount, &$errors) {
            foreach ($validated['items'] as $index => $item) {
                if ($item['action'] === 'skip') {
                    $skippedCount++;
                    continue;
                }

                $geojson = $item['boundary_geojson'];
                $provenance = $item['provenance'] ?? [];
                $changeReason = $item['change_reason'] ?? 'Bulk GIS Boundary Import';

                if ($item['action'] === 'create_new') {
                    if (empty($item['name']) || empty($item['type'])) {
                        $errors[] = "Row {$index}: Name and Type are required to create a new jurisdiction.";
                        continue;
                    }

                    $code = $item['code'] ?? strtoupper(substr($item['name'], 0, 3) . '-01');
                    $parentId = $item['parent_id'] ?? null;

                    $jurisdiction = Jurisdiction::create([
                        'name'             => $item['name'],
                        'type'             => $item['type'],
                        'code'             => $code,
                        'parent_id'        => $parentId,
                        'boundary_geojson' => $geojson,
                        'is_active'        => true,
                    ]);

                    $this->persistJurisdictionBoundary($jurisdiction);
                    $this->recordBoundaryVersion($jurisdiction, $geojson, $provenance, $changeReason);
                    $createdCount++;

                } elseif ($item['action'] === 'attach_existing') {
                    if (empty($item['jurisdiction_id'])) {
                        $errors[] = "Row {$index}: Jurisdiction ID is required to attach boundary.";
                        continue;
                    }

                    $jurisdiction = Jurisdiction::find($item['jurisdiction_id']);
                    if (!$jurisdiction) {
                        $errors[] = "Row {$index}: Target jurisdiction not found.";
                        continue;
                    }

                    $jurisdiction->update(['boundary_geojson' => $geojson]);
                    $this->persistJurisdictionBoundary($jurisdiction);
                    $this->recordBoundaryVersion($jurisdiction, $geojson, $provenance, $changeReason);
                    $attachedCount++;
                }
            }
        });

        return $this->sendResponse([
            'created_count'  => $createdCount,
            'attached_count' => $attachedCount,
            'skipped_count'  => $skippedCount,
            'errors'         => $errors,
        ], "Boundary import completed successfully.");
    }

    /**
     * Get aggregated statistics for a jurisdiction and its subtree.
     */
    public function stats(Jurisdiction $jurisdiction): JsonResponse
    {
        $subtreeIds = $jurisdiction->subtreeIds();
        $children = Jurisdiction::where('parent_id', $jurisdiction->id)->get();

        $activeCount = Jurisdiction::whereIn('id', $subtreeIds)->where('is_active', true)->count();
        $inactiveCount = Jurisdiction::whereIn('id', $subtreeIds)->where('is_active', false)->count();

        $boundaryMappedCount = Jurisdiction::whereIn('id', $subtreeIds)
            ->whereNotNull('boundary_geojson')
            ->count();

        $totalTerminals = Jurisdiction::whereIn('id', $subtreeIds)
            ->whereHas('jurisdictionType', fn($q) => $q->where('is_terminal', true))
            ->count();
        $subtreePublicIds = Jurisdiction::withoutGlobalScopes()
            ->whereIn('id', $subtreeIds)
            ->pluck('public_id')
            ->filter()
            ->all();
        $totalProperties = \App\Models\Property::whereIn('jurisdiction_public_id', $subtreePublicIds)->count();

        $totalPopulation = DB::table('jurisdiction_profiles')
            ->whereIn('jurisdiction_id', $subtreeIds)
            ->sum('population');

        $childrenByType = $children->groupBy('type')->map->count();

        return $this->sendResponse([
            'total_children'         => $children->count(),
            'total_descendants'      => count($subtreeIds) - 1,
            'active_count'           => $activeCount,
            'inactive_count'         => $inactiveCount,
            'boundary_mapped_count'  => $boundaryMappedCount,
            'total_properties'       => $totalProperties,
            'total_terminals'        => $totalTerminals,
            'total_population'       => $totalPopulation ? (int) $totalPopulation : null,
            'children_by_type'       => $childrenByType,
        ], "Jurisdiction statistics retrieved.");
    }

    /**
     * Suggest the next unique sequential code for a jurisdiction under a given parent.
     */
    public function suggestCode(): JsonResponse
    {
        $typeCode = request('type');
        $parentId = request('parent_id');

        if (!$typeCode) {
            return $this->sendError("Type parameter is required.", [], 422);
        }

        $typeObj = \App\Models\JurisdictionType::where('code', $typeCode)->first();
        $prefix = $typeObj?->code_prefix ?: strtoupper(substr($typeCode, 0, 3));
        $padding = $typeObj?->code_padding ?: 2;

        $parent = $parentId ? Jurisdiction::withoutGlobalScopes()->find($parentId) : null;
        $parentCode = $parent ? $parent->code : null;

        $suggestedPrefix = $parentCode ? ($parentCode . '-' . $prefix) : $prefix;

        $existingCodesQuery = Jurisdiction::withoutGlobalScopes();
        if ($parentId) {
            $existingCodesQuery->where('parent_id', $parentId);
        } else {
            $existingCodesQuery->whereNull('parent_id');
        }

        $existingCodes = $existingCodesQuery->pluck('code')->toArray();

        $maxSeq = 0;
        foreach ($existingCodes as $c) {
            if (preg_match('/(\d+)$/', $c, $matches)) {
                $num = (int)$matches[1];
                if ($num > $maxSeq) {
                    $maxSeq = $num;
                }
            }
        }

        $nextSeq = $maxSeq + 1;
        $formattedSeq = str_pad((string)$nextSeq, $padding, '0', STR_PAD_LEFT);
        $suggestedCode = $suggestedPrefix . $formattedSeq;

        while (Jurisdiction::withoutGlobalScopes()->where('code', $suggestedCode)->exists()) {
            $nextSeq++;
            $formattedSeq = str_pad((string)$nextSeq, $padding, '0', STR_PAD_LEFT);
            $suggestedCode = $suggestedPrefix . $formattedSeq;
        }

        return $this->sendResponse([
            'suggested_code' => $suggestedCode,
            'prefix'         => $prefix,
            'sequence'       => $nextSeq,
            'parent_code'    => $parentCode,
        ], "Suggested code generated.");
    }

    /**
     * Get all roads related to a jurisdiction.
     */
    public function roads(Jurisdiction $jurisdiction): JsonResponse
    {
        $administered = Road::withoutGlobalScopes()
            ->where('jurisdiction_public_id', $jurisdiction->public_id)
            ->with('roadTypeDefinition')
            ->get()
            ->map(fn ($r) => $this->formatJurisdictionRoadSummary($r, 'administered'));

        $administeredIds = $administered->pluck('id')->all();

        $passingThrough = Road::withoutGlobalScopes()
            ->whereHas('roadJurisdictions', fn ($q) => $q->where('jurisdiction_public_id', $jurisdiction->public_id))
            ->whereNotIn('id', $administeredIds)
            ->with('roadTypeDefinition')
            ->get()
            ->map(fn ($r) => $this->formatJurisdictionRoadSummary($r, 'passing_through', [
                'primary_jurisdiction' => [
                    'id'   => $jurisdiction->id,
                    'name' => $jurisdiction->name,
                ],
            ]));

        return $this->sendResponse([
            'jurisdiction' => [
                'id'   => $jurisdiction->id,
                'name' => $jurisdiction->name,
                'type' => $jurisdiction->type,
            ],
            'administered'   => $administered->values(),
            'passing_through' => $passingThrough->values(),
            'total'          => $administered->count() + $passingThrough->count(),
        ], "Jurisdiction roads retrieved.");
    }

    // ─── Private helpers ─────────────────────────────────────────────────────

    private function formatJurisdictionRoadSummary(Road $road, string $relationship, array $extra = []): array
    {
        return array_merge([
            'id'              => $road->id,
            'name'            => $road->name,
            'road_type'       => $road->road_type,
            'type_label'      => $road->roadTypeDefinition?->label ?? $road->road_type,
            'type_color'      => $road->roadTypeDefinition?->color,
            'code'            => $road->code,
            'is_active'       => $road->is_active,
            'geometry_wkt'    => $road->geometry_wkt,
            'start_latitude'  => $road->start_latitude !== null ? (float) $road->start_latitude : null,
            'start_longitude' => $road->start_longitude !== null ? (float) $road->start_longitude : null,
            'end_latitude'    => $road->end_latitude !== null ? (float) $road->end_latitude : null,
            'end_longitude'   => $road->end_longitude !== null ? (float) $road->end_longitude : null,
            'relationship'    => $relationship,
        ], $extra);
    }

    private function assertTerminalBoundaryInsideParent(
        ?string $type,
        mixed $parentId,
        mixed $geojson
    ): ?JsonResponse {
        if (! Jurisdiction::isTerminalType($type) || ! is_array($geojson) || empty($geojson)) {
            return null;
        }

        $wkt = GeoJsonWktConverter::fromArray($geojson);
        if (! $wkt) {
            return $this->sendError(
                'Terminal jurisdiction boundary must be a valid POLYGON or MULTIPOLYGON.',
                ['code' => 'invalid_geometry'],
                422
            );
        }

        $validation = $this->spatial->validateChildPolygonInsideParent(
            $parentId ? (int) $parentId : null,
            $wkt
        );

        if (! $validation['valid']) {
            return $this->sendError($validation['message'], [
                'code'      => $validation['code'],
                'container' => $validation['container'] ?? null,
            ], 422);
        }

        return null;
    }

    private function persistJurisdictionBoundary(Jurisdiction $jurisdiction): void
    {
        $wkt = $this->spatial->resolveJurisdictionPolygonWkt($jurisdiction);
        if (! $wkt) {
            return;
        }

        $this->spatial->persistJurisdictionPolygon(
            $jurisdiction,
            $wkt,
            syncGeojson: empty($jurisdiction->boundary_geojson),
            syncProfile: true
        );
    }

    /**
     * Record an immutable boundary version in the jurisdiction_boundary_versions table.
     */
    private function recordBoundaryVersion(
        Jurisdiction $jurisdiction,
        array $geojson,
        array $provenance = [],
        string $changeReason = 'Initial boundary definition'
    ): JurisdictionBoundaryVersion {
        // Mark previous active versions as inactive and set superseded date
        JurisdictionBoundaryVersion::where('jurisdiction_id', $jurisdiction->id)
            ->where('is_active', true)
            ->update([
                'is_active'       => false,
                'superseded_date' => now()->toDateString(),
            ]);

        $maxVersion = (int) JurisdictionBoundaryVersion::where('jurisdiction_id', $jurisdiction->id)->max('version_number');
        $wkt = GeoJsonWktConverter::fromArray($geojson);

        return JurisdictionBoundaryVersion::create([
            'jurisdiction_id'             => $jurisdiction->id,
            'version_number'              => $maxVersion + 1,
            'boundary_geojson'            => $geojson,
            'boundary_wkt'                => $wkt,
            'centroid_lat'                => $jurisdiction->latitude,
            'centroid_lng'                => $jurisdiction->longitude,
            'area_km2'                    => $jurisdiction->profile?->area_km2,
            'source_dataset_name'         => $provenance['source_dataset_name'] ?? 'Manual Upload',
            'source_dataset_version'      => $provenance['source_dataset_version'] ?? '1.0',
            'source_administrative_level' => $provenance['source_administrative_level'] ?? $jurisdiction->type,
            'source_feature_name'         => $provenance['source_feature_name'] ?? $jurisdiction->name,
            'source_parent_path'          => $provenance['source_parent_path'] ?? $jurisdiction->parent?->full_path,
            'source_feature_id'           => $provenance['source_feature_id'] ?? null,
            'source_properties_json'      => $provenance['source_properties_json'] ?? null,
            'validation_status'           => 'verified',
            'is_active'                   => true,
            'effective_date'              => now()->toDateString(),
            'change_reason'               => $changeReason,
            'uploaded_by'                 => auth()->id(),
        ]);
    }

    /**
     * Retrieve ordered hierarchy versions history for a jurisdiction.
     */
    public function hierarchyHistory(Jurisdiction $jurisdiction): JsonResponse
    {
        $versions = $jurisdiction->hierarchyVersions()
            ->with(['parent', 'jurisdictionType', 'changeOrder.creator'])
            ->orderByDesc('effective_from')
            ->get();

        return $this->sendResponse(
            $versions,
            'Hierarchy versions history retrieved successfully'
        );
    }

    /**
     * Retrieve all boundary versions for a jurisdiction.
     */
    public function boundaryVersions(Jurisdiction $jurisdiction): JsonResponse
    {
        $versions = $jurisdiction->boundaryVersions()
            ->with(['changeOrder'])
            ->orderByDesc('version_number')
            ->get();

        return $this->sendResponse(
            $versions,
            'Boundary versions retrieved successfully'
        );
    }

    /**
     * Normalize and unpack boundary GeoJSON (handles nested double-encoded JSON strings).
     */
    private function normalizeBoundaryGeoJsonInput(mixed $input): ?array
    {
        if (empty($input)) {
            return null;
        }
        while (is_string($input)) {
            $decoded = json_decode($input, true);
            if ($decoded === null || $decoded === $input) {
                break;
            }
            $input = $decoded;
        }
        return is_array($input) && !empty($input) ? $input : null;
    }
}
