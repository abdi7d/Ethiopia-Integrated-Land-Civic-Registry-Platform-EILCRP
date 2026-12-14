<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyUnitResource;
use App\Models\Property;
use App\Models\PropertyUnit;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PropertyUnitController extends Controller
{
    use ApiResponse;

    /**
     * List all units for a property, ordered by floor then unit number.
     * Includes active resident count per unit.
     */
    public function index(Property $property): JsonResponse
    {
        $units = $property->units()
            ->withCount(['residencyRecords as active_resident_count' => function ($q) {
                $q->where('status', 'active');
            }])
            ->with(['ownerships' => function ($q) {
                $q->where('status', 'active')->with('person:id,first_name,middle_name,last_name');
            }])
            ->orderBy('floor_number')
            ->orderBy('unit_number')
            ->get();

        return $this->sendResponse(PropertyUnitResource::collection($units));
    }

    /**
     * Show a single unit with active ownership and residency records.
     */
    public function show(Property $property, PropertyUnit $propertyUnit): JsonResponse
    {
        $propertyUnit->load([
            'ownerships' => function ($q) {
                $q->where('status', 'active')->with('person:id,first_name,middle_name,last_name');
            },
            'residencyRecords' => function ($q) {
                $q->where('status', 'active')->with('person:id,first_name,middle_name,last_name,phone');
            },
        ]);

        $propertyUnit->loadCount(['residencyRecords as active_resident_count' => function ($q) {
            $q->where('status', 'active');
        }]);

        return $this->sendResponse(new PropertyUnitResource($propertyUnit));
    }

    /**
     * Create a new unit on a property.
     */
    public function store(Request $request, Property $property): JsonResponse
    {
        $validated = $request->validate([
            'unit_number'  => [
                'required',
                'string',
                'max:50',
                Rule::unique('property_units')->where(fn ($q) => $q->where('property_id', $property->id)->whereNull('deleted_at')),
            ],
            'unit_type'    => 'required|in:residential,commercial,storage,mixed',
            'floor_number' => 'nullable|integer',
            'area_sqm'     => 'nullable|numeric|min:0.01',
            'status'       => 'required|in:available,occupied,reserved,maintenance',
        ]);

        $unit = $property->units()->create($validated);

        $unit->loadCount(['residencyRecords as active_resident_count' => function ($q) {
            $q->where('status', 'active');
        }]);

        return $this->sendResponse(new PropertyUnitResource($unit), 'Property unit created successfully', 201);
    }

    /**
     * Update an existing unit.
     */
    public function update(Request $request, PropertyUnit $propertyUnit): JsonResponse
    {
        $validated = $request->validate([
            'unit_number'  => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('property_units')
                    ->where(fn ($q) => $q->where('property_id', $propertyUnit->property_id)->whereNull('deleted_at'))
                    ->ignore($propertyUnit->id),
            ],
            'unit_type'    => 'sometimes|in:residential,commercial,storage,mixed',
            'floor_number' => 'nullable|integer',
            'area_sqm'     => 'nullable|numeric|min:0.01',
            'status'       => 'sometimes|in:available,occupied,reserved,maintenance',
        ]);

        $propertyUnit->update($validated);

        $propertyUnit->loadCount(['residencyRecords as active_resident_count' => function ($q) {
            $q->where('status', 'active');
        }]);

        return $this->sendResponse(new PropertyUnitResource($propertyUnit), 'Property unit updated successfully');
    }

    /**
     * Soft-delete a unit. Rejects if the unit is occupied.
     */
    public function destroy(PropertyUnit $propertyUnit): JsonResponse
    {
        // withoutGlobalScopes ensures SystemScope doesn't block deletion
        $propertyUnit = \App\Models\PropertyUnit::withoutGlobalScopes()->findOrFail($propertyUnit->id);

        if ($propertyUnit->status === 'occupied') {
            return $this->sendError('Cannot delete an occupied unit.', [], 422);
        }

        $propertyUnit->delete();

        return $this->sendResponse(null, 'Property unit deleted successfully');
    }
}
