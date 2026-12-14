<?php

namespace App\Http\Requests\Admin\HouseRegistration\Road;

use App\Models\RoadAsset;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoadAssetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('code') && $this->input('code') === '') {
            $this->merge(['code' => null]);
        }
        if ($this->has('notes') && $this->input('notes') === '') {
            $this->merge(['notes' => null]);
        }
    }

    public function rules(): array
    {
        $roadId = $this->route('road')?->id;
        $asset  = $this->route('asset');
        $type   = $this->input('type', $asset?->type);

        return [
            'type'      => ['sometimes', 'string', Rule::in(RoadAsset::TYPES)],
            'name'      => 'sometimes|required|string|max:255',
            'code'      => [
                'nullable',
                'string',
                'max:40',
                Rule::unique('road_assets')
                    ->where(fn ($q) => $q
                        ->where('road_id', $roadId)
                        ->where('type', $type)
                        ->whereNull('deleted_at'))
                    ->ignore($asset?->id),
            ],
            'status'    => ['sometimes', 'string', Rule::in(RoadAsset::STATUSES)],
            'latitude'  => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'notes'     => 'nullable|string|max:1000',
            'meta'      => 'nullable|array',
        ];
    }
}
