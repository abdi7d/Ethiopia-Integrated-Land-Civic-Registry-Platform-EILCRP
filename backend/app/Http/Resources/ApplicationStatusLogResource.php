<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Status log entry — safe for both citizen and admin views.
 * Never exposes the actor's user ID to citizens.
 */
class ApplicationStatusLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'old_status' => $this->old_status ? [
                'value' => $this->old_status,
                'label' => \App\Enums\ApplicationStatus::from($this->old_status)->label(),
            ] : null,
            'new_status' => [
                'value' => $this->new_status,
                'label' => \App\Enums\ApplicationStatus::from($this->new_status)->label(),
            ],
            'actor_name' => $this->whenLoaded('changedBy', fn () => $this->changedBy?->name ?? 'System'),
            'note'       => $this->note,
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
