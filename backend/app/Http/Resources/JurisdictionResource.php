<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JurisdictionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'public_id'        => $this->public_id,
            'name'             => $this->name,
            'type'             => $this->type,
            'jurisdiction_type_id' => $this->jurisdiction_type_id,
            'code'             => $this->code,
            'level'            => $this->level,
            'parent_id'        => $this->parent_id,
            'road_id'          => $this->road_id,
            'full_path'        => $this->full_path,
            'full_path_code'   => $this->full_path_code,
            'revision'         => $this->revision ?? 1,
            'lifecycle_status' => $this->lifecycle_status ?? 'published',
            'published_at'     => $this->published_at?->toIso8601String(),
            'retired_at'       => $this->retired_at?->toIso8601String(),
            'latitude'         => $this->latitude,
            'longitude'        => $this->longitude,
            'has_boundary'     => $this->hasBoundaryFlag(),
            'boundary_geojson' => $this->boundary_geojson,
            'is_active'        => $this->is_active,

            // Spatial WKT only on single-record show — never list or tree (N+1 ST_AsText).
            'spatial_geometry_wkt' => $this->when(
                $this->isSingleJurisdictionShow(),
                function () {
                    try {
                        return \Illuminate\Support\Facades\DB::selectOne(
                            "SELECT ST_AsText(jurisdiction_geometry) as wkt FROM jurisdictions WHERE id = ?",
                            [$this->id]
                        )?->wkt;
                    } catch (\Throwable $e) {
                        return null;
                    }
                }
            ),

            // Parent — only when eager-loaded
            'parent' => $this->whenLoaded(
                'parent',
                fn () => new JurisdictionResource($this->parent)
            ),

            // Road — only when eager-loaded
            'road' => $this->whenLoaded(
                'road',
                fn () => [
                    'id'   => $this->road->id,
                    'name' => $this->road->name,
                    'code' => $this->road->code,
                ]
            ),

            // Roads — only when eager-loaded
            'roads' => $this->whenLoaded(
                'roads',
                fn () => $this->roads->map(fn ($r) => [
                    'id'   => $r->id,
                    'name' => $r->name,
                    'code' => $r->code,
                ])
            ),

            // Direct children — exposed when 'children' OR 'descendants' relation is loaded.
            // descendants() recursively eager-loads children.children…, so each nested
            // Jurisdiction already has its 'children' relation populated.
            'children' => $this->whenLoaded(
                'children',
                fn () => JurisdictionResource::collection($this->children)
            ),

            // Profile — only when eager-loaded
            'profile' => $this->whenLoaded(
                'profile',
                fn () => new JurisdictionProfileResource($this->profile)
            ),

            // Boundary Versions — only when eager-loaded
            'boundary_versions' => $this->whenLoaded(
                'boundaryVersions',
                fn () => $this->boundaryVersions
            ),

            // Lightweight counts — only present when loaded via withCount()
            'properties_count' => $this->when(isset($this->properties_count), $this->properties_count),
            'roads_count'      => $this->when(isset($this->roads_count),      $this->roads_count),
            'children_count'   => $this->when(isset($this->children_count),   $this->children_count),

            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }

    private function isSingleJurisdictionShow(): bool
    {
        $uri = (string) request()->route()?->uri();

        return str_contains($uri, '{jurisdiction}') && ! str_contains($uri, '/tree');
    }

    private function hasBoundaryFlag(): bool
    {
        return $this->boundary_geojson !== null;
    }
}
