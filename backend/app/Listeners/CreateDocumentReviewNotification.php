<?php

namespace App\Listeners;

use App\Enums\DocumentReviewStatus;
use App\Events\DocumentReviewed;
use App\Models\ApplicationNotification;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Queued listener — notifies the citizen when a document review decision is made.
 */
class CreateDocumentReviewNotification implements ShouldQueue
{
    public string $queue = 'notifications';

    public function handle(DocumentReviewed $event): void
    {
        $document    = $event->document;
        $application = $document->application;

        if (! $application) {
            return;
        }

        $message = match($event->reviewStatus) {
            DocumentReviewStatus::Accepted  => "A document on your application {$application->reference_no} has been accepted.",
            DocumentReviewStatus::Rejected  => "A document on your application {$application->reference_no} has been rejected. Please contact the office.",
            default                         => null,
        };

        if ($message === null) {
            return; // RequiresReupload is handled by CreateReuploadNotification
        }

        ApplicationNotification::create([
            'application_id' => $application->id,
            'user_id'        => $application->user_id,
            'channel'        => 'in_app',
            'event_type'     => 'document_reviewed',
            'message'        => $message,
            'is_sent'        => false,
        ]);
    }
}
