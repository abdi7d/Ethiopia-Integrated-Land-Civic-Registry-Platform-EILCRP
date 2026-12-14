<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyCategoryResource extends JsonResource
{
    /**
     * Used for type-selection dropdowns — includes active property types.
     */
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'code'       => $this->code,
            'name'       => $this->name,
            'name_am'    => $this->name_am,
            'name_om'    => $this->name_om,
            'sort_order' => $this->sort_order,
            'is_active'  => $this->is_active,

            // Property types — when eager-loaded (all types for management, active-only for dropdowns)
            'property_types' => $this->whenLoaded(
                'propertyTypes',
                fn () => $this->propertyTypes
                    ->map(fn ($type) => [
                        'id'        => $type->id,
                        'code'      => $type->code,
                        'name'      => $type->name,
                        'name_am'   => $type->name_am,
                        'name_om'   => $type->name_om,
                        'is_active' => $type->is_active,
                    ])
                    ->values()
            ),
        ];
    }
}
