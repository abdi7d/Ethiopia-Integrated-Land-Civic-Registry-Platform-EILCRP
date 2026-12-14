<?php

namespace App\Listeners;

use App\Events\DocumentReuploadRequested;
use App\Models\ApplicationNotification;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Queued listener — notifies the citizen that a document re-upload is required.
 */
class CreateReuploadNotification implements ShouldQueue
{
    public string $queue = 'notifications';

    public function handle(DocumentReuploadRequested $event): void
    {
        $document    = $event->document;
        $application = $document->application;

        if (! $application) {
            return;
        }

        // Guard: the service already creates a synchronous notification.
        // This listener is the hook point for future email/SMS dispatch.
    }
}
