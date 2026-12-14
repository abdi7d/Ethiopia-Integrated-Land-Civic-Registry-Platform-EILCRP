<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PersonPropertyOwnershipResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'full_code' => $this->full_code,
            'property_number' => $this->formatted_property_number,
            'status' => $this->status,
            'is_multi_unit' => $this->is_multi_unit,
            'ownership_type' => $this->whenPivotLoaded('property_person', function () {
                return $this->pivot->ownership_type;
            }),
            'ownership_share' => $this->whenPivotLoaded('property_person', function () {
                return (float)$this->pivot->ownership_share;
            }),
            'ownership_share_percent' => $this->whenPivotLoaded('property_person', function () {
                return number_format((float)$this->pivot->ownership_share, 2) . '%';
            }),
            'title_deed_number' => $this->whenPivotLoaded('property_person', function () {
                return $this->pivot->title_deed_number;
            }),
        ];
    }
}
