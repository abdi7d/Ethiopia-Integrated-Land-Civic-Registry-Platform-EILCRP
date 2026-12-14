<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyTypeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                         => $this->id,
            'code'                       => $this->code,
            'name'                       => $this->name,
            'name_am'                    => $this->name_am,
            'name_om'                    => $this->name_om,
            'description'                => $this->description,
            'description_am'             => $this->description_am,
            'description_om'             => $this->description_om,
            'is_active'                  => $this->is_active,
            'supports_units'             => $this->supports_units,
            'generates_residency_ledger' => $this->generates_residency_ledger,
            'requires_title_deed'        => $this->requires_title_deed,
            'verification_workflow'      => $this->verification_workflow,
            'default_units'              => $this->default_units ?? [],
            'sort_order'                 => $this->sort_order,
            'schema_version'             => $this->schema_version,

            // Category — only when eager-loaded
            'category' => $this->whenLoaded(
                'category',
                fn () => [
                    'id'      => $this->category->id,
                    'code'    => $this->category->code,
                    'name'    => $this->category->name,
                    'name_am' => $this->category->name_am,
                    'name_om' => $this->category->name_om,
                ]
            ),

            'created_at' => $this->created_at->toDateTimeString(),
            'updated_at' => $this->updated_at->toDateTimeString(),
        ];
    }
}
