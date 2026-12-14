<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyDynamicDataHistoryResource;
use App\Models\Property;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class PropertyDynamicDataHistoryController extends Controller
{
    use ApiResponse;

    /**
     * GET /admin/properties/{property}/dynamic-data-history
     *
     * Returns paginated dynamic data change history for a property.
     */
    public function index(Property $property): JsonResponse
    {
        $perPage   = min((int) request('per_page', 15), 100);
        $paginator = $property->dynamicDataHistories()
            ->with('changedBy')
            ->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            PropertyDynamicDataHistoryResource::collection($paginator->items()),
            'Dynamic data history retrieved successfully'
        );
    }
}
