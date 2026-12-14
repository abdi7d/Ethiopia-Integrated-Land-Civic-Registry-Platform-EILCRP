<?php

namespace App\Http\Controllers\PublicAPI;

use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ServiceController extends Controller
{
    use ApiResponse;

    /**
     * List active services with optional filtering and pagination.
     *
     * Query params:
     *   ?category_id=1   — filter by category
     *   ?search=land     — filter by name (LIKE)
     *   ?page=1          — page number (default: 1)
     *   ?per_page=12     — items per page (default: 12, max: 48)
     */
    public function index(): JsonResponse
    {
        $query = Service::where('is_active', true)->with('category');

        if ($categoryId = request('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($search = request('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('summary', 'like', '%' . $search . '%');
            });
        }

        $perPage   = min((int) request('per_page', 12), 48);
        $paginator = $query->orderBy('name', 'asc')->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            ServiceResource::collection($paginator->items()),
            'Public services retrieved successfully'
        );
    }

    /**
     * Show a single active service with its steps.
     */
    public function show(Service $service): JsonResponse
    {
        // Prevent accessing inactive services via direct URL
        if (!$service->is_active) {
            return $this->sendError('Service not found or inactive', 404);
        }

        // Load the relations needed for the detail page with complete data
        $service->load([
            'category',
            'steps' => function($query) {
                $query->orderBy('step_order', 'asc');
            },
            'steps.documents' => function($query) {
                $query->where('is_active', true);
            }
        ]);

        return $this->sendResponse(
            new ServiceResource($service),
            'Public service retrieved successfully'
        );
    }
}
