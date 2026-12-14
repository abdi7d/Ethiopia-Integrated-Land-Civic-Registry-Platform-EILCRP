<?php

namespace App\DTOs\Jurisdiction;

class BoundaryDto
{
    public function __construct(
        public readonly string $publicId,
        public readonly string $jurisdictionPublicId,
        public readonly int $versionNumber,
        public readonly ?array $boundaryGeojson,
        public readonly ?string $boundaryWkt,
        public readonly ?string $sourceDatasetName,
        public readonly ?string $changeReason,
        public readonly bool $isActive,
        public readonly ?string $effectiveDate,
        public readonly ?float $centroidLat = null,
        public readonly ?float $centroidLng = null,
        public readonly ?float $areaKm2 = null
    ) {}

    public static function fromModel(\App\Models\JurisdictionBoundaryVersion $model): self
    {
        return new self(
            publicId: $model->public_id,
            jurisdictionPublicId: $model->jurisdiction?->public_id ?? '',
            versionNumber: (int) $model->version_number,
            boundaryGeojson: $model->boundary_geojson,
            boundaryWkt: $model->boundary_wkt,
            sourceDatasetName: $model->source_dataset_name,
            changeReason: $model->change_reason,
            isActive: (bool) $model->is_active,
            effectiveDate: $model->effective_date?->toDateString(),
            centroidLat: $model->centroid_lat ? (float) $model->centroid_lat : null,
            centroidLng: $model->centroid_lng ? (float) $model->centroid_lng : null,
            areaKm2: $model->area_km2 ? (float) $model->area_km2 : null
        );
    }

    public function toArray(): array
    {
        return [
            'public_id'                => $this->publicId,
            'jurisdiction_public_id'   => $this->jurisdictionPublicId,
            'version_number'           => $this->versionNumber,
            'boundary_geojson'         => $this->boundaryGeojson,
            'boundary_wkt'             => $this->boundaryWkt,
            'source_dataset_name'      => $this->sourceDatasetName,
            'change_reason'            => $this->changeReason,
            'is_active'                => $this->isActive,
            'effective_date'           => $this->effectiveDate,
            'centroid_lat'             => $this->centroidLat,
            'centroid_lng'             => $this->centroidLng,
            'area_km2'                 => $this->areaKm2,
        ];
    }
}
