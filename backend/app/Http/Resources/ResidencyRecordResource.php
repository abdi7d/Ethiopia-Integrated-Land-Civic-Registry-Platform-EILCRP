<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ResidencyRecordResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $kebeleName = null;
        $woredaName = null;
        $subCityName = null;

        $snapshot = $this->relationLoaded('property') && $this->property
            ? $this->property->jurisdiction_snapshot
            : null;

        if ($snapshot) {
            $pathNodes = $snapshot['path_nodes'] ?? [];
            foreach ($pathNodes as $node) {
                $type = $node['type'] ?? '';
                if ($type === 'kebele') {
                    $kebeleName = $node['name'] ?? null;
                } elseif ($type === 'woreda') {
                    $woredaName = $node['name'] ?? null;
                } elseif ($type === 'sub_city') {
                    $subCityName = $node['name'] ?? null;
                }
            }
            if (!$kebeleName && ($snapshot['jurisdiction_type_code'] ?? '') === 'kebele') {
                $kebeleName = $snapshot['jurisdiction_name_at_registration'] ?? null;
            }
            if (!$woredaName && ($snapshot['jurisdiction_type_code'] ?? '') === 'woreda') {
                $woredaName = $snapshot['jurisdiction_name_at_registration'] ?? null;
            }
            if (!$subCityName && ($snapshot['jurisdiction_type_code'] ?? '') === 'sub_city') {
                $subCityName = $snapshot['jurisdiction_name_at_registration'] ?? null;
            }
            if (!$kebeleName && isset($snapshot['parent_name_at_registration'])) {
                $kebeleName = $snapshot['parent_name_at_registration'];
            }
        }

        return [
            'id' => $this->id,
            'residency_type' => $this->residency_type,
            'started_at' => $this->started_at,
            'ended_at' => $this->ended_at,
            'status' => $this->status,
            'verification_level' => $this->verification_level,
            'property' => $this->whenLoaded('property', function () {
                return [
                    'id' => $this->property->id,
                    'full_code' => $this->property->full_code,
                ];
            }),
            'kebele_name' => $kebeleName,
            'woreda_name' => $woredaName,
            'sub_city_name' => $subCityName,
        ];
    }
}
