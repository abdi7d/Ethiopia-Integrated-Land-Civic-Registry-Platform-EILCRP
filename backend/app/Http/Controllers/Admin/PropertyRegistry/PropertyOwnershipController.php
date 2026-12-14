<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyOwnershipResource;
use App\Models\Property;
use App\Models\PropertyOwnership;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyOwnershipController extends Controller
{
    use ApiResponse;

    /**
     * List all ownership records for a property.
     * GET /admin/properties/{property}/ownerships
     */
    public function index(Property $property): JsonResponse
    {
        $ownerships = PropertyOwnership::where('property_id', $property->id)
            ->with([
                'person:id,first_name,middle_name,last_name,verification_level',
                'propertyUnit:id,unit_number,unit_type',
            ])
            ->orderBy('started_at', 'desc')
            ->get();

        return $this->sendResponse(PropertyOwnershipResource::collection($ownerships));
    }

    /**
     * Create a direct ownership record (bypasses ResidentRequest workflow).
     * POST /admin/properties/{property}/ownerships
     */
    public function store(Request $request, Property $property): JsonResponse
    {
        $validated = $request->validate([
            'person_id'                        => 'required|exists:persons,id',
            'property_unit_id'                 => 'nullable|exists:property_units,id',
            'ownership_type'                   => 'required|in:sole,joint,co_ownership,government_assigned',
            'ownership_share'                  => 'required|numeric|min:0.0001|max:1',
            'title_deed_number'                => 'nullable|string|max:100',
            'land_holding_certificate_number'  => 'nullable|string|max:100',
            'acquisition_method'               => 'nullable|string|max:50',
        ]);

        // At least one of title_deed_number or land_holding_certificate_number required
        if (empty($validated['title_deed_number']) && empty($validated['land_holding_certificate_number'])) {
            return $this->sendError(
                'At least one of title deed number or land holding certificate number is required.',
                ['title_deed_number' => ['At least one document reference is required.']],
                422
            );
        }

        // Check ownership share sum
        $existingShareSum = PropertyOwnership::where('property_id', $property->id)
            ->where('status', 'active')
            ->sum('ownership_share');

        if (($existingShareSum + $validated['ownership_share']) > 1.0001) {
            return $this->sendError('Total ownership share cannot exceed 100%.', [], 422);
        }

        // Check for duplicate active owner
        $duplicateOwner = PropertyOwnership::where('property_id', $property->id)
            ->where('person_id', $validated['person_id'])
            ->where('status', 'active')
            ->exists();

        if ($duplicateOwner) {
            return $this->sendError(
                'This person already has an active ownership record for this property.',
                [],
                422
            );
        }

        // Check sole ownership conflict
        if ($validated['ownership_type'] === 'sole') {
            $existingOwners = PropertyOwnership::where('property_id', $property->id)
                ->where('status', 'active')
                ->count();
            if ($existingOwners > 0) {
                return $this->sendError(
                    'Sole ownership cannot be registered when other active owners exist.',
                    [],
                    422
                );
            }
        }

        $ownership = PropertyOwnership::create([
            'property_id'                    => $property->id,
            'property_unit_id'               => $validated['property_unit_id'] ?? null,
            'person_id'                      => $validated['person_id'],
            'ownership_type'                 => $validated['ownership_type'],
            'ownership_share'                => $validated['ownership_share'],
            'title_deed_number'              => $validated['title_deed_number'] ?? null,
            'land_holding_certificate_number'=> $validated['land_holding_certificate_number'] ?? null,
            'acquisition_method'             => $validated['acquisition_method'] ?? null,
            'started_at'                     => now(),
            'status'                         => 'active',
        ]);

        $ownership->load([
            'person:id,first_name,middle_name,last_name,verification_level',
            'propertyUnit:id,unit_number,unit_type',
        ]);

        return $this->sendResponse(new PropertyOwnershipResource($ownership), 'Ownership record created successfully', 201);
    }

    /**
     * Update an ownership record.
     * PUT /admin/properties/{property}/ownerships/{ownership}
     */
    public function update(Request $request, Property $property, PropertyOwnership $ownership): JsonResponse
    {
        $validated = $request->validate([
            'ownership_type'                   => 'sometimes|in:sole,joint,co_ownership,government_assigned',
            'ownership_share'                  => 'sometimes|numeric|min:0.0001|max:1',
            'title_deed_number'                => 'nullable|string|max:100',
            'land_holding_certificate_number'  => 'nullable|string|max:100',
            'acquisition_method'               => 'nullable|string|max:50',
        ]);

        $ownership->update($validated);

        $ownership->load([
            'person:id,first_name,middle_name,last_name,verification_level',
            'propertyUnit:id,unit_number,unit_type',
        ]);

        return $this->sendResponse(new PropertyOwnershipResource($ownership), 'Ownership record updated successfully');
    }

    /**
     * Revoke an ownership record.
     * POST /admin/properties/{property}/ownerships/{ownership}/revoke
     */
    public function revoke(Property $property, PropertyOwnership $ownership): JsonResponse
    {
        $ownership->update([
            'status'   => 'revoked',
            'ended_at' => now(),
        ]);

        $ownership->load([
            'person:id,first_name,middle_name,last_name,verification_level',
            'propertyUnit:id,unit_number,unit_type',
        ]);

        return $this->sendResponse(new PropertyOwnershipResource($ownership), 'Ownership record revoked successfully');
    }
}
