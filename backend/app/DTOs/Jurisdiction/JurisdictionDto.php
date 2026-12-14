<?php

namespace App\DTOs\Jurisdiction;

class JurisdictionDto
{
    public function __construct(
        public readonly string $publicId,
        public readonly string $name,
        public readonly string $type,
        public readonly int $level,
        public readonly string $code,
        public readonly ?string $fullPath,
        public readonly ?string $fullPathCode,
        public readonly int $revision,
        public readonly string $lifecycleStatus,
        public readonly bool $isTerminal,
        public readonly ?string $parentPublicId = null,
        public readonly ?string $activeBoundaryVersionPublicId = null,
        public readonly ?array $boundaryGeojson = null,
        public readonly ?float $latitude = null,
        public readonly ?float $longitude = null,
        public readonly ?array $pathNodes = null
    ) {}

    public static function fromModel(\App\Models\Jurisdiction $model, bool $includeBoundary = false): self
    {
        $pathNodes = [];
        if ($model->full_path && $model->full_path_code) {
            $delim = str_contains($model->full_path, ' → ') ? ' → ' : (str_contains($model->full_path, ' / ') ? ' / ' : '/');
            $pathNames = explode($delim, $model->full_path);
            $pathCodes = explode('/', $model->full_path_code);
            foreach ($pathNames as $idx => $name) {
                $pathNodes[] = [
                    'sequence' => $idx + 1,
                    'name'     => trim($name),
                    'code'     => trim($pathCodes[$idx] ?? ''),
                ];
            }
        }

        return new self(
            publicId: $model->public_id,
            name: $model->name,
            type: $model->type,
            level: (int) $model->level,
            code: $model->code,
            fullPath: $model->full_path,
            fullPathCode: $model->full_path_code,
            revision: (int) ($model->revision ?? 1),
            lifecycleStatus: $model->lifecycle_status ?? 'published',
            isTerminal: $model->isTerminal(),
            parentPublicId: $model->parent?->public_id,
            activeBoundaryVersionPublicId: $model->activeBoundaryVersion?->public_id,
            boundaryGeojson: $includeBoundary ? $model->boundary_geojson : null,
            latitude: $model->latitude ? (float) $model->latitude : null,
            longitude: $model->longitude ? (float) $model->longitude : null,
            pathNodes: $pathNodes
        );
    }

    public static function fromHierarchyVersion(\App\Models\JurisdictionHierarchyVersion $version, bool $includeBoundary = false): self
    {
        $child = $version->child;
        $typeModel = $version->jurisdictionType ?? $child?->typeModel;

        $pathNodes = [];
        if ($version->full_path_snapshot && $version->full_path_code_snapshot) {
            $delim = str_contains($version->full_path_snapshot, ' → ') ? ' → ' : (str_contains($version->full_path_snapshot, ' / ') ? ' / ' : '/');
            $pathNames = explode($delim, $version->full_path_snapshot);
            $pathCodes = explode('/', $version->full_path_code_snapshot);
            foreach ($pathNames as $idx => $name) {
                $pathNodes[] = [
                    'sequence' => $idx + 1,
                    'name'     => trim($name),
                    'code'     => trim($pathCodes[$idx] ?? ''),
                ];
            }
        }

        return new self(
            publicId: $child?->public_id ?? $version->public_id,
            name: $version->name_snapshot,
            type: $typeModel?->code ?? ($child?->type ?? 'unknown'),
            level: (int) ($typeModel?->level ?? ($child?->level ?? 1)),
            code: $version->code_snapshot,
            fullPath: $version->full_path_snapshot,
            fullPathCode: $version->full_path_code_snapshot,
            revision: (int) ($version->revision ?? 1),
            lifecycleStatus: $child?->lifecycle_status ?? 'published',
            isTerminal: $typeModel ? (bool) $typeModel->is_terminal : ($child?->isTerminal() ?? false),
            parentPublicId: $version->parent?->public_id,
            activeBoundaryVersionPublicId: $child?->activeBoundaryVersion?->public_id,
            boundaryGeojson: $includeBoundary ? $child?->boundary_geojson : null,
            latitude: $child?->latitude ? (float) $child->latitude : null,
            longitude: $child?->longitude ? (float) $child->longitude : null,
            pathNodes: $pathNodes
        );
    }

    public function toArray(): array
    {
        return [
            'public_id'                          => $this->publicId,
            'name'                               => $this->name,
            'type'                               => $this->type,
            'level'                              => $this->level,
            'code'                               => $this->code,
            'full_path'                          => $this->fullPath,
            'full_path_code'                     => $this->fullPathCode,
            'revision'                           => $this->revision,
            'lifecycle_status'                   => $this->lifecycleStatus,
            'is_terminal'                        => $this->isTerminal,
            'parent_public_id'                   => $this->parentPublicId,
            'active_boundary_version_public_id'  => $this->activeBoundaryVersionPublicId,
            'boundary_geojson'                   => $this->boundaryGeojson,
            'latitude'                           => $this->latitude,
            'longitude'                          => $this->longitude,
            'path_nodes'                         => $this->pathNodes,
        ];
    }
}
