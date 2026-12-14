<?php

namespace App\Observers;

use App\Models\Service;
use Illuminate\Support\Facades\Cache;

class ServiceObserver
{
    public function saved(Service $service): void
    {
        $this->clearCache($service);
    }

    public function deleted(Service $service): void
    {
        $this->clearCache($service);
    }

    public function restored(Service $service): void
    {
        $this->clearCache($service);
    }

    protected function clearCache(Service $service): void
    {
        Cache::forget('services_index');
        // Also bust the category-scoped cache if used
        Cache::forget("services_by_category_{$service->category_id}");
    }
}
