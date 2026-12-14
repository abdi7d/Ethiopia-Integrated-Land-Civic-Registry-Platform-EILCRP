<?php

namespace App\Providers;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Services\Jurisdiction\InternalJurisdictionRegistryClient;
use App\Services\SpatialService;
use Illuminate\Support\ServiceProvider;

class JurisdictionRegistryServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(JurisdictionRegistryClient::class, function ($app) {
            return new InternalJurisdictionRegistryClient(
                $app->make(SpatialService::class),
                $app->make(\App\Services\Jurisdiction\JurisdictionSpatialLineResolver::class)
            );
        });
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
