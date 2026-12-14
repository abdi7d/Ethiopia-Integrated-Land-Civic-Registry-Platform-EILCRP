<?php

namespace App\Enums;

enum ApplicationStepStatus: string
{
    case Pending         = 'pending';
    case InProgress      = 'in_progress';
    case AwaitingCitizen = 'awaiting_citizen';
    case Completed       = 'completed';
    case Rejected        = 'rejected';
    case Skipped         = 'skipped';

    public function label(): string
    {
        return match($this) {
            self::Pending         => 'Pending',
            self::InProgress      => 'In Progress',
            self::AwaitingCitizen => 'Awaiting Citizen',
            self::Completed       => 'Completed',
            self::Rejected        => 'Rejected',
            self::Skipped         => 'Skipped',
        };
    }

    public function isTerminal(): bool
    {
        return in_array($this, [self::Completed, self::Rejected, self::Skipped], true);
    }

    /**
     * Returns the list of statuses this step status may legally transition to.
     * This is the single source of truth for step-level state machine validation.
     *
     * Real-world logic:
     *  - pending      → can be started, skipped (if optional), or completed directly
     *  - in_progress  → can request citizen action, complete, reject, or skip
     *  - awaiting_citizen → citizen has responded, officer resumes or completes
     *  - completed/rejected/skipped → terminal, no further transitions
     *
     * @return ApplicationStepStatus[]
     */
    public function allowedTransitions(): array
    {
        return match($this) {
            self::Pending         => [
                self::InProgress,
                self::AwaitingCitizen,
                self::Completed,
                self::Skipped,
            ],
            self::InProgress      => [
                self::AwaitingCitizen,
                self::Completed,
                self::Rejected,
                self::Skipped,
            ],
            self::AwaitingCitizen => [
                self::InProgress,
                self::Completed,
            ],
            // Terminal states — no transitions out
            self::Completed       => [],
            self::Rejected        => [],
            self::Skipped         => [],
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
