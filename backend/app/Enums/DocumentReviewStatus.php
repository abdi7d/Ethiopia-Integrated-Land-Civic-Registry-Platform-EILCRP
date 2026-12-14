<?php

namespace App\Enums;

enum DocumentReviewStatus: string
{
    case Pending          = 'pending';
    case Accepted         = 'accepted';
    case Rejected         = 'rejected';
    case RequiresReupload = 'requires_reupload';

    public function label(): string
    {
        return match($this) {
            self::Pending          => 'Pending Review',
            self::Accepted         => 'Accepted',
            self::Rejected         => 'Rejected',
            self::RequiresReupload => 'Re-upload Required',
        };
    }

    public function requiresCitizenAction(): bool
    {
        return $this === self::RequiresReupload;
    }
}
