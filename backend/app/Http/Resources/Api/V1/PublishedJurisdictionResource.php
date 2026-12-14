<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublishedJurisdictionResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        // Build ancestor path nodes if requested or available
        $pathNodes = [];
        $current = $this->resource;
        while ($current) {
            array_unshift($pathNodes, [
                'public_id'  => $current->public_id,
                'name'       => $current->name,
                'code'       => $current->code,
                'type_code'  => $current->typeModel?->code ?? $current->type,
                'level'      => (int) $current->level,
            ]);
            $current = $current->relationLoaded('parent') ? $current->parent : null;
        }

        return [
            'public_id'        => $this->public_id,
            'name'             => $this->name,
            'code'             => $this->code,
            'type'             => [
                'public_id'   => $this->typeModel?->public_id,
                'code'        => $this->typeModel?->code ?? $this->type,
                'name'        => $this->typeModel?->name ?? ucfirst((string) $this->type),
                'level'       => (int) ($this->typeModel?->level ?? $this->level),
                'is_terminal' => (bool) ($this->typeModel?->is_terminal ?? false),
            ],
            'level'            => (int) $this->level,
            'parent_public_id' => $this->parent?->public_id,
            'full_path'        => $this->full_path ?? $this->buildFullPath(),
            'full_path_code'   => $this->full_path_code ?? $this->buildFullPathCode(),
            'path_nodes'       => $pathNodes,
            'revision'         => (int) ($this->revision ?? 1),
            'lifecycle_status' => $this->lifecycle_status ?? 'published',
            'active_boundary_version' => $this->relationLoaded('activeBoundaryVersion') && $this->activeBoundaryVersion ? [
                'public_id'       => $this->activeBoundaryVersion->public_id,
                'version_number'  => (int) $this->activeBoundaryVersion->version_number,
                'effective_date'  => $this->activeBoundaryVersion->effective_date,
            ] : null,
            'created_at'       => $this->created_at?->toIso8601String(),
            'updated_at'       => $this->updated_at?->toIso8601String(),
        ];
    }
}
