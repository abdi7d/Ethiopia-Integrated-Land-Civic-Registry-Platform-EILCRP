<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Service\StoreServiceRequest;
use App\Http\Requests\Admin\Service\UpdateServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ServiceController extends Controller
{
    use ApiResponse;

    /**
     * List services with search, filter, sort, and pagination.
     *
     * Query params:
     *   ?search=land              — filter by name (LIKE)
     *   ?category_id=1            — filter by category
     *   ?status=active|inactive   — filter by is_active
     *   ?sort=name|created_at|fee — sort field
     *   ?direction=asc|desc       — sort direction
     *   ?with=category,steps      — eager load relations (comma-separated)
     *   ?page=1                   — page number (default: 1)
     *   ?per_page=15              — items per page (default: 15, max: 100)
     */
    public function index(): JsonResponse
    {
        $query = Service::query()->withCount('steps');

        if ($search = request('search')) {
            $query->where('name', 'like', '%' . $search . '%');
        }

        if ($categoryId = request('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($status = request('status')) {
            if ($status === 'active') {
                $query->where('is_active', true);
            } elseif ($status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        $allowed = ['category', 'steps', 'steps.documents'];
        if ($with = request('with')) {
            $relations = array_intersect(
                array_map('trim', explode(',', $with)),
                $allowed
            );
            $query->with($relations);
        }

        $sortField     = in_array(request('sort'), ['name', 'created_at', 'fee', 'days_min'])
            ? request('sort') : 'created_at';
        $sortDirection = request('direction') === 'asc' ? 'asc' : 'desc';

        $perPage   = min((int) request('per_page', 15), 100);
        $paginator = $query->orderBy($sortField, $sortDirection)->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            ServiceResource::collection($paginator->items()),
            'Services retrieved successfully'
        );
    }

    /**
     * Create a new service.
     * The wizard starts here — steps are added separately via ServiceStepController.
     */
    public function store(StoreServiceRequest $request): JsonResponse
    {
        $service = Service::create($request->validated());

        // Load category for the response
        $service->load('category');

        return $this->sendResponse(
            new ServiceResource($service),
            'Service created successfully',
            201
        );
    }

    /**
     * Show a single service with all its steps and their documents.
     * This is the full detail view used by the wizard editor.
     */
    public function show(Service $service): JsonResponse
    {
        $service->load(['category', 'steps.documents']);

        return $this->sendResponse(
            new ServiceResource($service),
            'Service retrieved successfully'
        );
    }

    /**
     * Update a service's core fields.
     * Steps are managed separately via ServiceStepController.
     */
    public function update(UpdateServiceRequest $request, Service $service): JsonResponse
    {
        $service->update($request->validated());
        $service->load('category');

        return $this->sendResponse(
            new ServiceResource($service),
            'Service updated successfully'
        );
    }

    /**
     * Soft-delete a service (cascades to steps and step_documents via DB).
     */
    public function destroy(Service $service): JsonResponse
    {
        $service->delete();

        return $this->sendResponse(
            null,
            'Service deleted successfully'
        );
    }
}
