<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PersonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                 => $this->id,
            'first_name'         => $this->first_name,
            'middle_name'        => $this->middle_name,
            'last_name'          => $this->last_name,
            'full_name'          => $this->full_name,
            'gender'             => $this->gender,
            'date_of_birth'      => $this->date_of_birth?->toDateString(),
            'phone'              => $this->phone,
            'fayda_fin'          => $this->fayda_fin,
            'blood_group'        => $this->blood_group,
            'disability_status'  => $this->disability_status ?? 'none',
            'status'             => $this->status,
            'verification_level' => $this->verification_level,
            'created_at'         => $this->created_at->toDateTimeString(),
            
            // Relationships (conditional)
            'digital_identity' => $this->whenLoaded('digitalIdentity', fn() => new DigitalIdResource($this->digitalIdentity)),
        ];
    }
}
