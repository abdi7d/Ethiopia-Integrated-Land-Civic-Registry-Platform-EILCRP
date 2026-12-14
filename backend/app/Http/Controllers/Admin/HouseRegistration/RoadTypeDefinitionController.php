<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Road;
use App\Models\RoadTypeDefinition;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoadTypeDefinitionController extends Controller
{
    use ApiResponse;

    /**
     * List all road type definitions ordered by sort_order then level.
     * GET /admin/road-type-definitions
     */
    public function index(): JsonResponse
    {
        $types = RoadTypeDefinition::ordered()->get();

        return $this->sendResponse($types, 'Road type definitions retrieved successfully');
    }

    /**
     * Create a new road type definition.
     * POST /admin/road-type-definitions
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code'                 => 'required|string|max:30|unique:road_type_definitions,code|regex:/^[a-z0-9_]+$/',
            'label'                => 'required|string|max:100',
            'level'                => 'required|integer|min:0|max:20',
            'color'                => 'nullable|string|regex:/^#[0-9a-fA-F]{6}$/',
            'allowed_parent_codes' => 'nullable|array',
            'allowed_parent_codes.*' => 'string|max:30',
            'code_prefix'          => 'nullable|string|max:10|regex:/^[A-Z0-9]+$/',
            'is_active'            => 'nullable|boolean',
            'sort_order'           => 'nullable|integer|min:0',
        ]);

        // Validate that referenced parent codes actually exist
        if (!empty($validated['allowed_parent_codes'])) {
            $existingCodes = RoadTypeDefinition::pluck('code')->all();
            $invalid = array_diff($validated['allowed_parent_codes'], $existingCodes);
            if (!empty($invalid)) {
                return $this->sendError(
                    'Invalid parent codes: ' . implode(', ', $invalid) . '. These road types do not exist.',
                    [],
                    422
                );
            }
        }

        $type = RoadTypeDefinition::create($validated);
        RoadTypeDefinition::clearCache();

        return $this->sendResponse($type, 'Road type created successfully', 201);
    }

    /**
     * Show a single road type definition.
     * GET /admin/road-type-definitions/{roadTypeDefinition}
     */
    public function show(RoadTypeDefinition $roadTypeDefinition): JsonResponse
    {
        $roadTypeDefinition->loadCount('roads');

        return $this->sendResponse($roadTypeDefinition, 'Road type retrieved successfully');
    }

    /**
     * Update a road type definition.
     * PUT /admin/road-type-definitions/{roadTypeDefinition}
     */
    public function update(Request $request, RoadTypeDefinition $roadTypeDefinition): JsonResponse
    {
        $validated = $request->validate([
            'code'                 => [
                'nullable', 'string', 'max:30', 'regex:/^[a-z0-9_]+$/',
                \Illuminate\Validation\Rule::unique('road_type_definitions', 'code')
                    ->ignore($roadTypeDefinition->id),
            ],
            'label'                => 'nullable|string|max:100',
            'level'                => 'nullable|integer|min:0|max:20',
            'color'                => 'nullable|string|regex:/^#[0-9a-fA-F]{6}$/',
            'allowed_parent_codes' => 'nullable|array',
            'allowed_parent_codes.*' => 'string|max:30',
            'code_prefix'          => 'nullable|string|max:10|regex:/^[A-Z0-9]+$/',
            'is_active'            => 'nullable|boolean',
            'sort_order'           => 'nullable|integer|min:0',
        ]);

        // If code is changing, update all existing roads that use the old code
        if (!empty($validated['code']) && $validated['code'] !== $roadTypeDefinition->code) {
            $oldCode = $roadTypeDefinition->code;
            Road::where('road_type', $oldCode)->update(['road_type' => $validated['code']]);
        }

        $roadTypeDefinition->update($validated);
        RoadTypeDefinition::clearCache();

        return $this->sendResponse($roadTypeDefinition, 'Road type updated successfully');
    }

    /**
     * Delete a road type definition.
     * Cannot delete if roads of this type exist.
     * DELETE /admin/road-type-definitions/{roadTypeDefinition}
     */
    public function destroy(RoadTypeDefinition $roadTypeDefinition): JsonResponse
    {
        $inUseCount = Road::where('road_type', $roadTypeDefinition->code)->count();

        if ($inUseCount > 0) {
            return $this->sendError(
                "Cannot delete '{$roadTypeDefinition->label}' — {$inUseCount} road(s) are using this type. Reassign or delete those roads first.",
                ['roads_count' => $inUseCount],
                422
            );
        }

        $roadTypeDefinition->delete();
        RoadTypeDefinition::clearCache();

        return $this->sendResponse(null, 'Road type deleted successfully');
    }
}
