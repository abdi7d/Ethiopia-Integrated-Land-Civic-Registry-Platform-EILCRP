<?php

namespace App\Services\Jurisdiction;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionChangeOrder;
use App\Models\OutboxEvent;
use Carbon\Carbon;
use Illuminate\Support\Str;

class JurisdictionOutboxService
{
    /**
     * Record an atomic outbox event inside the current database transaction.
     */
    public function recordEvent(
        string $eventType,
        Jurisdiction $jurisdiction,
        ?JurisdictionChangeOrder $changeOrder = null,
        ?Carbon $effectiveFrom = null,
        array $extraPayload = []
    ): OutboxEvent {
        $now = now();
        $effectiveTime = $effectiveFrom ?? $now;
        
        // available_at controls change feed visibility
        // If effective date is in the future, it becomes available when effective
        $availableAt = $effectiveTime->isFuture() ? $effectiveTime : $now;

        $safePayload = array_merge([
            'public_id'                => $jurisdiction->public_id,
            'name'                     => $jurisdiction->name,
            'code'                     => $jurisdiction->code,
            'full_path'                => $jurisdiction->full_path,
            'full_path_code'           => $jurisdiction->full_path_code,
            'type_code'                => $jurisdiction->typeModel?->code ?? $jurisdiction->type,
            'level'                    => $jurisdiction->level,
            'revision'                 => (int) ($jurisdiction->revision ?? 1),
            'lifecycle_status'         => $jurisdiction->status ?? 'published',
            'change_order_public_id'   => $changeOrder?->public_id,
            'change_order_number'      => $changeOrder?->change_order_number,
            'legal_reference_number'   => $changeOrder?->legal_reference_number,
            'legal_reference_summary'  => $changeOrder?->title,
            'resource_url'             => "/api/v1/jurisdictions/{$jurisdiction->public_id}",
        ], $extraPayload);

        return OutboxEvent::create([
            'event_id'               => (string) Str::uuid(),
            'event_type'             => $eventType,
            'event_version'          => '1.0',
            'jurisdiction_public_id' => $jurisdiction->public_id,
            'change_order_public_id' => $changeOrder?->public_id,
            'occurred_at'            => $now,
            'published_at'           => $changeOrder ? $now : null,
            'effective_from'         => $effectiveTime,
            'available_at'           => $availableAt,
            'payload'                => $safePayload,
        ]);
    }

    /**
     * Record a boundary publication event.
     */
    public function recordBoundaryPublished(
        Jurisdiction $jurisdiction,
        JurisdictionBoundaryVersion $boundaryVersion,
        ?JurisdictionChangeOrder $changeOrder = null,
        ?Carbon $effectiveFrom = null
    ): OutboxEvent {
        return $this->recordEvent(
            'jurisdiction.boundary.published',
            $jurisdiction,
            $changeOrder,
            $effectiveFrom,
            [
                'boundary_version_public_id' => $boundaryVersion->public_id,
                'boundary_version_number'    => $boundaryVersion->version_number,
                'boundary_resource_url'      => "/api/v1/jurisdictions/{$jurisdiction->public_id}/boundary",
            ]
        );
    }
}
