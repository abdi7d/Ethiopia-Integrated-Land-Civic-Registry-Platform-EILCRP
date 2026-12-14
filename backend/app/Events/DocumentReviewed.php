<?php

namespace App\Events;

use App\Enums\DocumentReviewStatus;
use App\Models\ApplicationDocument;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class DocumentReviewed
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly ApplicationDocument $document,
        public readonly DocumentReviewStatus $reviewStatus
    ) {}
}
