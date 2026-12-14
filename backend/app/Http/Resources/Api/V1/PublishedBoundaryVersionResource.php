<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublishedBoundaryVersionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'public_id'          => $this->public_id,
            'version_number'     => (int) $this->version_number,
            'validation_status'  => $this->validation_status,
            'effective_date'     => $this->effective_date,
            'is_active'          => (bool) $this->is_active,
            'change_reason'      => $this->change_reason,
            'boundary_resource'  => "/api/v1/jurisdictions/{$this->jurisdiction?->public_id}/boundary?version_id={$this->public_id}",
            'created_at'         => $this->created_at?->toIso8601String(),
        ];
    }
}
