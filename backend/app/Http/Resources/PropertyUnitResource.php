<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyUnitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Determine active owner from loaded ownerships
        $activeOwner = null;
        if ($this->relationLoaded('ownerships')) {
            $ownerRecord = $this->ownerships->first();
            if ($ownerRecord) {
                $person = $ownerRecord->person;
                $activeOwner = [
                    'person_full_name' => $person
                        ? trim(implode(' ', array_filter([
                            $person->first_name,
                            $person->middle_name,
                            $person->last_name,
                        ])))
                        : null,
                    'ownership_type' => $ownerRecord->ownership_type,
                ];
            }
        }

        return [
            'id'                    => $this->id,
            'property_id'           => $this->property_id,
            'unit_number'           => $this->unit_number,
            'unit_type'             => $this->unit_type,
            'floor_number'          => $this->floor_number,
            'area_sqm'              => $this->area_sqm,
            'status'                => $this->status,
            'active_resident_count' => $this->active_resident_count ?? 0,
            'active_owner'          => $activeOwner,
            'ownerships'            => $this->whenLoaded('ownerships', function () {
                return $this->ownerships->map(fn ($o) => [
                    'id'             => $o->id,
                    'ownership_type' => $o->ownership_type,
                    'ownership_share'=> $o->ownership_share,
                    'status'         => $o->status,
                    'person'         => $o->person ? [
                        'id'        => $o->person->id,
                        'full_name' => trim(implode(' ', array_filter([
                            $o->person->first_name,
                            $o->person->middle_name,
                            $o->person->last_name,
                        ]))),
                    ] : null,
                ]);
            }),
            'residency_records'     => $this->whenLoaded('residencyRecords', function () {
                return $this->residencyRecords->map(fn ($r) => [
                    'id'             => $r->id,
                    'residency_type' => $r->residency_type,
                    'status'         => $r->status,
                    'started_at'     => $r->started_at,
                    'person'         => $r->person ? [
                        'id'        => $r->person->id,
                        'full_name' => trim(implode(' ', array_filter([
                            $r->person->first_name,
                            $r->person->middle_name,
                            $r->person->last_name,
                        ]))),
                        'phone'     => $r->person->phone,
                    ] : null,
                ]);
            }),
            'created_at'            => $this->created_at,
        ];
    }
}
