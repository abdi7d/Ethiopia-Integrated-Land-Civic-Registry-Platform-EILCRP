<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceStepResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'service_id'      => $this->service_id,
            'step_order'      => $this->step_order,
            'title'           => $this->title,
            'instructions'    => $this->instructions,
            'step_type'       => $this->step_type,
            'office_name'     => $this->office_name,
            'office_location' => $this->office_location,
            'office_contacts' => $this->office_contacts ?? [],
            'is_optional'     => $this->is_optional,

            // Documents are only loaded when the relationship is eager-loaded
            // (avoids N+1 on list views)
            'documents' => $this->whenLoaded(
                'documents',
                fn () => StepDocumentResource::collection($this->documents)
            ),

            'created_at' => $this->created_at->toDateTimeString(),
            'updated_at' => $this->updated_at->toDateTimeString(),
        ];
    }
}
