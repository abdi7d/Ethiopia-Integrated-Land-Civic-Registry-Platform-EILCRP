<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ApplicationStepStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Application\UpdateApplicationStepRequest;
use App\Http\Resources\AdminApplicationStepResource;
use App\Models\ApplicationStep;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;

class ApplicationStepController extends Controller
{
    use ApiResponse;

    /**
     * Manually override a step's status.
     * Validates the new status is a valid ApplicationStepStatus value.
     */
    public function update(UpdateApplicationStepRequest $request, ApplicationStep $step): JsonResponse
    {
        // Load application for authorization check
        $step->load('application');
        $this->authorize('transition', $step->application);

        $validated = $request->validated();
        $newStatus = ApplicationStepStatus::from($validated['status']);

        // Enforce the step state machine — only allow transitions defined in allowedTransitions()
        if (! $step->status->canTransitionTo($newStatus)) {
            return $this->sendError(
                "Cannot transition step from '{$step->status->label()}' to '{$newStatus->label()}'.",
                [],
                422
            );
        }
        $updates   = ['status' => $newStatus];

        if (isset($validated['officer_note'])) {
            $updates['officer_note'] = $validated['officer_note'];
        }

        // Set completed_at and completed_by when marking as completed
        if ($newStatus === ApplicationStepStatus::Completed) {
            $updates['completed_at'] = now();
            $updates['completed_by'] = $request->user()->id;
        }

        // Clear completion data when moving back to an active state
        if (in_array($newStatus, [ApplicationStepStatus::Pending, ApplicationStepStatus::InProgress, ApplicationStepStatus::AwaitingCitizen], true)) {
            $updates['completed_at'] = null;
            $updates['completed_by'] = null;
        }

        $step->update($updates);

        // Advance current_step_id if this step was just completed
        if ($newStatus === ApplicationStepStatus::Completed) {
            $this->advanceCurrentStep($step);
        }

        $step->load(['serviceStep.documents', 'documents.document', 'documents.reviewedBy', 'completedBy']);

        return $this->sendResponse(
            new AdminApplicationStepResource($step),
            'Step updated successfully.'
        );
    }

    /**
     * After a step is completed, advance current_step_id to the next pending step.
     */
    private function advanceCurrentStep(ApplicationStep $step): void
    {
        $application = $step->application;
        if (! $application) {
            return;
        }

        $nextStep = ApplicationStep::where('application_id', $application->id)
            ->whereIn('status', [
                ApplicationStepStatus::Pending->value,
                ApplicationStepStatus::InProgress->value,
                ApplicationStepStatus::AwaitingCitizen->value,
            ])
            ->join('service_steps', 'application_steps.service_step_id', '=', 'service_steps.id')
            ->orderBy('service_steps.step_order')
            ->select('application_steps.*')
            ->first();

        if ($nextStep) {
            $application->update(['current_step_id' => $nextStep->service_step_id]);
        }
    }
}
