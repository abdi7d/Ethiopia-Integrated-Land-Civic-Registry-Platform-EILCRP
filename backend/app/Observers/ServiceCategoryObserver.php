<?php

namespace App\Observers;

use App\Models\ServiceCategory;
use Illuminate\Support\Facades\Cache;

class ServiceCategoryObserver
{
    /**
     * Handle the ServiceCategory "saved" event (covers created and updated).
     */
    public function saved(ServiceCategory $serviceCategory): void
    {
        $this->clearCache();
    }

    /**
     * Handle the ServiceCategory "deleted" event.
     */
    public function deleted(ServiceCategory $serviceCategory): void
    {
        $this->clearCache();
    }

    /**
     * Handle the ServiceCategory "restored" event.
     */
    public function restored(ServiceCategory $serviceCategory): void
    {
        $this->clearCache();
    }

    /**
     * Elite Rule: Centralized cache invalidation.
     */
    protected function clearCache(): void
    {
        Cache::forget('service_categories_index');
    }
}
