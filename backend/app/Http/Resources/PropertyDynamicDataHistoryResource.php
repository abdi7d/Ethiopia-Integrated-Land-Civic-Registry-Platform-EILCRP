<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyDynamicDataHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                => $this->id,
            'schema_version_id' => $this->schema_version_id,
            'old_data'          => $this->old_data ?? [],
            'new_data'          => $this->new_data ?? [],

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
