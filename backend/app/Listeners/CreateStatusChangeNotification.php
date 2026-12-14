<?php

namespace App\Listeners;

use App\Events\ApplicationStatusChanged;
use App\Models\ApplicationNotification;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Queued listener — writes in-app notifications for status changes.
 * The service already writes synchronous notifications; this listener
 * handles any additional async processing (e.g. email/SMS in future).
 */
class CreateStatusChangeNotification implements ShouldQueue
{
    public string $queue = 'notifications';

    public function handle(ApplicationStatusChanged $event): void
    {
        // Intentionally lightweight — the service handles the primary notification.
        // This listener exists as the hook point for future email/SMS dispatch.
    }
}
