<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceCategory\StoreServiceCategoryRequest;
use App\Http\Requests\Admin\ServiceCategory\UpdateServiceCategoryRequest;
use App\Http\Resources\ServiceCategoryResource;
use App\Models\ServiceCategory;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ServiceCategoryController extends Controller
{
    use ApiResponse;

    /**
     * List categories with optional backend search, status filter, and pagination.
     * Query params:
     *   ?search=land          — filters by name (case-insensitive LIKE)
     *   ?status=active        — filters by is_active (active | inactive)
     *   ?sort=sort_order      — sort field (sort_order | name | created_at)
     *   ?direction=asc        — sort direction (asc | desc)
     *   ?page=1               — page number (default: 1)
     *   ?per_page=15          — items per page (default: 15, max: 100)
     */
    public function index(): JsonResponse
    {
        $query = ServiceCategory::query();

        if ($search = request('search')) {
            $query->where('name', 'like', '%' . $search . '%');
        }

        if ($status = request('status')) {
            if ($status === 'active') {
                $query->where('is_active', true);
            } elseif ($status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        $sortField     = in_array(request('sort'), ['sort_order', 'name', 'created_at'])
            ? request('sort') : 'sort_order';
        $sortDirection = request('direction') === 'desc' ? 'desc' : 'asc';

        $perPage = min((int) request('per_page', 15), 100);

        $paginator = $query
            ->orderBy($sortField, $sortDirection)
            ->orderBy('name', 'asc')
            ->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            ServiceCategoryResource::collection($paginator->items()),
            'Service categories retrieved successfully'
        );
    }

    /**
     * Create a new category.
     * Accepts multipart/form-data so the icon image can be uploaded.
     */
    public function store(StoreServiceCategoryRequest $request): JsonResponse
    {
        $data = $request->validated();

        // Handle icon image upload
        if ($request->hasFile('icon')) {
            $data['icon'] = $request->file('icon')->store('service-categories', 'public');
        } else {
            unset($data['icon']); // keep null if not provided
        }

        $category = ServiceCategory::create($data);

        return $this->sendResponse(
            new ServiceCategoryResource($category),
            'Service category created successfully',
            201
        );
    }

    /**
     * Show a single category.
     */
    public function show(ServiceCategory $serviceCategory): JsonResponse
    {
        return $this->sendResponse(
            new ServiceCategoryResource($serviceCategory),
            'Service category retrieved successfully'
        );
    }

    /**
     * Update a category.
     * Uses POST + _method=PUT (multipart/form-data doesn't work with PUT).
     */
    public function update(UpdateServiceCategoryRequest $request, ServiceCategory $serviceCategory): JsonResponse
    {
        $data = $request->validated();

        // Handle icon replacement
        if ($request->hasFile('icon')) {
            // Delete old icon if it exists
            if ($serviceCategory->icon) {
                Storage::disk('public')->delete($serviceCategory->icon);
            }
            $data['icon'] = $request->file('icon')->store('service-categories', 'public');
        }

        // Handle explicit icon removal (remove_icon=1 with no new file)
        if ($request->boolean('remove_icon') && !$request->hasFile('icon')) {
            if ($serviceCategory->icon) {
                Storage::disk('public')->delete($serviceCategory->icon);
            }
            $data['icon'] = null;
        }

        // Remove helper field before saving
        unset($data['remove_icon']);

        $serviceCategory->update($data);

        return $this->sendResponse(
            new ServiceCategoryResource($serviceCategory),
            'Service category updated successfully'
        );
    }

    /**
     * Soft-delete a category and cascade soft-delete to all its services.
     *
     * DB-level cascadeOnDelete only fires on hard deletes.
     * For soft deletes we must manually cascade to keep data consistent —
     * a service must never be left pointing at a deleted category.
     */
    public function destroy(ServiceCategory $serviceCategory): JsonResponse
    {
        // Clean up icon file on delete
        if ($serviceCategory->icon) {
            Storage::disk('public')->delete($serviceCategory->icon);
        }

        // Cascade soft-delete to all services in this category.
        // Each service's own deleted() hook will handle its slug collision fix.
        $serviceCategory->services()->each(function ($service) {
            $service->delete();
        });

        $serviceCategory->delete();

        return $this->sendResponse(
            null,
            'Service category deleted successfully'
        );
    }
}
