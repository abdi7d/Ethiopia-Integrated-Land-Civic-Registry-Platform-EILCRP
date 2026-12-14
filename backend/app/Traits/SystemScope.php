<?php

namespace App\Traits;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Models\SystemSetting;
use Illuminate\Database\Eloquent\Builder;

trait SystemScope
{
    /**
     * Boot the trait.
     */
    protected static function bootSystemScope(): void
    {
        static::addGlobalScope('system_scope', function (Builder $builder) {
            // Global recursion guard using config() (request-scoped)
            if (config('system_scope.is_applying')) {
                return;
            }

            config(['system_scope.is_applying' => true]);

            try {
                $model = new static;
                $table = $model->getTable();

                // 1. Bypass for User model if not logged in (allows login)
                if ($model instanceof \App\Models\User && !auth()->check()) {
                    return;
                }

                // 2. Resolve scope via JurisdictionRegistryClient contract
                if (!app()->bound(JurisdictionRegistryClient::class)) {
                    return;
                }

                $client = app(JurisdictionRegistryClient::class);

                // 3. Load the System Root Public UUID — request-scoped via config()
                $rootPublicId = config('system_scope.root_public_id');
                if ($rootPublicId === null) {
                    $rootPublicId = SystemSetting::get('system_root_jurisdiction_public_id', false);
                    config(['system_scope.root_public_id' => $rootPublicId ?: false]);
                }

                if (!$rootPublicId) {
                    return;
                }

                // 4. Retrieve descendant public IDs via the Registry Client interface
                $rootPublicIds = config('system_scope.root_public_ids');
                if ($rootPublicIds === null) {
                    $rootPublicIds = $client->getDescendantPublicIds($rootPublicId);
                    config(['system_scope.root_public_ids' => $rootPublicIds]);
                }

                if (empty($rootPublicIds)) {
                    return;
                }

                // 5. Determine scope column for this table
                $scopeColumn = static::resolveScopeColumn($table);

                if ($scopeColumn === 'jurisdiction_public_id') {
                    $builder->whereIn("{$table}.jurisdiction_public_id", $rootPublicIds);
                } elseif ($scopeColumn === 'property_id') {
                    $builder->whereHas('property', function ($q) use ($rootPublicIds) {
                        $q->whereIn('jurisdiction_public_id', $rootPublicIds);
                    });
                }
            } finally {
                config(['system_scope.is_applying' => false]);
            }
        });
    }

    /**
     * Determine which FK column to use for jurisdiction scoping.
     * Result is cached per table in a static array — schema metadata
     * never changes during a PHP process, so static is safe here.
     */
    private static function resolveScopeColumn(string $table): ?string
    {
        static $cache = [];

        if (!array_key_exists($table, $cache)) {
            if (\Schema::hasColumn($table, 'jurisdiction_public_id')) {
                $cache[$table] = 'jurisdiction_public_id';
            } elseif (\Schema::hasColumn($table, 'jurisdiction_id')) {
                $cache[$table] = 'jurisdiction_id';
            } elseif (\Schema::hasColumn($table, 'property_id')) {
                $cache[$table] = 'property_id';
            } else {
                $cache[$table] = null;
            }
        }

        return $cache[$table];
    }
}
