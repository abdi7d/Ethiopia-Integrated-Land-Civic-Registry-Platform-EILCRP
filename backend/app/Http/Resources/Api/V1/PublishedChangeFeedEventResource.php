<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublishedChangeFeedEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'event_id'               => $this->event_id,
            'event_type'             => $this->event_type,
            'event_version'          => $this->event_version,
            'jurisdiction_public_id' => $this->jurisdiction_public_id,
            'change_order_public_id' => $this->change_order_public_id,
            'occurred_at'            => $this->occurred_at?->toIso8601String(),
            'published_at'           => $this->published_at?->toIso8601String(),
            'effective_from'         => $this->effective_from?->toIso8601String(),
            'available_at'           => $this->available_at?->toIso8601String(),
            'payload'                => $this->payload,
        ];
    }
}
