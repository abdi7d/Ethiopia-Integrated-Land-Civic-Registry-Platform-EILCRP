<?php

namespace App\Http\Requests\Admin\PropertyRegistry;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePropertyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $property = $this->route('property');
        $propertyModel = $property instanceof \App\Models\Property
            ? $property
            : \App\Models\Property::withoutGlobalScopes()->find($property);

        return [
            'property_type_id' => [
                'nullable',
                'integer',
                'exists:property_types,id',
            ],
            'road_id' => 'nullable|integer|exists:roads,id',
            'property_number' => [
                'nullable',
                'integer',
                'min:1',
                // Must be unique within the jurisdiction (excluding self)
                Rule::unique('properties', 'property_number')
                    ->where(fn ($q) => $q->where('jurisdiction_public_id', $propertyModel?->jurisdiction_public_id))
                    ->ignore($propertyModel?->id),
            ],
            'latitude'             => 'nullable|numeric|between:-90,90',
            'longitude'            => 'nullable|numeric|between:-180,180',
            'land_area_sqm'        => 'nullable|numeric|min:0',
            'total_floors'         => 'nullable|integer|min:0',
            'basement_floors'      => 'nullable|integer|min:0',
            'year_of_construction'=> 'nullable|integer|min:1800|max:' . date('Y'),
            'structure_type'       => 'nullable|string|max:50',
            'physical_condition'   => 'nullable|string|max:50',
            'construction_status'  => 'nullable|string|max:50',
            'water_utility_id'     => 'nullable|string|max:50',
            'electricity_utility_id'=> 'nullable|string|max:50',
            'is_multi_unit'        => 'nullable|boolean',
            'dynamic_data'         => 'nullable|array',
            'metadata'             => 'nullable|array',
        ];
    }

    public function messages(): array
    {
        return [
            'property_type_id.exists' => 'The selected property type does not exist.',
            'property_number.unique'  => 'This property number is already registered in this jurisdiction.',
        ];
    }
}
