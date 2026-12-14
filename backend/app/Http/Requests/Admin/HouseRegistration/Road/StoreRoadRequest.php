<?php

namespace App\Http\Requests\Admin\HouseRegistration\Road;

use App\Models\RoadTypeDefinition;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'jurisdiction_public_id'                => 'required|string|size:36',
            'intersecting_jurisdiction_public_ids'  => 'nullable|array',
            'intersecting_jurisdiction_public_ids.*'=> 'string|size:36',
            'parent_road_id'                        => 'nullable|integer|exists:roads,id',
            'name'                                  => 'required|string|max:255',
            'road_type'                             => ['required', 'string', Rule::in(RoadTypeDefinition::activeCodes())],
            'code'                                  => 'nullable|string|max:30',
            'description'                           => 'nullable|string|max:1000',
            'geometry_wkt'                          => 'nullable|string|max:500000',
            'start_latitude'                        => 'nullable|numeric|between:-90,90',
            'start_longitude'                       => 'nullable|numeric|between:-180,180',
            'end_latitude'                          => 'nullable|numeric|between:-90,90',
            'end_longitude'                         => 'nullable|numeric|between:-180,180',
            'distance_meters'                       => 'nullable|integer',
            'direction'                             => 'nullable|string|max:50',
            'is_active'                             => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        $types = implode(', ', RoadTypeDefinition::activeCodes());
        return [
            'jurisdiction_public_id.required' => 'The jurisdiction public ID is required.',
            'parent_road_id.exists'           => 'The selected parent road does not exist.',
            'road_type.in'                    => $types
                ? "Road type must be one of the defined types: {$types}."
                : 'No road types have been defined yet. Please create road types first.',
        ];
    }
}
