<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\PropertyTypeField;
use App\Models\PropertyTypeHistory;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PropertyTypeFieldObserver
{
    public function created(PropertyTypeField $field): void
    {
        $this->handleSchemaChange($field, 'field_added');
    }

    public function updated(PropertyTypeField $field): void
    {
        $this->handleSchemaChange($field, 'field_updated');
    }

    public function deleted(PropertyTypeField $field): void
    {
        $this->handleSchemaChange($field, 'field_removed');
    }

    /**
     * Increment schema_version on the parent PropertyType, write a history record,
     * and invalidate the cached form schema.
     */
    private function handleSchemaChange(PropertyTypeField $field, string $changeType): void
    {
        $propertyType = $field->propertyType;

        if (! $propertyType) {
            return;
        }

        // Increment schema_version — use DB increment to avoid triggering PropertyTypeObserver
        DB::table('property_types')
            ->where('id', $propertyType->id)
            ->increment('schema_version');

        $propertyType->refresh();

        // Invalidate the cached form schema for this type
        Cache::forget("property_type_schema_{$propertyType->id}");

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

        AuditLog::record(
            'property_type.schema_changed',
            $propertyType,
            ['change_type' => $changeType, 'field_code' => $field->field_code],
            ['schema_version' => $propertyType->schema_version]
        );
    }
}
