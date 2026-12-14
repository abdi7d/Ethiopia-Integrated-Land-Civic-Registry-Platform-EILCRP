<?php

namespace App\Events;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ApplicationStatusChanged
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly Application $application,
        public readonly ApplicationStatus $oldStatus,
        public readonly ApplicationStatus $newStatus
    ) {}
}
