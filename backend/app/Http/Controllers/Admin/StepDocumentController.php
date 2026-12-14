<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StepDocument\AttachDocumentRequest;
use App\Http\Requests\Admin\StepDocument\UpdateStepDocumentRequest;
use App\Http\Resources\StepDocumentResource;
use App\Models\Document;
use App\Models\Service;
use App\Models\ServiceStep;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class StepDocumentController extends Controller
{
    use ApiResponse;

    /**
     * Attach a document to a step with optional per-step overrides.
     *
     * Called from the wizard when the admin selects a document from the
     * search-or-create component and confirms the requirement settings.
     */
    public function attach(AttachDocumentRequest $request, Service $service, ServiceStep $step): JsonResponse
    {
        $this->authorizeStep($service, $step);

        $data        = $request->validated();
        $documentId  = $data['document_id'];

        // Prevent duplicate attachment
        if ($step->documents()->where('document_id', $documentId)->exists()) {
            return $this->sendError(
                'This document is already attached to this step.',
                [],
                422
            );
        }

        $step->documents()->attach($documentId, [
            'is_required'        => $data['is_required']        ?? true,
            'max_file_size_kb'   => $data['max_file_size_kb']   ?? null,
            'allowed_file_types' => isset($data['allowed_file_types'])
                ? json_encode($data['allowed_file_types'])
                : null,
        ]);

        // Return the document with its pivot data
        $document = $step->documents()->where('document_id', $documentId)->first();

        return $this->sendResponse(
            new StepDocumentResource($document),
            'Document attached to step successfully',
            201
        );
    }

    /**
     * Update the per-step pivot settings for an attached document.
     *
     * Used when the admin changes is_required, size limit, or file types
     * for a document that's already on a step.
     */
    public function update(UpdateStepDocumentRequest $request, Service $service, ServiceStep $step, Document $document): JsonResponse
    {
        $this->authorizeStep($service, $step);

        // Ensure the document is actually attached to this step
        if (!$step->documents()->where('document_id', $document->id)->exists()) {
            return $this->sendError('This document is not attached to this step.', [], 404);
        }

        $data = $request->validated();

        $pivotData = array_filter([
            'is_required'        => $data['is_required']        ?? null,
            'max_file_size_kb'   => $data['max_file_size_kb']   ?? null,
            'allowed_file_types' => isset($data['allowed_file_types'])
                ? json_encode($data['allowed_file_types'])
                : null,
        ], fn ($v) => $v !== null);

        $step->documents()->updateExistingPivot($document->id, $pivotData);

        // Return updated document with pivot
        $updated = $step->documents()->where('document_id', $document->id)->first();

        return $this->sendResponse(
            new StepDocumentResource($updated),
            'Step document updated successfully'
        );
    }

    /**
     * Detach a document from a step.
     *
     * Used when the admin removes a document from a step in the wizard.
     */
    public function detach(Service $service, ServiceStep $step, Document $document): JsonResponse
    {
        $this->authorizeStep($service, $step);

        if (!$step->documents()->where('document_id', $document->id)->exists()) {
            return $this->sendError('This document is not attached to this step.', [], 404);
        }

        $step->documents()->detach($document->id);

        return $this->sendResponse(
            null,
            'Document removed from step successfully'
        );
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    protected function authorizeStep(Service $service, ServiceStep $step): void
    {
        if ($step->service_id !== $service->id) {
            abort(404, 'Step not found for this service.');
        }
    }
}
