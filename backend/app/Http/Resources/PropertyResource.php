<?php

namespace App\Http\Resources;

use App\Enums\PropertyStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyResource extends JsonResource
{
    /**
     * List view — lean payload for paginated tables.
     * Full detail (dynamic_data, metadata, qr_scans, etc.) is in PropertyDetailResource.
     */
    public function toArray(Request $request): array
    {
        return [
            'id'                         => $this->id,
            'jurisdiction_public_id'     => $this->jurisdiction_public_id,
            'boundary_version_public_id' => $this->boundary_version_public_id,
            'jurisdiction_snapshot'      => $this->jurisdiction_snapshot,
            'property_number'            => $this->property_number,
            // Formatted zero-padded number for display: 123 → "000123"
            'property_number_formatted'  => $this->formatted_property_number,
            'full_code'                  => $this->full_code,
            'is_multi_unit'              => (bool) $this->is_multi_unit,

            // Property type — only when eager-loaded
            'property_type' => $this->whenLoaded(
                'propertyType',
                fn () => [
                    'id'            => $this->propertyType->id,
                    'code'          => $this->propertyType->code,
                    'name'          => $this->propertyType->name,
                    'supports_units' => (bool) $this->propertyType->supports_units,
                    'category_name' => $this->propertyType->category?->name,
                ]
            ),

            'status'       => $this->status?->value ?? PropertyStatus::Pending->value,
            'status_label' => $this->status?->label() ?? PropertyStatus::Pending->label(),
            'qr_token'     => $this->qr_token,
            'latitude'     => $this->latitude,
            'longitude'    => $this->longitude,

            // Officer who registered — only when eager-loaded
            'registered_by' => $this->whenLoaded(
                'registeredBy',
                fn () => [
                    'id'   => $this->registeredBy->id,
                    'name' => $this->registeredBy->name,
                ]
            ),

            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
