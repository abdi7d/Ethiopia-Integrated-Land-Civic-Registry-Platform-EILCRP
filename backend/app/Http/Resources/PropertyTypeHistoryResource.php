<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyTypeHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'change_type'    => $this->change_type,
            'schema_version' => $this->schema_version,
            'snapshot'       => $this->snapshot,

            // Who made the change — only when eager-loaded
            'changed_by' => $this->whenLoaded(
                'changedBy',
                fn () => $this->changedBy ? [
                    'id'   => $this->changedBy->id,
                    'name' => $this->changedBy->name,
                ] : null
            ),

            'created_at' => $this->created_at->toDateTimeString(),
        ];
    }
}
