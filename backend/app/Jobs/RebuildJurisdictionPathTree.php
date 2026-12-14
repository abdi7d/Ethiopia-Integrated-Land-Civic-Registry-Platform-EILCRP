<?php

namespace App\Jobs;

use App\Models\Jurisdiction;
use App\Services\JurisdictionPathCascadeService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class RebuildJurisdictionPathTree implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $timeout = 600;

    public function __construct(public int $jurisdictionId) {}

    public function handle(JurisdictionPathCascadeService $cascade): void
    {
        $jurisdiction = Jurisdiction::withoutGlobalScopes()->find($this->jurisdictionId);

        if (! $jurisdiction) {
            return;
        }

        $cascade->cascadeFrom($jurisdiction);
    }
}
