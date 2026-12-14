<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyCategoryResource;
use App\Models\PropertyCategory;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;

class PropertyCategoryController extends Controller
{
    use ApiResponse;

    /**
     * GET /admin/property-categories
     * Returns all categories (active and inactive) with their types.
     * Pass ?active_only=1 to get only active ones (for dropdowns).
     */
    public function index(): JsonResponse
    {
        $activeOnly = request()->boolean('active_only', false);

        $query = PropertyCategory::orderBy('sort_order')->orderBy('name')
            ->with(['propertyTypes' => function ($q) use ($activeOnly) {
                if ($activeOnly) {
                    $q->where('is_active', true);
                }
                $q->orderBy('sort_order')->orderBy('name');
            }]);

        if ($activeOnly) {
            $query->where('is_active', true);
        }

        return $this->sendResponse(
            PropertyCategoryResource::collection($query->get()),
            'Property categories retrieved successfully'
        );
    }

    /**
     * POST /admin/property-categories
     * Create a new property category.
     */
    public function store(): JsonResponse
    {
        $data = request()->validate([
            'code'       => ['required', 'string', 'max:30', 'regex:/^[a-z_]+$/', 'unique:property_categories,code'],
            'name'       => ['required', 'string', 'max:100'],
            'name_am'    => ['nullable', 'string', 'max:100'],
            'name_om'    => ['nullable', 'string', 'max:100'],
            'sort_order' => ['integer', 'min:0'],
            'is_active'  => ['boolean'],
        ]);

        $category = PropertyCategory::create([
            'code'       => $data['code'],
            'name'       => $data['name'],
            'name_am'    => $data['name_am'] ?? null,
            'name_om'    => $data['name_om'] ?? null,
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active'  => $data['is_active'] ?? true,
        ]);

        return $this->sendResponse(
            new PropertyCategoryResource($category->load('propertyTypes')),
            'Property category created successfully',
            201
        );
    }

    /**
     * GET /admin/property-categories/{category}
     */
    public function show(PropertyCategory $propertyCategory): JsonResponse
    {
        $propertyCategory->load(['propertyTypes' => fn ($q) => $q->ordered()]);

        return $this->sendResponse(
            new PropertyCategoryResource($propertyCategory),
            'Property category retrieved successfully'
        );
    }

    /**
     * PUT /admin/property-categories/{category}
     * Update a category's name, sort order, or active status.
     * Code cannot be changed after creation.
     */
    public function update(PropertyCategory $propertyCategory): JsonResponse
    {
        $data = request()->validate([
            'name'       => ['sometimes', 'string', 'max:100'],
            'name_am'    => ['nullable', 'string', 'max:100'],
            'name_om'    => ['nullable', 'string', 'max:100'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active'  => ['sometimes', 'boolean'],
        ]);

        $propertyCategory->update($data);

        return $this->sendResponse(
            new PropertyCategoryResource($propertyCategory->load('propertyTypes')),
            'Property category updated successfully'
        );
    }

    /**
     * DELETE /admin/property-categories/{category}
     * Cannot delete if it has property types.
     */
    public function destroy(PropertyCategory $propertyCategory): JsonResponse
    {
        if ($propertyCategory->propertyTypes()->exists()) {
            return $this->sendError(
                'Cannot delete a category that has property types. Remove all types first or deactivate the category.',
                [],
                422
            );
        }

        $propertyCategory->delete();

        return $this->sendResponse(null, 'Property category deleted successfully');
    }
}
