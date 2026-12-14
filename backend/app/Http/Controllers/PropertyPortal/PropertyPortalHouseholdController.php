<?php

namespace App\Http\Controllers\PropertyPortal;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyPortalHouseholdController extends Controller
{
    use ApiResponse;

    /**
     * Get household information for a property.
     *
     * @param Property $property
     * @return JsonResponse
     */
    public function show(Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        $household = $property->households()->first();

        if (!$household) {
            return $this->sendError('No household found for this property', [], 404);
        }

        $household->load(['householdMembers.person']);

        return $this->sendResponse($household);
    }

    /**
     * Update household information.
     *
     * @param Request $request
     * @param Property $property
     * @return JsonResponse
     */
    public function update(Request $request, Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        $household = $property->households()->first();

        if (!$household) {
            return $this->sendError('No household found for this property', [], 404);
        }

        $validated = $request->validate([
            'household_code' => 'sometimes|string|unique:households,household_code,' . $household->id,
            'description' => 'sometimes|string|nullable',
        ]);

        $household->update($validated);

        return $this->sendResponse($household, 'Household updated successfully');
    }

    /**
     * Verify that the authenticated user is the owner of the property.
     * For property portal, auth()->id() returns the property ID.
     *
     * @param Property $property
     * @return void
     */
    private function authorizePropertyOwner(Property $property): void
    {
        // For property portal, the authenticated "user" is the Property itself
        // So we just need to verify the property ID matches
        if ($property->id !== auth()->id()) {
            abort(403, 'You are not authorized to access this property.');
        }
    }
}
