<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'category_id' => $this->category_id,
            'name'        => $this->name,
            'slug'        => $this->slug,
            'summary'     => $this->summary,
            'description' => $this->description,
            'days_min'    => $this->days_min,
            'days_max'    => $this->days_max,
            'fee'         => $this->fee,
            'version'     => $this->version,
            'is_active'   => $this->is_active,

            // Category is only included when eager-loaded
            'category' => $this->whenLoaded(
                'category',
                fn () => new ServiceCategoryResource($this->category)
            ),

            // Steps are only included when eager-loaded
            // Each step includes its documents
            'steps' => $this->whenLoaded(
                'steps',
                fn () => ServiceStepResource::collection($this->steps)
            ),

            // Lightweight step count — always available without eager loading
            'steps_count' => $this->when(
                isset($this->steps_count),
                $this->steps_count
            ),

            'created_at' => $this->created_at->toDateTimeString(),
            'updated_at' => $this->updated_at->toDateTimeString(),
        ];
    }
}
