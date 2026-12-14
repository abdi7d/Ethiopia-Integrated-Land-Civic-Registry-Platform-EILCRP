<?php

namespace App\Http\Requests\Admin\PropertyRegistry;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Models\Road;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StorePropertyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'jurisdiction_public_id' => [
                'required',
                'string',
                'size:36',
            ],
            'boundary_version_public_id' => [
                'nullable',
                'string',
                'size:36',
            ],
            'property_type_id' => [
                'required',
                'integer',
                'exists:property_types,id',
            ],
            'property_number' => [
                'nullable',
                'integer',
                'min:1',
                // Uniqueness within the terminal jurisdiction
                Rule::unique('properties', 'property_number')->where(
                    fn ($q) => $q->where('jurisdiction_public_id', $this->input('jurisdiction_public_id'))
                ),
            ],
            'road_id' => [
                'nullable',
                'integer',
                'exists:roads,id',
                function ($attribute, $value, $fail) {
                    if (!$value) return;
                    $jurPublicId = $this->input('jurisdiction_public_id');
                    if (!$jurPublicId) return;

                    $road = Road::withoutGlobalScopes()->find((int) $value);
                    if (!$road) return;

                    $registryClient = app(JurisdictionRegistryClient::class);
                    $ancestorPublicIds = $registryClient->getAncestorPublicIds($jurPublicId);
                    if (empty($ancestorPublicIds)) {
                        $ancestorPublicIds = [$jurPublicId];
                    }

                    $servedPublicIds = DB::table('road_jurisdiction')
                        ->where('road_id', $road->id)
                        ->pluck('jurisdiction_public_id')
                        ->filter()
                        ->all();

                    $allRoadPublicIds = array_filter(array_merge([$road->jurisdiction_public_id], $servedPublicIds));

                    if (empty(array_intersect($allRoadPublicIds, $ancestorPublicIds))) {
                        $fail('The selected road does not serve this property jurisdiction area.');
                    }
                },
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
            'units'                             => 'nullable|array',
            'units.*.parent_id'                 => 'nullable|integer|exists:property_units,id',
            'units.*.property_category_id'      => 'nullable|integer|exists:property_categories,id',
            'units.*.property_type_id'          => 'nullable|integer|exists:property_types,id',
            'units.*.unit_number'               => 'required_with:units|string|max:50',
            'units.*.unit_name'                 => 'nullable|string|max:100',
            'units.*.unit_type'                 => 'nullable|string|max:50',
            'units.*.floor_number'              => 'nullable|integer',
            'units.*.area_sqm'                  => 'nullable|numeric|min:0',
            'units.*.undivided_land_share_pct'   => 'nullable|numeric|between:0,100',
            'units.*.room_count'                => 'nullable|integer|min:0',
            'units.*.bathroom_count'            => 'nullable|integer|min:0',
            'units.*.sub_meter_water'           => 'nullable|string|max:50',
            'units.*.sub_meter_electricity'     => 'nullable|string|max:50',
            'units.*.tin_number'                => 'nullable|string|max:30',
            'units.*.business_license_no'       => 'nullable|string|max:50',
            'units.*.lease_contract_no'         => 'nullable|string|max:50',
            'dynamic_data'         => 'nullable|array',
            'metadata'             => 'nullable|array',
            'status'               => 'nullable|string|in:draft,pending,active',
        ];
    }

    public function messages(): array
    {
        return [
            'jurisdiction_public_id.required' => 'A terminal jurisdiction is required.',
            'property_type_id.required'       => 'A property type is required.',
            'property_type_id.exists'         => 'The selected property type does not exist.',
            'property_number.unique'          => 'This property number is already registered in the selected jurisdiction.',
        ];
    }
}
