<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;

class PersonProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $showSensitive = $request->user() && $request->user()->can('viewSensitive', $this->resource);

        return [
            'id' => $this->id,
            'first_name' => $this->first_name,
            'middle_name' => $this->middle_name,
            'last_name' => $this->last_name,
            'full_name' => $this->full_name,
            'gender' => $this->gender,
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'birth_year_approx' => $this->birth_year_approx,
            'nationality' => $this->nationality,
            'mother_name' => $this->mother_name,
            'birth_place' => $this->birth_place,
            'occupation' => $this->occupation,
            'marital_status' => $this->marital_status,
            'status' => $this->status,
            'verification_level' => $this->verification_level,
            'kebele_id_number' => $this->kebele_id_number,
            
            // Sensitive fields (conditional)
            'phone' => $this->when($showSensitive, $this->phone),
            'fayda_fin' => $this->when($showSensitive, $this->fayda_fin),

            // Compliance & Audit fields
            'is_primary_resident' => $this->is_primary_resident,
            'residency_start_date' => $this->residency_start_date?->toDateString(),
            'tax_clearance_status' => $this->tax_clearance_status,
            'kebele_verification_date' => $this->kebele_verification_date?->toDateString(),
            'land_holding_certificate_expiry' => $this->land_holding_certificate_expiry?->toDateString(),
            'data_consent_given_at' => $this->data_consent_given_at?->toDateTimeString(),
            'last_data_accessed_at' => $this->last_data_accessed_at?->toDateTimeString(),
            'extra_attributes' => $this->extra_attributes,

            // Relationships
            'current_residency_record' => $this->whenLoaded('currentResidencyRecord', function () {
                return new ResidencyRecordResource($this->currentResidencyRecord);
            }),
            'residency_records' => ResidencyRecordResource::collection($this->whenLoaded('residencyRecords')),
            'properties' => PersonPropertyOwnershipResource::collection($this->whenLoaded('properties')),
        ];
    }
}
