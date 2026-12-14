<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoadAssetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'road_id'    => $this->road_id,
            'type'       => $this->type,
            'name'       => $this->name,
            'code'       => $this->code,
            'status'     => $this->status,
            'latitude'   => $this->latitude,
            'longitude'  => $this->longitude,
            'notes'      => $this->notes,
            'meta'       => $this->meta,
            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
