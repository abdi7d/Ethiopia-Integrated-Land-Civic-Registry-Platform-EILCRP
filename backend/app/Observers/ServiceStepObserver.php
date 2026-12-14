<?php

namespace App\Observers;

use App\Models\ServiceStep;
use Illuminate\Support\Facades\Cache;

class ServiceStepObserver
{
    public function saved(ServiceStep $step): void
    {
        $this->clearCache($step);
    }

    public function deleted(ServiceStep $step): void
    {
        $this->clearCache($step);
    }

    protected function clearCache(ServiceStep $step): void
    {
        Cache::forget("service_steps_{$step->service_id}");
    }
}
