<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\Road;

class RoadObserver
{
    public function created(Road $road): void
    {
        AuditLog::record('road.created', $road, null, $road->toArray());

        // Ensure primary jurisdiction row exists in pivot table upon creation
        if ($road->jurisdiction_public_id) {
            $road->syncServedJurisdictions([$road->jurisdiction_public_id], $road->jurisdiction_public_id);
        }
    }

    public function updated(Road $road): void
    {
        AuditLog::record(
            'road.updated',
            $road,
            $road->getOriginal(),
            $road->getChanges()
        );

        // If primary jurisdiction changed, sync pivot table primary row
        if ($road->wasChanged('jurisdiction_public_id') && $road->jurisdiction_public_id) {
            $existing = $road->roadJurisdictions()->pluck('jurisdiction_public_id')->filter()->toArray();
            $road->syncServedJurisdictions($existing, $road->jurisdiction_public_id);
        }
    }

    public function deleted(Road $road): void
    {
        AuditLog::record('road.deleted', $road, $road->toArray(), null);
    }
}
