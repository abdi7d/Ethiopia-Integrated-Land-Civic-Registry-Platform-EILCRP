<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublishedBoundaryResource extends JsonResource
{
    public static $wrap = null;

    /**
     * Transform the boundary version into GeoJSON Feature representation.
     */
    public function toArray(Request $request): array
    {
        $jurisdiction = $this->resource->relationLoaded('jurisdiction') ? $this->resource->jurisdiction : null;
        $geometry = $this->resource->boundary_geojson;

        // If geometry is wrapped in Feature or FeatureCollection, extract pure geometry
        if (isset($geometry['type']) && $geometry['type'] === 'Feature' && isset($geometry['geometry'])) {
            $geometry = $geometry['geometry'];
        }

        return [
            'type'       => 'Feature',
            'id'         => $jurisdiction?->public_id ?? $this->resource->public_id,
            'geometry'   => $geometry,
            'properties' => [
                'jurisdiction_public_id' => $jurisdiction?->public_id,
                'boundary_version_id'    => $this->resource->public_id,
                'version_number'         => (int) $this->resource->version_number,
                'name'                   => $jurisdiction?->name,
                'code'                   => $jurisdiction?->code,
                'type_code'              => $jurisdiction?->typeModel?->code ?? $jurisdiction?->type,
                'level'                  => (int) ($jurisdiction?->level ?? 0),
                'effective_date'         => $this->resource->effective_date,
                'is_active'              => (bool) $this->resource->is_active,
                'crs'                    => 'urn:ogc:def:crs:OGC:1.3:CRS84',
            ],
        ];
    }
}
