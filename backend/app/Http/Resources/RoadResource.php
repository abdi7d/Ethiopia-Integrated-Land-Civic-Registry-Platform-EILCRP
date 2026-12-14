<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoadResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                     => $this->id,
            'jurisdiction_public_id' => $this->jurisdiction_public_id,
            'hierarchy_revision'     => $this->hierarchy_revision,
            'parent_road_id'         => $this->parent_road_id,
            'name'                   => $this->name,
            'road_type'              => $this->road_type,
            'road_type_label'        => $this->relationLoaded('roadTypeDefinition') ? $this->roadTypeDefinition?->label : null,
            'road_type_color'        => $this->relationLoaded('roadTypeDefinition') ? $this->roadTypeDefinition?->color : null,
            'road_type_definition'   => $this->whenLoaded(
                'roadTypeDefinition',
                fn () => $this->roadTypeDefinition ? [
                    'label'                => $this->roadTypeDefinition->label,
                    'color'                => $this->roadTypeDefinition->color,
                    'level'                => $this->roadTypeDefinition->level,
                    'code_prefix'          => $this->roadTypeDefinition->code_prefix,
                    'allowed_parent_codes' => $this->roadTypeDefinition->allowed_parent_codes,
                ] : null
            ),
            'code'                   => $this->code,
            'description'            => $this->description,
            'geometry_wkt'           => $this->geometry_wkt,
            'start_latitude'  => $this->start_latitude !== null ? (float) $this->start_latitude : null,
            'start_longitude' => $this->start_longitude !== null ? (float) $this->start_longitude : null,
            'end_latitude'    => $this->end_latitude !== null ? (float) $this->end_latitude : null,
            'end_longitude'   => $this->end_longitude !== null ? (float) $this->end_longitude : null,
            'distance_meters' => $this->distance_meters !== null ? (int) $this->distance_meters : null,
            'direction'       => $this->direction,
            'is_active'       => $this->is_active,

            // Parent road — only when eager-loaded (snake_case key for JS consistency)
            'parent_road' => $this->whenLoaded(
                'parentRoad',
                fn () => $this->parentRoad ? new RoadResource($this->parentRoad) : null
            ),

            // Child roads — only when eager-loaded
            'child_roads' => $this->whenLoaded(
                'childRoads',
                fn () => RoadResource::collection($this->childRoads)
            ),

            // Primary jurisdiction context hydrated via RoadRegistryContextService
            'jurisdiction' => $this->jurisdiction_context ?? null,

            // Served jurisdictions hydrated via RoadRegistryContextService or roadJurisdictions relation
            'served_jurisdictions' => $this->served_jurisdictions_context ?? (
                $this->relationLoaded('roadJurisdictions')
                    ? $this->roadJurisdictions->map(fn ($rj) => [
                        'public_id'               => $rj->jurisdiction_public_id,
                        'name'                    => null,
                        'type'                    => null,
                        'full_path'               => null,
                        'code'                    => null,
                        'sequence'                => $rj->sequence,
                        'is_primary'              => (bool) $rj->is_primary,
                        'spatial_classification'  => $rj->spatial_classification,
                        'traversed_length_meters' => $rj->traversed_length_meters ? (float) $rj->traversed_length_meters : null,
                    ])->all()
                    : null
            ),

            'traffic_lights_count'  => $this->when(isset($this->traffic_lights_count), (int) $this->traffic_lights_count),
            'street_cameras_count'  => $this->when(isset($this->street_cameras_count), (int) $this->street_cameras_count),
            'speed_radars_count'    => $this->when(isset($this->speed_radars_count), (int) $this->speed_radars_count),
            'street_lights_count'   => $this->when(isset($this->street_lights_count), (int) $this->street_lights_count),
            'signage_boards_count'  => $this->when(isset($this->signage_boards_count), (int) $this->signage_boards_count),
            'assets_count'          => $this->when(isset($this->assets_count), (int) $this->assets_count),

            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
