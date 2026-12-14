<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ResidentRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'request_type'     => $this->request_type,
            'status'           => $this->status,
            'property_id'      => $this->property_id,
            'property_unit_id' => $this->property_unit_id,
            'request_data'     => $this->request_data,
            'reviewed_at'      => $this->reviewed_at?->toDateTimeString(),
            'review_notes'     => $this->review_notes,
            'created_at'       => $this->created_at->toDateTimeString(),
            
            // Relationships
            'property' => $this->whenLoaded('property', fn() => new PropertyResource($this->property)),
            'property_unit' => $this->whenLoaded('propertyUnit'),
            'requested_by' => $this->whenLoaded('requestedBy', fn() => [
                'id'   => $this->requestedBy->id,
                'name' => $this->requestedBy->name,
            ]),
            'target_person' => $this->whenLoaded('targetPerson', fn() => new PersonResource($this->targetPerson)),
            'documents' => $this->whenLoaded('documents'),
        ];
    }
}
