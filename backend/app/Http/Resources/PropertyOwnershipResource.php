<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyOwnershipResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $share = (float) $this->ownership_share;
        $sharePercent = number_format($share * 100, 2) . '%';

        return [
            'id'                              => $this->id,
            'property_id'                     => $this->property_id,
            'property_unit'                   => $this->whenLoaded('propertyUnit', function () {
                if (!$this->propertyUnit) return null;
                return [
                    'id'          => $this->propertyUnit->id,
                    'unit_number' => $this->propertyUnit->unit_number,
                    'unit_type'   => $this->propertyUnit->unit_type,
                ];
            }),
            'person'                          => $this->whenLoaded('person', function () {
                if (!$this->person) return null;
                return [
                    'id'                 => $this->person->id,
                    'full_name'          => trim(implode(' ', array_filter([
                        $this->person->first_name,
                        $this->person->middle_name,
                        $this->person->last_name,
                    ]))),
                    'verification_level' => $this->person->verification_level,
                ];
            }),
            'ownership_type'                  => $this->ownership_type,
            'ownership_share'                 => $this->ownership_share,
            'ownership_share_percent'         => $sharePercent,
            'title_deed_number'               => $this->title_deed_number,
            'land_holding_certificate_number' => $this->land_holding_certificate_number,
            'acquisition_method'              => $this->acquisition_method,
            'status'                          => $this->status,
            'started_at'                      => $this->started_at,
            'ended_at'                        => $this->ended_at,
        ];
    }
}
