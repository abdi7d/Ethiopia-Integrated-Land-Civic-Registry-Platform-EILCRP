<?php

namespace App\Services;

use App\Enums\ApplicationStatus;
use App\Events\ApplicationStatusChanged;
use App\Exceptions\InvalidStatusTransitionException;
use App\Models\Application;
use App\Models\ApplicationNotification;
use App\Models\ApplicationStatusLog;
use App\Models\User;
use Illuminate\Http\Request;

class ApplicationStatusTransitionService
{
    /**
     * Transition an application to a new status.
     *
     * Enforces the state machine, writes an immutable status log entry,
     * creates in-app notifications, and fires the ApplicationStatusChanged event.
     *
     * @throws InvalidStatusTransitionException if the transition is not allowed
     */
    public function transition(
        Application $application,
        ApplicationStatus $newStatus,
        User $actor,
        ?string $note = null,
        ?string $rejectionReason = null,
        ?Request $request = null
    ): Application {
        $currentStatus = $application->status;

        // ── Validate the transition ───────────────────────────────────────────
        if (! $currentStatus->canTransitionTo($newStatus)) {
            throw new InvalidStatusTransitionException($currentStatus, $newStatus);
        }

        // ── Update application fields ─────────────────────────────────────────
        $updates = ['status' => $newStatus];

        if (in_array($newStatus, [ApplicationStatus::Approved, ApplicationStatus::Rejected], true)) {
            $updates['decided_at'] = now();
        }

        if ($newStatus === ApplicationStatus::Closed) {
            $updates['closed_at'] = now();
            $updates['closed_by'] = $actor->id;
        }

        if ($rejectionReason !== null) {
            $updates['rejection_reason'] = $rejectionReason;
        }

        $application->update($updates);

        // ── Write immutable status log ────────────────────────────────────────
        ApplicationStatusLog::create([
            'application_id' => $application->id,
            'changed_by'     => $actor->id,
            'old_status'     => $currentStatus->value,
            'new_status'     => $newStatus->value,
            'note'           => $note,
            'ip_address'     => $request?->ip(),
            'user_agent'     => $request?->userAgent(),
            'created_at'     => now(),
        ]);

        // ── Notify citizen ────────────────────────────────────────────────────
        ApplicationNotification::create([
            'application_id' => $application->id,
            'user_id'        => $application->user_id,
            'channel'        => 'in_app',
            'event_type'     => 'status_changed',
            'message'        => $this->buildCitizenMessage($application, $currentStatus, $newStatus),
            'is_sent'        => false,
        ]);

        // ── Notify assigned officer on final decisions ────────────────────────
        if (
            in_array($newStatus, [ApplicationStatus::Approved, ApplicationStatus::Rejected], true)
            && $application->assigned_to !== null
        ) {
            ApplicationNotification::create([
                'application_id' => $application->id,
                'user_id'        => $application->assigned_to,
                'channel'        => 'in_app',
                'event_type'     => 'application_decided',
                'message'        => "Application {$application->reference_no} has been {$newStatus->label()}.",
                'is_sent'        => false,
            ]);
        }

        // ── Fire event (listeners are queued — non-blocking) ──────────────────
        event(new ApplicationStatusChanged($application, $currentStatus, $newStatus));

        return $application->fresh();
    }

    private function buildCitizenMessage(
        Application $application,
        ApplicationStatus $from,
        ApplicationStatus $to
    ): string {
        return match($to) {
            ApplicationStatus::InProgress      => "Your application {$application->reference_no} is now being processed.",
            ApplicationStatus::AwaitingCitizen => "Action required on your application {$application->reference_no}. Please check your documents.",
            ApplicationStatus::UnderReview     => "Your application {$application->reference_no} is under review.",
            ApplicationStatus::Approved        => "Congratulations! Your application {$application->reference_no} has been approved.",
            ApplicationStatus::Rejected        => "Your application {$application->reference_no} has been rejected. Please check the rejection reason.",
            ApplicationStatus::Cancelled       => "Your application {$application->reference_no} has been cancelled.",
            ApplicationStatus::Closed          => "Your application {$application->reference_no} has been closed.",
            default                            => "Your application {$application->reference_no} status has been updated to: {$to->label()}.",
        };
    }
}
