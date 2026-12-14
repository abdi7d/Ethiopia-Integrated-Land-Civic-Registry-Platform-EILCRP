<?php

namespace App\Services;

use App\Enums\ApplicationStepStatus;
use App\Enums\DocumentReviewStatus;
use App\Events\DocumentReuploadRequested;
use App\Events\DocumentReviewed;
use App\Models\ApplicationDocument;
use App\Models\ApplicationNotification;
use App\Models\ApplicationStep;
use App\Models\User;

class DocumentReviewService
{
    /**
     * Record an officer's review decision on an application document.
     *
     * After saving the decision, checks whether all required documents on the
     * same step are now accepted — if so, marks the step as completed.
     */
    public function review(
        ApplicationDocument $document,
        DocumentReviewStatus $status,
        User $reviewer,
        ?string $rejectionReason = null,
        ?string $reviewNote = null
    ): ApplicationDocument {
        // ── Update the document record ────────────────────────────────────────
        $document->update([
            'review_status'    => $status,
            'reviewed_by'      => $reviewer->id,
            'reviewed_at'      => now(),
            'rejection_reason' => $rejectionReason,
            'review_note'      => $reviewNote,
        ]);

        // ── Notify citizen when re-upload is required ─────────────────────────
        if ($status === DocumentReviewStatus::RequiresReupload) {
            $application = $document->application;

            ApplicationNotification::create([
                'application_id' => $application->id,
                'user_id'        => $application->user_id,
                'channel'        => 'in_app',
                'event_type'     => 'document_reupload_required',
                'message'        => "A document on your application {$application->reference_no} requires re-upload. Reason: " . ($rejectionReason ?? 'Please check the document requirements.'),
                'is_sent'        => false,
            ]);

            event(new DocumentReuploadRequested($document));
        }

        // ── Fire review event ─────────────────────────────────────────────────
        event(new DocumentReviewed($document, $status));

        // ── Check if all required docs on this step are now accepted ──────────
        if ($status === DocumentReviewStatus::Accepted && $document->application_step_id !== null) {
            $this->checkAndCompleteStep($document->applicationStep);
        }

        return $document->fresh(['document', 'reviewedBy']);
    }

    /**
     * Mark the step as completed if all required documents are accepted.
     *
     * A step is considered complete when every document attached to it
     * (from the step_documents pivot where is_required = true) has been
     * accepted. Optional documents do not block completion.
     */
    private function checkAndCompleteStep(ApplicationStep $step): void
    {
        if ($step->status === ApplicationStepStatus::Completed) {
            return; // Already completed
        }

        // Load the service step with its required documents
        $step->load(['serviceStep.documents', 'documents']);

        $requiredDocumentIds = $step->serviceStep->documents
            ->filter(fn ($doc) => $doc->pivot->is_required)
            ->pluck('id');

        if ($requiredDocumentIds->isEmpty()) {
            // No required documents — mark complete immediately
            $this->markStepCompleted($step);
            return;
        }

        // Check that every required document has been accepted
        $acceptedDocumentIds = $step->documents
            ->filter(fn ($doc) => $doc->review_status === DocumentReviewStatus::Accepted)
            ->pluck('document_id');

        $allAccepted = $requiredDocumentIds->every(
            fn ($docId) => $acceptedDocumentIds->contains($docId)
        );

        if ($allAccepted) {
            $this->markStepCompleted($step);
        }
    }

    private function markStepCompleted(ApplicationStep $step): void
    {
        $step->update([
            'status'       => ApplicationStepStatus::Completed,
            'completed_at' => now(),
        ]);

        // Advance current_step_id to the next pending step
        $this->advanceCurrentStep($step);
    }

    /**
     * After a step is completed, find the next pending step and set it as current.
     * If no more steps remain, leave current_step_id pointing to the last step.
     */
    private function advanceCurrentStep(ApplicationStep $step): void
    {
        $application = $step->application;
        if (! $application) {
            return;
        }

        // Find the next step that is still pending or in_progress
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
