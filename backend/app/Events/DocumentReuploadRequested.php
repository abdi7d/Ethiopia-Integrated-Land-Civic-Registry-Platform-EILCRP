<?php

namespace App\Events;

use App\Models\ApplicationDocument;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class DocumentReuploadRequested
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly ApplicationDocument $document
    ) {}
}
