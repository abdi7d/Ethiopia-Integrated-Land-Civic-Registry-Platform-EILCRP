<?php

namespace App\Http\Controllers\PropertyPortal;

use App\Http\Controllers\Controller;
use App\Http\Requests\PropertyPortal\StorePortalResidentRequest;
use App\Models\Property;
use App\Models\PropertyMembershipRule;
use App\Models\ResidentRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResidentController extends Controller
{
    use ApiResponse;

    /**
     * List all resident requests for a property.
     * Only the property owner can view residents for their property.
     *
     * @param Property $property
     * @return JsonResponse
     */
    public function index(Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Load property with relationships
        $property->load(['propertyTypeDefinition']);

        // Get all non-owner resident requests for this property
        // Uses compound OR to handle both new format (membership_type set) and legacy format
        $residents = $property->residentRequests()
            ->where(function ($q) {
                // New format: has membership_type set, exclude owner
                $q->where(function ($inner) {
                    $inner->whereNotNull('membership_type')
                          ->where('membership_type', '!=', 'owner');
                })
                // Legacy format: no membership_type but request_type != add_owner
                ->orWhere(function ($inner) {
                    $inner->whereNull('membership_type')
                          ->where('request_type', '!=', 'add_owner');
                });
            })
            ->with(['requester', 'reviewer'])
            ->orderByDesc('created_at')
            ->get();

        return $this->sendResponse([
            'property_id' => $property->id,
            'property_code' => $property->full_code,
            'residents' => $residents,
            'total' => $residents->count(),
        ]);
    }

    /**
     * Show a single resident request.
     * Only the property owner can view details.
     *
     * @param Property $property
     * @param ResidentRequest $residentRequest
     * @return JsonResponse
     */
    public function show(Property $property, ResidentRequest $residentRequest): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Verify resident request belongs to this property
        if ($residentRequest->property_id !== $property->id) {
            return $this->sendError('Resident request not found for this property', [], 404);
        }

        // Load relationships
        $residentRequest->load([
            'property:id,full_code,property_type_id',
            'requester:id,name',
            'reviewer:id,name',
        ]);

        return $this->sendResponse($residentRequest);
    }

    /**
     * Register a secondary resident (family_member, tenant, relative).
     * Unified store() method that accepts resident_type in request body.
     *
     * @param StorePortalResidentRequest $request
     * @param Property $property
     * @return JsonResponse
     */
    public function store(StorePortalResidentRequest $request, Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Load property with relationships
        $property->load(['propertyTypeDefinition', 'owner']);

        $validated = $request->validated();
        $residentType = $validated['resident_type'];

        // Verify resident type is allowed for this property type using new canonical table
        $isAllowed = \App\Models\PropertyMembershipRule::where('property_type_definition_id', $property->property_type_id)
            ->where('resident_type', $residentType)
            ->where('is_primary_role', false)  // portal only submits secondary members
            ->exists();

        if (!$isAllowed) {
            return $this->sendError(
                'The selected resident type is not allowed for this property category.',
                ['resident_type' => ['This resident type is not supported for ' . $property->propertyTypeDefinition->name]],
                422
            );
        }

        // Create resident request in transaction
        $residentRequest = DB::transaction(function() use ($property, $validated, $residentType) {
            return ResidentRequest::create([
                'request_type'     => 'add_' . $residentType,  // legacy
                'membership_type'  => $residentType,            // canonical
                'status'           => 'submitted',
                'property_id'      => $property->id,
                'property_unit_id' => $validated['property_unit_id'] ?? null,
                // Portal auth actor is a Property, not a User — null avoids FK violation
                'requested_by'     => null,
                'request_data'     => $validated,
            ]);
        });

        return $this->sendResponse(
            $residentRequest->load(['property:id,full_code', 'requester:id,name']),
            'Secondary resident registration submitted for review',
            201
        );
    }

    /**
     * Register multiple secondary residents in one request.
     * Endpoint: POST /api/property-portal/properties/{id}/residents
     *
     * @param Request $request
     * @param Property $property
     * @return JsonResponse
     */
    public function storeMultiple(Request $request, Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Load property with relationships
        $property->load(['propertyTypeDefinition']);

        // Validate request — membership_type is the canonical field, 'type' is legacy alias
        $validated = $request->validate([
            'residents'                       => 'required|array|min:1',
            'residents.*.first_name'          => 'required|string|min:2|max:50',
            'residents.*.middle_name'         => 'nullable|string|max:50',
            'residents.*.last_name'           => 'nullable|string|max:50',
            'residents.*.gender'              => 'required|in:male,female',
            'residents.*.date_of_birth'       => 'required|date|before:today',
            'residents.*.phone'               => 'nullable|string|max:20',
            'residents.*.email'               => 'nullable|email',
            'residents.*.nationality'         => 'required|string',
            'residents.*.marital_status'      => 'required|string',
            'residents.*.occupation'          => 'nullable|string',
            'residents.*.fayda_fin'           => 'nullable|string|max:50',
            'residents.*.type'                => 'required|string',
            'residents.*.membership_type'     => 'nullable|string',
            'residents.*.relationship'        => 'nullable|string',
            'residents.*.property_unit_id'    => 'nullable|integer',
            // Residency link fields
            'residents.*.is_local_resident'   => 'nullable|string|in:yes,no',
            'residents.*.attached_resident_id'=> 'nullable|string|max:100',
            'residents.*.city_name'           => 'nullable|string|max:100',
            'residents.*.sub_city'            => 'nullable|string|max:100',
            'residents.*.kebele_name'         => 'nullable|string|max:100',
            'residents.*.kebele_id_number'    => 'nullable|string|max:50',
            'residents.*.birth_place'         => 'nullable|string|max:100',
            // Type-specific fields (educational, commercial, healthcare, etc.)
            'residents.*.student_id'          => 'nullable|string|max:50',
            'residents.*.employee_id'         => 'nullable|string|max:50',
            'residents.*.staff_id'            => 'nullable|string|max:50',
            'residents.*.department'          => 'nullable|string|max:100',
            'residents.*.grade'               => 'nullable|string|max:50',
            'residents.*.section'             => 'nullable|string|max:50',
            'residents.*.position'            => 'nullable|string|max:100',
            'residents.*.specialization'      => 'nullable|string|max:100',
            'residents.*.license_number'      => 'nullable|string|max:50',
            // ── Photo & ID card uploads (indexed per resident) ──────────────
            'residents.*.photo'               => 'nullable|image|mimes:jpeg,png,jpg|max:5120',
            'residents.*.id_card'             => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:5120',
        ]);

        $createdRequests = [];

        try {
            DB::transaction(function() use ($validated, $property, $request, &$createdRequests) {
                // Get the property owner's user ID
                $ownerUserId = $property->owner_user_id;

                foreach ($validated['residents'] as $index => $residentData) {
                    // Canonical field is membership_type; 'type' is the legacy alias from SecondaryResidentForm
                    $residentType = $residentData['membership_type'] ?? $residentData['type'];

                    // Verify resident type is allowed for this property type using canonical table
                    $isAllowed = \App\Models\PropertyMembershipRule::where('property_type_definition_id', $property->property_type_id)
                        ->where('resident_type', $residentType)
                        ->where('is_primary_role', false)
                        ->exists();

                    if (!$isAllowed) {
                        throw new \Exception("Resident type '{$residentType}' is not allowed for this property.");
                    }

                    // Handle per-resident file uploads
                    if ($request->hasFile("residents.{$index}.photo")) {
                        $residentData['photo_path'] = $request
                            ->file("residents.{$index}.photo")
                            ->store('residents/photos', 'public');
                    }
                    if ($request->hasFile("residents.{$index}.id_card")) {
                        $residentData['id_card_path'] = $request
                            ->file("residents.{$index}.id_card")
                            ->store('residents/id_cards', 'public');
                    }

                    // Create resident request
                    $residentRequest = ResidentRequest::create([
                        'request_type'     => 'add_' . $residentType,  // legacy
                        'membership_type'  => $residentType,            // canonical
                        'status'           => 'submitted',
                        'property_id'      => $property->id,
                        'property_unit_id' => $residentData['property_unit_id'] ?? null,
                        'requested_by'     => $ownerUserId, // Use property owner's user ID
                        'request_data'     => $residentData,
                    ]);

                    $createdRequests[] = $residentRequest;
                }
            });
        } catch (\Exception $e) {
            return $this->sendError($e->getMessage(), [], 422);
        }

        return $this->sendResponse([
            'message' => 'Secondary residents registered successfully',
            'requests' => $createdRequests,
            'total' => count($createdRequests),
        ], 'Multiple residents submitted for review', 201);
    }

    /**
     * Cancel/delete a resident request.
     * Only the property owner can delete their own requests.
     * Only requests in 'submitted' status can be deleted.
     *
     * @param Property $property
     * @param ResidentRequest $residentRequest
     * @return JsonResponse
     */
    public function destroy(Property $property, ResidentRequest $residentRequest): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Verify resident request belongs to this property
        if ($residentRequest->property_id !== $property->id) {
            return $this->sendError('Resident request not found for this property', [], 404);
        }

        // Only allow deletion of submitted requests
        if ($residentRequest->status !== 'submitted') {
            return $this->sendError(
                'Only submitted requests can be cancelled. This request has already been ' . $residentRequest->status . '.',
                [],
                422
            );
        }

        $residentRequest->delete();

        return $this->sendResponse(null, 'Resident request cancelled successfully');
    }

    /**
     * Verify that the authenticated user is the owner of the property.
     * For property portal, auth()->id() returns the property ID.
     * Throws 403 Forbidden if not authorized.
     *
     * @param Property $property
     * @return void
     */
    private function authorizePropertyOwner(Property $property): void
    {
        // For property portal, the authenticated "user" is the Property itself
        // So we just need to verify the property ID matches
        if ($property->id !== auth()->id()) {
            abort(403, 'You are not authorized to manage residents for this property.');
        }
    }
}
