<?php

namespace App\Http\Requests\Admin\HouseRegistration\Jurisdiction;

use App\Models\Jurisdiction;
use App\Models\JurisdictionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreJurisdictionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->boundary_geojson)) {
            $decoded = json_decode($this->boundary_geojson, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $this->merge(['boundary_geojson' => $decoded]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'name'      => 'required|string|max:255',
            'type'      => [
                'required',
                'string',
                Rule::when(
                    JurisdictionType::query()->exists(),
                    Rule::exists('jurisdiction_types', 'code')
                ),
            ],
            'road_id'   => 'nullable|integer|exists:roads,id',
            'parent_id' => [
                'nullable',
                'integer',
                'exists:jurisdictions,id',
                // Custom validation: check parent-child type rules from DB
                function ($attribute, $value, $fail) {
                    $typeCode = $this->input('type');
                    if (! $typeCode) {
                        return;
                    }

                    $childType = JurisdictionType::where('code', $typeCode)->first();
                    if (! $childType) {
                        return;
                    }

                    $allowedParentTypes = $childType->allowedParents()->pluck('code')->toArray();

                    // Root level types (no allowed parents configured)
                    if (empty($allowedParentTypes)) {
                        if ($value !== null) {
                            $fail("A '{$childType->name}' jurisdiction is configured as a root node and cannot have a parent.");
                        }
                        return;
                    }

                    // Non-root types require a valid parent
                    if ($value === null) {
                        $fail("A '{$childType->name}' jurisdiction requires a parent jurisdiction.");
                        return;
                    }

                    $parent = Jurisdiction::find($value);
                    if ($parent && ! in_array($parent->type, $allowedParentTypes, true)) {
                        $allowedNames = JurisdictionType::whereIn('code', $allowedParentTypes)->pluck('name')->implode(', ');
                        $fail("A '{$childType->name}' can only be created under: {$allowedNames}. The selected parent is a '{$parent->type}'.");
                    }
                },
            ],
            'code' => [
                'required',
                'string',
                'max:20',
                'regex:/^[A-Z0-9-]{1,20}$/',
                Rule::unique('jurisdictions', 'code')->where(
                    fn ($q) => $q->where('parent_id', $this->input('parent_id'))
                ),
            ],
            'latitude'  => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'is_active' => 'nullable|boolean',

            // Profile nested fields
            'profile'                    => 'nullable|array',
            'profile.area_km2'           => 'nullable|numeric|min:0',
            'profile.population'         => 'nullable|integer|min:0',
            'profile.population_year'    => 'nullable|integer|min:1900|max:2100',
            'profile.elevation_m'        => 'nullable|integer',
            'profile.established_year'   => 'nullable|integer|min:1000|max:2100',
            'profile.timezone'           => 'nullable|string|max:50',
            'profile.data_source'        => 'nullable|string|max:200',
            'profile.office_address'     => 'nullable|string|max:255',
            'profile.boundary_segments'       => 'nullable|array',
            'profile.boundary_segments.*.direction' => 'nullable|string|max:50',
            'profile.boundary_segments.*.feature_type' => 'nullable|string|max:150',
            'profile.boundary_segments.*.neighbor_id'  => 'nullable|integer',
            'profile.boundary_segments.*.neighbor_name' => 'nullable|string|max:255',
            'profile.boundary_segments.*.legal_status'  => 'nullable|string|max:100',
            'profile.boundary_segments.*.monument_pillars' => 'nullable|string|max:255',
            'profile.boundary_segments.*.notes' => 'nullable|string|max:500',
            'profile.bordering_names'         => 'nullable|array',
            'profile.bordering_names.*'  => 'string|max:100',
            'profile.portal_tagline'       => 'nullable|string|max:255',
            'profile.portal_description'   => 'nullable|string',
            'profile.portal_vision'        => 'nullable|string|max:500',
            'profile.portal_banner_url'    => 'nullable|string|max:500',
            'profile.portal_announcements' => 'nullable|array',
            'profile.portal_links'         => 'nullable|array',
            'profile.portal_is_published'  => 'nullable|boolean',

            // Spatial boundary — accept the full GeoJSON object as-is
            'boundary_geojson'      => 'nullable|array',
            'boundary_geojson.type' => 'nullable|string|in:FeatureCollection,Feature,Polygon,MultiPolygon',
            'boundary_geojson.*'    => 'sometimes',
        ];
    }

    public function messages(): array
    {
        return [
            'type.exists'      => 'The selected jurisdiction type is not valid.',
            'parent_id.exists' => 'The selected parent jurisdiction does not exist.',
            'code.unique'      => 'This code is already used by another jurisdiction under the same parent.',
            'code.regex'       => 'Code must contain only uppercase letters, numbers, and hyphens (e.g. ET, OR, W01).',
        ];
    }
}
