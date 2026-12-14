<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\PropertyType;
use App\Models\PropertyTypeHistory;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;

class PropertyTypeObserver
{
    public function created(PropertyType $propertyType): void
    {
        $this->writeHistory($propertyType, 'created');
    }

    public function updated(PropertyType $propertyType): void
    {
        // Only process if something other than schema_version changed
        // (prevents infinite loop since incrementing schema_version triggers updated())
        if ($propertyType->wasChanged('schema_version') && count($propertyType->getChanges()) === 2) {
            // Only schema_version and updated_at changed — skip to avoid loop
            return;
        }

        // Increment schema_version — use DB increment to avoid re-triggering this observer
        \Illuminate\Support\Facades\DB::table('property_types')
            ->where('id', $propertyType->id)
            ->increment('schema_version');

        $propertyType->refresh();

        // Invalidate the cached form schema for this type
        \Illuminate\Support\Facades\Cache::forget("property_type_schema_{$propertyType->id}");

        $this->writeHistory($propertyType, 'updated');

        AuditLog::record(
            'property_type.schema_changed',
            $propertyType,
            $propertyType->getOriginal(),
            $propertyType->getChanges()
        );
    }

    /**
     * Write an immutable history snapshot for the property type.
     */
    private function writeHistory(PropertyType $propertyType, string $changeType): void
    {
        // Build a full snapshot of the type + its sections + its fields
        $snapshot = [
            'type'     => $propertyType->toArray(),
            'sections' => $propertyType->sections()->get()->toArray(),
            'fields'   => $propertyType->fields()->get()->toArray(),
        ];

        PropertyTypeHistory::create([
            'property_type_id' => $propertyType->id,
            'changed_by'       => Auth::id(),
            'change_type'      => $changeType,
            'schema_version'   => $propertyType->schema_version,
            'snapshot'         => $snapshot,
        ]);
    }
}
