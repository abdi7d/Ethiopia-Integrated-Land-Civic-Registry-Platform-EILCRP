<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Enums\PropertyStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PropertyRegistry\StorePropertyRequest;
use App\Http\Requests\Admin\PropertyRegistry\UpdatePropertyRequest;
use App\Http\Requests\Admin\PropertyRegistry\UpdatePropertyStatusRequest;
use App\Http\Resources\PropertyDetailResource;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Services\PropertyCodeService;
use App\Services\PropertyDynamicDataValidator;
use App\Services\PropertyRegistry\PropertySequenceService;
use App\Services\QrCodeService;
use App\Services\SpatialService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PropertyController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly PropertyCodeService          $propertyCodeService,
        private readonly PropertyDynamicDataValidator $dynamicDataValidator,
        private readonly QrCodeService                $qrCodeService,
        private readonly SpatialService               $spatial,
        private readonly JurisdictionRegistryClient   $registryClient,
        private readonly PropertySequenceService      $propertySequenceService,
    ) {}

    /**
     * List properties with search, filter, sort, and pagination.
     *
     * Query params:
     *   ?search=ET-OR                    — filter by full_code (LIKE)
     *   ?jurisdiction_public_id=UUID     — filter by jurisdiction subtree
     *   ?property_type_id=3              — filter by property type
     *   ?category_id=2                   — filter by property category
     *   ?status=active
     *   ?sort=property_number|full_code|created_at|status
     *   ?direction=asc|desc
     *   ?per_page=15
     */
    public function index(): JsonResponse
    {
        $query = Property::query()->with([
            'road' => fn ($q) => $q->select('id', 'name', 'code', 'road_type'),
            'propertyType:id,code,name,supports_units,property_category_id',
            'propertyType.category:id,code,name',
            'registeredBy:id,name',
        ]);

        if ($search = trim((string) request('search'))) {
            $query->where(function ($q) use ($search) {
                $q->where('full_code', 'like', '%' . $search . '%')
                  ->orWhere('property_number', 'like', '%' . $search . '%')
                  ->orWhere('status', 'like', '%' . $search . '%')
                  ->orWhere('dynamic_data', 'like', '%' . $search . '%')
                  ->orWhereHas('propertyType', fn ($subQ) => $subQ->where('name', 'like', '%' . $search . '%')->orWhere('code', 'like', '%' . $search . '%'));
            });
        }

        if ($jurPublicId = (request('jurisdiction_public_id') ?? request('jurisdiction_id'))) {
            $descendantPublicIds = $this->registryClient->getDescendantPublicIds((string) $jurPublicId);
            if (!empty($descendantPublicIds)) {
                $query->whereIn('jurisdiction_public_id', $descendantPublicIds);
            } else {
                $query->where('jurisdiction_public_id', (string) $jurPublicId);
            }
        }

        if ($propertyTypeId = request('property_type_id')) {
            $query->where('property_type_id', $propertyTypeId);
        }

        if ($categoryId = request('category_id')) {
            $query->whereHas('propertyType', fn ($q) => $q->where('property_category_id', $categoryId));
        }

        if ($status = request('status')) {
            if ($status !== 'all' && $status !== '') {
                $query->where('status', $status);
            }
        }

        $sortField = in_array(request('sort'), ['property_number', 'full_code', 'created_at', 'status'])
            ? request('sort') : 'created_at';
        $sortDirection = request('direction') === 'asc' ? 'asc' : 'desc';

        $perPage   = min((int) request('per_page', 15), 100);
        $paginator = $query->orderBy($sortField, $sortDirection)->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            PropertyResource::collection($paginator->items()),
            'Properties retrieved successfully'
        );
    }

    /**
     * Register a new property.
     *
     * Steps (all inside a DB transaction):
     * 1. Validate dynamic_data against the property type's field schema
     * 2. Resolve terminal jurisdiction via JurisdictionRegistryClient and build immutable snapshot
     * 3. Auto-assign property_number and generate code
     * 4. Create the property record (PropertyObserver fires: QR token, audit log)
     * 5. Generate and store QR image via QrCodeService
     */
    public function store(StorePropertyRequest $request): JsonResponse
    {
        $data = $request->validated();

        // Resolve terminal jurisdiction via JurisdictionRegistryClient
        $terminalDto = null;
        if (!empty($data['jurisdiction_public_id'])) {
            $terminalDto = $this->registryClient->getJurisdiction($data['jurisdiction_public_id']);
        }

        if (!$terminalDto) {
            return $this->sendError('Invalid or missing jurisdiction.', [], 422);
        }

        // Build and store immutable jurisdiction snapshot
        $data['jurisdiction_public_id'] = $terminalDto->publicId;
        $data['boundary_version_public_id'] = $data['boundary_version_public_id'] ?? $terminalDto->activeBoundaryVersionPublicId;
        $data['jurisdiction_snapshot'] = Property::buildJurisdictionSnapshot($terminalDto, $data['boundary_version_public_id']);

        // Validate dynamic_data against the property type's field schema
        if (! empty($data['dynamic_data']) && ! empty($data['property_type_id'])) {
            $validationErrors = $this->dynamicDataValidator->validate(
                $data['dynamic_data'],
                $data['property_type_id']
            );

            if (! empty($validationErrors)) {
                return $this->sendError('Dynamic data validation failed.', $validationErrors, 422);
            }

            // Strip unknown keys before saving
            $activeFields = $this->dynamicDataValidator->resolveActiveFields($data['property_type_id']);
            $data['dynamic_data'] = $this->dynamicDataValidator->stripUnknownKeys($data['dynamic_data'], $activeFields);
        }

        $property = DB::transaction(function () use ($data, $terminalDto) {
            // Auto-assign property number if not provided
            if (empty($data['property_number'])) {
                $data['property_number'] = $this->propertySequenceService->allocate($terminalDto->publicId);
            }

            // Pre-build full_code so it's ready before observer fires
            $data['full_code'] = $this->propertyCodeService->generateTerminalCode($terminalDto, $data['property_number']);

            $data['registered_by'] = auth()->id();

            // Snapshot the schema version at time of save
            if (! empty($data['property_type_id'])) {
                $propertyType = \App\Models\PropertyType::find($data['property_type_id']);
                $data['schema_version_id'] = $propertyType?->schema_version;
                // Auto-set is_multi_unit from the property type's supports_units flag
                if ($propertyType && $propertyType->supports_units) {
                    $data['is_multi_unit'] = true;
                }
                // Force status to pending for non-residential categories
                if ($propertyType && $propertyType->category && $propertyType->category->code !== 'residential') {
                    $data['status'] = \App\Enums\PropertyStatus::Pending;
                }
            }

            $property = Property::create($data);

            // Create units: either from submitted custom units or from type's default_units template
            if (! empty($data['units']) && is_array($data['units'])) {
                foreach ($data['units'] as $u) {
                    if (empty($u['unit_number'])) continue;
                    \App\Models\PropertyUnit::create([
                        'property_id'              => $property->id,
                        'parent_id'                => $u['parent_id'] ?? null,
                        'property_category_id'     => $u['property_category_id'] ?? null,
                        'property_type_id'         => $u['property_type_id'] ?? null,
                        'unit_number'              => $u['unit_number'],
                        'unit_name'                => $u['unit_name'] ?? null,
                        'unit_type'                => $u['unit_type'] ?? 'residential',
                        'floor_number'             => $u['floor_number'] ?? null,
                        'area_sqm'                 => $u['area_sqm'] ?? null,
                        'undivided_land_share_pct' => $u['undivided_land_share_pct'] ?? null,
                        'room_count'               => $u['room_count'] ?? null,
                        'bathroom_count'           => $u['bathroom_count'] ?? null,
                        'sub_meter_water'          => $u['sub_meter_water'] ?? null,
                        'sub_meter_electricity'    => $u['sub_meter_electricity'] ?? null,
                        'tin_number'               => $u['tin_number'] ?? null,
                        'business_license_no'      => $u['business_license_no'] ?? null,
                        'lease_contract_no'        => $u['lease_contract_no'] ?? null,
                        'status'                   => 'available',
                    ]);
                }
            } elseif (! empty($data['property_type_id'])) {
                $propertyType = $propertyType ?? \App\Models\PropertyType::find($data['property_type_id']);
                if ($propertyType && $propertyType->supports_units && ! empty($propertyType->default_units)) {
                    foreach ($propertyType->default_units as $unitTemplate) {
                        \App\Models\PropertyUnit::create([
                            'property_id'          => $property->id,
                            'property_category_id' => $propertyType->property_category_id,
                            'property_type_id'     => $propertyType->id,
                            'unit_number'          => $unitTemplate['unit_number'],
                            'unit_name'            => $unitTemplate['unit_name'] ?? null,
                            'unit_type'            => $unitTemplate['unit_type'] ?? 'residential',
                            'floor_number'         => $unitTemplate['floor_number'] ?? null,
                            'area_sqm'             => $unitTemplate['area_sqm'] ?? null,
                            'room_count'           => $unitTemplate['room_count'] ?? null,
                            'bathroom_count'       => $unitTemplate['bathroom_count'] ?? null,
                            'status'               => 'available',
                        ]);
                    }
                }
            }

            return $property;
        });

        // QR Generation is deferred until the property is activated via Verification.

        $property->load(['road', 'propertyType.category', 'registeredBy']);

        // ── Set spatial geometry from lat/lng if provided ─────────────────────
        $lat = isset($data['latitude'])  ? (float) $data['latitude']  : null;
        $lng = isset($data['longitude']) ? (float) $data['longitude'] : null;
        if ($lat !== null && $lng !== null) {
            $this->spatial->setPropertyLocation($property, $lat, $lng);
        }

        // ── Spatial jurisdiction validation warning ───────────────────────────
        $locationWarning = null;
        if ($lat !== null && $lng !== null && !empty($property->jurisdiction_public_id)) {
            $point = new \App\DTOs\Spatial\Point($lat, $lng);
            $insideJurisdiction = $this->registryClient->pointInJurisdiction($point, $property->jurisdiction_public_id);
            if ($insideJurisdiction === false) {
                $locationWarning = [
                    'type'    => 'location_outside_jurisdiction',
                    'message' => 'The GPS coordinates you entered are outside the selected jurisdiction\'s boundary.',
                ];
            }
        }

        return $this->sendResponse(
            array_merge(
                (new PropertyDetailResource($property))->resolve(),
                $locationWarning ? ['_spatial_warning' => $locationWarning] : []
            ),
            'Property registered successfully',
            201
        );
    }

    /**
     * Show full property detail including dynamic_data, QR info, and recent scans.
     */
    public function show(Property $property): JsonResponse
    {
        $property->load([
            'road',
            'propertyType.category',
            'registeredBy',
            'verifiedBy',
            'draftOwners',
            'qrScans.scannedBy',
            'primaryMembershipFk.person',
            'primaryMembership.person',
            'propertyOwnerships.person',
            'residencyRecords.person',
            'residentRequests',
        ]);

        return $this->sendResponse(
            new PropertyDetailResource($property),
            'Property retrieved successfully'
        );
    }

    /**
     * Update property type, GPS coordinates, property number, dynamic_data, or metadata.
     * If property_number changes, full_code is regenerated automatically.
     */
    public function update(UpdatePropertyRequest $request, Property $property): JsonResponse
    {
        $data = $request->validated();

        // Validate dynamic_data if provided
        if (isset($data['dynamic_data'])) {
            $typeId = $data['property_type_id'] ?? $property->property_type_id;

            if ($typeId) {
                $validationErrors = $this->dynamicDataValidator->validate($data['dynamic_data'], $typeId);

                if (! empty($validationErrors)) {
                    return $this->sendError('Dynamic data validation failed.', $validationErrors, 422);
                }

                $activeFields = $this->dynamicDataValidator->resolveActiveFields($typeId);
                $data['dynamic_data'] = $this->dynamicDataValidator->stripUnknownKeys($data['dynamic_data'], $activeFields);
            }
        }

        DB::transaction(function () use ($data, $property) {
            // If property_number is being changed, regenerate full_code
            if (isset($data['property_number']) && $data['property_number'] !== $property->property_number) {
                $jurPublicId = $property->jurisdiction_public_id;
                if ($jurPublicId) {
                    $terminalDto = $this->registryClient->getJurisdiction($jurPublicId);
                    if ($terminalDto) {
                        $data['full_code'] = $this->propertyCodeService->generateTerminalCode($terminalDto, $data['property_number']);
                    } else {
                        $data['full_code'] = 'PROP-' . str_pad((string) $data['property_number'], 6, '0', STR_PAD_LEFT);
                    }
                } else {
                    $data['full_code'] = 'PROP-' . str_pad((string) $data['property_number'], 6, '0', STR_PAD_LEFT);
                }
            }

            // Snapshot the schema version if dynamic_data or type is changing
            if (isset($data['dynamic_data']) || isset($data['property_type_id'])) {
                $typeId = $data['property_type_id'] ?? $property->property_type_id;
                $propertyType = \App\Models\PropertyType::find($typeId);
                $data['schema_version_id'] = $propertyType?->schema_version;
                // Auto-set is_multi_unit from the property type's supports_units flag
                if ($propertyType && $propertyType->supports_units) {
                    $data['is_multi_unit'] = true;
                }
            }

            $property->update($data);
        });

        $property->load(['road', 'propertyType.category', 'registeredBy', 'verifiedBy']);

        // Sync spatial geometry if lat/lng changed
        $lat = isset($data['latitude'])  ? (float) $data['latitude']  : ($property->latitude  ? (float) $property->latitude  : null);
        $lng = isset($data['longitude']) ? (float) $data['longitude'] : ($property->longitude ? (float) $property->longitude : null);
        if ($lat !== null && $lng !== null) {
            $this->spatial->setPropertyLocation($property, $lat, $lng);
        }

        return $this->sendResponse(
            new PropertyDetailResource($property),
            'Property updated successfully'
        );
    }

    /**
     * Transition property status with state machine validation.
     * Uses a dedicated endpoint to keep status changes explicit and auditable.
     */
    public function updateStatus(UpdatePropertyStatusRequest $request, Property $property): JsonResponse
    {
        $newStatus = PropertyStatus::from($request->validated('status'));

        if (! $property->status->canTransitionTo($newStatus)) {
            return $this->sendError(
                "Cannot transition from '{$property->status->label()}' to '{$newStatus->label()}'.",
                [],
                422
            );
        }

        $property->update(['status' => $newStatus]);

        return $this->sendResponse(
            new PropertyDetailResource($property->load(['road', 'propertyType.category', 'registeredBy'])),
            'Property status updated successfully'
        );
    }

    /**
     * Regenerate the QR code image for a property.
     * The qr_token (payload) never changes — only the image is regenerated.
     */
    public function regenerateQr(Property $property): JsonResponse
    {
        $imagePath = $this->qrCodeService->generate($property);
        $property->qr_image_path = $imagePath;
        $property->saveQuietly();

        return $this->sendResponse(
            [
                'qr_image_path' => $imagePath,
                'qr_url'        => $this->qrCodeService->imageUrl($property),
            ],
            'QR code regenerated successfully'
        );
    }

    /**
     * Stream real SVG QR code directly for standard scannability.
     */
    public function qrSvg(Property $property): \Illuminate\Http\Response
    {
        $payload = $property->upi ?: ($property->qr_token ?: "ET-OR-SHG-GL-{$property->full_code}");
        
        try {
            $svg = \SimpleSoftwareIO\QrCode\Facades\QrCode::format('svg')
                ->size(350)
                ->color(6, 38, 69)
                ->errorCorrection('H')
                ->margin(1)
                ->generate($payload);
        } catch (\Throwable $e) {
            $enc = urlencode($payload);
            $svg = @file_get_contents("https://api.qrserver.com/v1/create-qr-code/?size=350x350&data={$enc}&color=062645&bgcolor=ffffff&format=svg");
            if (!$svg) {
                $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ffffff"/><text x="50" y="55" font-size="8" text-anchor="middle" fill="#062645">' . htmlspecialchars(substr($payload, 0, 20)) . '</text></svg>';
            }
        }

        return response($svg, 200, [
            'Content-Type'  => 'image/svg+xml',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    /**
     * Get active residents and owners for a property.
     */
    public function residents(Property $property): JsonResponse
    {
        $property->load([
            'residencyRecords' => fn($q) => $q->where('status', 'active')->with('person.digitalIdentity'),
            'propertyOwnerships' => fn($q) => $q->where('status', 'active')->with('person.digitalIdentity'),
        ]);

        return $this->sendResponse([
            'residents' => $property->residencyRecords,
            'owners'    => $property->propertyOwnerships,
        ], 'Property residents retrieved successfully');
    }

    /**
     * Upload or update a boundary survey map (PDF/KML/GeoJSON).
     */
    public function uploadBoundaryMap(\Illuminate\Http\Request $request, Property $property): JsonResponse
    {
        $request->validate([
            'boundary_map' => 'required|file|mimes:pdf,geojson,kml|max:10240', // 10MB max
        ]);

        if ($request->hasFile('boundary_map')) {
            // Delete old file if exists
            if ($property->boundary_map_path) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($property->boundary_map_path);
            }

            // Store new file
            $file = $request->file('boundary_map');
            $path = $file->store('boundary_maps', 'public');

            $property->update([
                'boundary_map_path' => $path,
            ]);
        }

        return $this->sendResponse(
            new PropertyDetailResource($property->load(['road', 'propertyType.category', 'registeredBy', 'verifiedBy'])),
            'Boundary map uploaded successfully'
        );
    }

    /**
     * Soft-delete a property.
     */
    public function destroy(Property $property): JsonResponse
    {
        $property->delete();

        return $this->sendResponse(null, 'Property deleted successfully');
    }
}
