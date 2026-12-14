<?php

namespace App\Observers;

use App\Models\AuditLog;
use App\Models\Property;
use App\Models\PropertyDynamicDataHistory;
use App\Models\PropertyUnit;
use Illuminate\Support\Facades\Auth;

class PropertyObserver
{
    /**
     * Before creation:
     * 1. Generate a permanent QR token (UUID)
     * 2. Build and store the full_code address
     */
    public function creating(Property $property): void
    {
        // QR token is permanent — set once, never changed
        if (empty($property->qr_token)) {
            $property->qr_token = Property::generateQrToken();
        }

        // Build full_code from block path + block code + padded property number
        if (empty($property->full_code)) {
            $property->full_code = $property->buildFullCode();
        }
    }

    public function created(Property $property): void
    {
        if (!$property->is_multi_unit) {
            PropertyUnit::create([
                'property_id' => $property->id,
                'unit_number' => 'Main',
                'unit_type'   => 'residential',
                'status'      => 'available',
            ]);
        }

        AuditLog::record('property.created', $property, null, $property->toArray());
    }

    public function updating(Property $property): void
    {
        // QR token is immutable — silently revert any attempt to change it
        if ($property->isDirty('qr_token')) {
            $property->qr_token = $property->getOriginal('qr_token');
        }
    }

    public function updated(Property $property): void
    {
        AuditLog::record(
            'property.updated',
            $property,
            $property->getOriginal(),
            $property->getChanges()
        );

        // Log status changes with a dedicated action for easier filtering
        if ($property->wasChanged('status')) {
            AuditLog::record(
                'property.status_changed',
                $property,
                ['status' => $property->getOriginal('status')],
                ['status' => $property->status->value]
            );

            // Generate QR Code image when activated
            if ($property->status?->value === 'active' && empty($property->qr_image_path)) {
                try {
                    $path = app(\App\Services\QrCodeService::class)->generate($property);
                    $property->qr_image_path = $path;
                    $property->saveQuietly();
                } catch (\Throwable $e) {
                    \Log::warning('PropertyObserver QR generation failed: ' . $e->getMessage());
                }
            }
        }

        // Log property type changes
        if ($property->wasChanged('property_type_id')) {
            AuditLog::record(
                'property.type_changed',
                $property,
                ['property_type_id' => $property->getOriginal('property_type_id')],
                ['property_type_id' => $property->property_type_id]
            );
        }

        // Log dynamic_data changes and write history record
        if ($property->wasChanged('dynamic_data')) {
            $oldData = $property->getOriginal('dynamic_data');
            $newData = $property->dynamic_data;

            // Write immutable history record
            // Guard: only store a user_id when the auth actor is a real User,
            // not a Property (which also extends Authenticatable for the portal).
            $changedBy = (auth()->check() && auth()->user() instanceof \App\Models\User)
                ? Auth::id()
                : null;

            PropertyDynamicDataHistory::create([
                'property_id'       => $property->id,
                'changed_by'        => $changedBy,
                'schema_version_id' => $property->schema_version_id,
                'old_data'          => is_string($oldData) ? json_decode($oldData, true) : $oldData,
                'new_data'          => $newData,
            ]);

            AuditLog::record(
                'property.dynamic_data_changed',
                $property,
                ['dynamic_data' => is_string($oldData) ? json_decode($oldData, true) : $oldData],
                ['dynamic_data' => $newData]
            );
        }

        // Handle is_multi_unit toggle: single-unit → auto-create MAIN unit if none exist
        if ($property->wasChanged('is_multi_unit') && !$property->is_multi_unit) {
            if ($property->units()->count() === 0) {
                PropertyUnit::create([
                    'property_id' => $property->id,
                    'unit_number' => 'Main',
                    'unit_type'   => 'residential',
                    'floor_number'=> 0,
                    'status'      => 'available',
                ]);
            }
        }
    }

    public function deleted(Property $property): void
    {
        AuditLog::record('property.deleted', $property, $property->toArray(), null);
    }
}
