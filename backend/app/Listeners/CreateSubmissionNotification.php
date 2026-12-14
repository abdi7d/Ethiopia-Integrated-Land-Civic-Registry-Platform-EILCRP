<?php

namespace App\Listeners;

use App\Events\ApplicationSubmitted;
use App\Models\ApplicationNotification;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Queued listener — does not block the HTTP response.
 * Writes an in-app notification confirming the submission.
 * (The service already writes one synchronously; this listener
 *  can be used for additional channels like email/SMS in future.)
 */
class CreateSubmissionNotification implements ShouldQueue
{
    public string $queue = 'notifications';

    public function handle(ApplicationSubmitted $event): void
    {
        $application = $event->application;

        // Guard: avoid duplicate if the service already created one
        $exists = ApplicationNotification::where('application_id', $application->id)
            ->where('event_type', 'application_submitted')
            ->where('channel', 'in_app')
            ->exists();

        if ($exists) {
            return;
        }

        ApplicationNotification::create([
            'application_id' => $application->id,
            'user_id'        => $application->user_id,
            'channel'        => 'in_app',
            'event_type'     => 'application_submitted',
            'message'        => "Your application {$application->reference_no} has been received and is being processed.",
            'is_sent'        => false,
        ]);
    }
}
