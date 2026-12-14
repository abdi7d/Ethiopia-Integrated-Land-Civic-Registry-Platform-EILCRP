<?php

namespace App\Enums;

enum ApplicationStatus: string
{
    case Draft           = 'draft';
    case Submitted       = 'submitted';
    case InProgress      = 'in_progress';
    case AwaitingCitizen = 'awaiting_citizen';
    case UnderReview     = 'under_review';
    case Approved        = 'approved';
    case Rejected        = 'rejected';
    case Cancelled       = 'cancelled';
    case Closed          = 'closed';

    /**
     * Human-readable label for display in UI and notifications.
     */
    public function label(): string
    {
        return match($this) {
            self::Draft           => 'Draft',
            self::Submitted       => 'Submitted',
            self::InProgress      => 'In Progress',
            self::AwaitingCitizen => 'Awaiting Citizen',
            self::UnderReview     => 'Under Review',
            self::Approved        => 'Approved',
            self::Rejected        => 'Rejected',
            self::Cancelled       => 'Cancelled',
            self::Closed          => 'Closed',
        };
    }

    /**
     * Terminal states cannot transition to any other status.
     * approved, rejected, cancelled, and closed are all terminal.
     */
    public function isTerminal(): bool
    {
        return in_array($this, [
            self::Approved,
            self::Rejected,
            self::Cancelled,
            self::Closed,
        ], true);
    }

    /**
     * True when the citizen must take action to unblock the application.
     */
    public function isCitizenActionable(): bool
    {
        return $this === self::AwaitingCitizen;
    }

    /**
     * Returns the list of statuses this status may legally transition to.
     * This is the single source of truth for the state machine.
     *
     * @return ApplicationStatus[]
     */
    public function allowedTransitions(): array
    {
        return match($this) {
            self::Draft           => [self::Submitted, self::Cancelled],
            self::Submitted       => [self::InProgress, self::Cancelled],
            self::InProgress      => [
                self::AwaitingCitizen,
                self::UnderReview,
                self::Approved,
                self::Rejected,
                self::Cancelled,
            ],
            self::AwaitingCitizen => [self::InProgress, self::Cancelled],
            self::UnderReview     => [self::Approved, self::Rejected, self::AwaitingCitizen],
            self::Approved        => [self::Closed],
            self::Rejected        => [self::Closed],
            // Terminal — no transitions out
            self::Cancelled       => [],
            self::Closed          => [],
        };
    }

    /**
     * Check whether a transition to the given status is allowed.
     */
    public function canTransitionTo(self $target): bool
    {
        return in_array($target, $this->allowedTransitions(), true);
    }
}
