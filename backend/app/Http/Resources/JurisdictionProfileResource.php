<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JurisdictionProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'jurisdiction_id'  => $this->jurisdiction_id,
            'centroid_lat'     => $this->centroid_lat,
            'centroid_lng'     => $this->centroid_lng,
            'area_km2'         => $this->area_km2,
            'elevation_m'      => $this->elevation_m,
            'population'       => $this->population,
            'population_year'  => $this->population_year,
            'bordering_names'  => $this->bordering_names ?? [],
            'boundary_wkt'     => $this->boundary_wkt,
            'established_year' => $this->established_year,
            'timezone'         => $this->timezone,
            'data_source'      => $this->data_source,
            'office_address'   => $this->office_address,
            'portal_tagline'      => $this->portal_tagline,
            'portal_description'  => $this->portal_description,
            'portal_vision'       => $this->portal_vision,
            'portal_banner_url'   => $this->portal_banner_url,
            'portal_announcements'=> $this->portal_announcements ?? [],
            'portal_links'        => $this->portal_links ?? [],
            'portal_is_published' => (bool) ($this->portal_is_published ?? true),
            'boundary_segments' => $this->boundary_segments ?? [],
            'created_at'        => $this->created_at?->toDateTimeString(),
            'updated_at'       => $this->updated_at?->toDateTimeString(),
        ];
    }
}
