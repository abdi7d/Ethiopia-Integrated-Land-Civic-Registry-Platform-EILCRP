<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceStep\ReorderStepsRequest;
use App\Http\Requests\Admin\ServiceStep\StoreServiceStepRequest;
use App\Http\Requests\Admin\ServiceStep\UpdateServiceStepRequest;
use App\Http\Resources\ServiceStepResource;
use App\Models\Service;
use App\Models\ServiceStep;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class ServiceStepController extends Controller
{
    use ApiResponse;

    /**
     * List all steps for a service, ordered by step_order.
     * Each step includes its attached documents with pivot data.
     */
    public function index(Service $service): JsonResponse
    {
        $steps = $service->steps()->with('documents')->get();

        return $this->sendResponse(
            ServiceStepResource::collection($steps),
            'Steps retrieved successfully'
        );
    }

    /**
     * Add a new step to a service.
     *
     * If step_order is not provided, the step is appended at the end.
     * If step_order is provided and conflicts, existing steps are shifted down.
     */
    public function store(StoreServiceStepRequest $request, Service $service): JsonResponse
    {
        $data = $request->validated();
        $data['service_id'] = $service->id;

        // Auto-assign step_order if not provided
        if (empty($data['step_order'])) {
            $maxOrder           = $service->steps()->max('step_order') ?? 0;
            $data['step_order'] = $maxOrder + 1;
        } else {
            // Shift existing steps down to make room — raw update to avoid orderBy conflict
            DB::table('service_steps')
                ->where('service_id', $service->id)
                ->where('step_order', '>=', $data['step_order'])
                ->increment('step_order');
        }

        $step = ServiceStep::create($data);
        $step->load('documents');

        return $this->sendResponse(
            new ServiceStepResource($step),
            'Step added successfully',
            201
        );
    }

    /**
     * Show a single step with its documents.
     */
    public function show(Service $service, ServiceStep $step): JsonResponse
    {
        $this->authorizeStep($service, $step);

        $step->load('documents');

        return $this->sendResponse(
            new ServiceStepResource($step),
            'Step retrieved successfully'
        );
    }

    /**
     * Update a step's fields.
     * Document management is handled by StepDocumentController.
     */
    public function update(UpdateServiceStepRequest $request, Service $service, ServiceStep $step): JsonResponse
    {
        $this->authorizeStep($service, $step);

        $data = $request->validated();

        // If step_order is changing, shift other steps to avoid conflicts
        if (isset($data['step_order']) && $data['step_order'] !== $step->step_order) {
            $this->reorderOnMove($service, $step, $data['step_order']);
        }

        $step->update($data);
        $step->load('documents');

        return $this->sendResponse(
            new ServiceStepResource($step),
            'Step updated successfully'
        );
    }

    /**
     * Delete a step and re-sequence remaining steps.
     */
    public function destroy(Service $service, ServiceStep $step): JsonResponse
    {
        $this->authorizeStep($service, $step);

        $deletedOrder = $step->step_order;
        $step->delete();

        // Close the gap — shift steps above the deleted one down
        DB::table('service_steps')
            ->where('service_id', $service->id)
            ->where('step_order', '>', $deletedOrder)
            ->decrement('step_order');

        return $this->sendResponse(
            null,
            'Step deleted successfully'
        );
    }

    /**
     * Bulk reorder steps.
     * Accepts: [{ id: 1, step_order: 2 }, { id: 2, step_order: 1 }, ...]
     *
     * Uses raw DB updates (not the Eloquent relation) to bypass the
     * relation's orderBy clause which causes InnoDB to evaluate the
     * unique constraint row-by-row and fail on swaps.
     *
     * Two-pass strategy:
     *   Pass 1 — set all target steps to a high temp offset (10000+)
     *   Pass 2 — set the real target values
     */
    public function reorder(ReorderStepsRequest $request, Service $service): JsonResponse
    {
        $steps = $request->validated()['steps'];

        DB::transaction(function () use ($steps, $service) {
            // Pass 1: move to temp offset using raw table update (no orderBy)
            foreach ($steps as $item) {
                DB::table('service_steps')
                    ->where('id', $item['id'])
                    ->where('service_id', $service->id)
                    ->update(['step_order' => $item['step_order'] + 10000]);
            }

            // Pass 2: set real values — no conflicts since all are at 10000+
            foreach ($steps as $item) {
                DB::table('service_steps')
                    ->where('id', $item['id'])
                    ->where('service_id', $service->id)
                    ->update(['step_order' => $item['step_order']]);
            }
        });

        $updated = $service->steps()->with('documents')->get();

        return $this->sendResponse(
            ServiceStepResource::collection($updated),
            'Steps reordered successfully'
        );
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Ensure the step belongs to the given service.
     */
    protected function authorizeStep(Service $service, ServiceStep $step): void
    {
        if ($step->service_id !== $service->id) {
            abort(404, 'Step not found for this service.');
        }
    }

    /**
     * When moving a step to a new position, shift other steps to avoid conflicts.
     * Uses raw DB table updates to bypass the relation's orderBy clause.
     */
    protected function reorderOnMove(Service $service, ServiceStep $movingStep, int $newOrder): void
    {
        $oldOrder = $movingStep->step_order;

        if ($newOrder < $oldOrder) {
            // Moving up — shift steps between new and old positions down by 1
            DB::table('service_steps')
                ->where('service_id', $service->id)
                ->where('id', '!=', $movingStep->id)
                ->whereBetween('step_order', [$newOrder, $oldOrder - 1])
                ->increment('step_order');
        } else {
            // Moving down — shift steps between old and new positions up by 1
            DB::table('service_steps')
                ->where('service_id', $service->id)
                ->where('id', '!=', $movingStep->id)
                ->whereBetween('step_order', [$oldOrder + 1, $newOrder])
                ->decrement('step_order');
        }
    }
}
