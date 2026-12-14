<?php

namespace App\Enums;

enum PropertyStatus: string
{
    case Draft               = 'draft';
    case Pending             = 'pending';
    case Active              = 'active';
    case UnderConstruction   = 'under_construction';
    case Vacant              = 'vacant';
    case Demolished          = 'demolished';
    case Disputed            = 'disputed';

    /**
     * Human-readable label for UI display.
     */
    public function label(): string
    {
        return match($this) {
            self::Draft             => 'Draft (Awaiting ID)',
            self::Pending           => 'Pending Verification',
            self::Active            => 'Active',
            self::UnderConstruction => 'Under Construction',
            self::Vacant            => 'Vacant',
            self::Demolished        => 'Demolished',
            self::Disputed          => 'Disputed',
        };
    }

    /**
     * Terminal statuses — a demolished property cannot be reactivated.
     */
    public function isTerminal(): bool
    {
        return $this === self::Demolished;
    }

    /**
     * Returns the list of statuses this status may legally transition to.
     * Single source of truth for the property status state machine.
     *
     * @return PropertyStatus[]
     */
    public function allowedTransitions(): array
    {
        return match($this) {
            self::Draft             => [self::Pending, self::Active, self::Demolished],
            self::Pending           => [self::Draft, self::Active, self::UnderConstruction, self::Disputed],
            self::Active            => [self::Vacant, self::Disputed, self::Demolished],
            self::UnderConstruction => [self::Active, self::Disputed],
            self::Vacant            => [self::Active, self::Disputed, self::Demolished],
            self::Disputed          => [self::Active, self::Demolished],
            self::Demolished        => [], // terminal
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
