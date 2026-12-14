<?php

namespace App\Http\Controllers\PublicAPI;

use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceCategoryResource;
use App\Models\ServiceCategory;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ServiceCategoryController extends Controller
{
    use ApiResponse;

    /**
     * List only active service categories for public display.
     * Includes the count of active services per category.
     */
    public function index(): JsonResponse
    {
        $categories = ServiceCategory::where('is_active', true)
            ->withCount(['services' => function ($query) {
                $query->where('is_active', true);
            }])
            ->orderBy('sort_order', 'asc')
            ->orderBy('name', 'asc')
            ->get();

        return $this->sendResponse(
            ServiceCategoryResource::collection($categories),
            'Public categories retrieved successfully'
        );
    }
}
