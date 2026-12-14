<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyTypeFormSchemaResource;
use App\Http\Resources\PropertyTypeHistoryResource;
use App\Http\Resources\PropertyTypeResource;
use App\Models\PropertyCategory;
use App\Models\PropertyType;
use App\Services\PropertyDynamicDataValidator;
use App\Services\PropertyTypeSchemaService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PropertyTypeController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly PropertyDynamicDataValidator $dynamicDataValidator,
    ) {}

    /**
     * GET /admin/property-types
     * List all property types, optionally filtered by category or active status.
     */
    public function index(): JsonResponse
    {
        $query = PropertyType::with('category')->ordered();

        if ($categoryId = request('category_id')) {
            $query->inCategory((int) $categoryId);
        }

        if (request()->has('is_active')) {
            $query->where('is_active', filter_var(request('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        return $this->sendResponse(
            PropertyTypeResource::collection($query->get())->resolve(),
            'Property types retrieved successfully'
        );
    }

    /**
     * POST /admin/property-types
     * Create a new property type.
     */
    public function store(): JsonResponse
    {
        $data = request()->validate([
            'property_category_id'        => ['required', 'integer', 'exists:property_categories,id'],
            'code'                        => ['required', 'string', 'max:50', 'unique:property_types,code'],
            'name'                        => ['required', 'string', 'max:100'],
            'name_am'                     => ['nullable', 'string', 'max:100'],
            'name_om'                     => ['nullable', 'string', 'max:100'],
            'description'                 => ['nullable', 'string'],
            'description_am'              => ['nullable', 'string'],
            'description_om'              => ['nullable', 'string'],
            'is_active'                   => ['boolean'],
            'supports_units'              => ['boolean'],
            'generates_residency_ledger'  => ['boolean'],
            'requires_title_deed'         => ['boolean'],
            'verification_workflow'       => ['string', 'in:standard_crosscheck,institutional_principal'],
            'default_units'               => ['nullable', 'array'],
            'default_units.*.unit_number' => ['required', 'string', 'max:50'],
            'default_units.*.unit_type'   => ['required', 'in:residential,commercial,storage,mixed'],
            'default_units.*.floor_number'=> ['nullable', 'integer'],
            'default_units.*.area_sqm'    => ['nullable', 'numeric', 'min:0'],
            'sort_order'                  => ['integer', 'min:0'],
        ]);

        // Verify category is active
        $category = PropertyCategory::findOrFail($data['property_category_id']);
        if (! $category->is_active) {
            return $this->sendError('Cannot create a property type under an inactive category.', [], 422);
        }

        $isResidential = $data['generates_residency_ledger'] ?? true;
        $schemaService = app(\App\Services\PropertyTypeSchemaService::class);
        $defaultConfig = $isResidential
            ? $schemaService->getResidentialDefaultConfig()
            : $schemaService->getNonResidentialDefaultConfig();

        $propertyType = PropertyType::create(array_merge($data, [
            'schema_version'             => 1,
            'is_active'                  => $data['is_active'] ?? true,
            'supports_units'             => $data['supports_units'] ?? false,
            'generates_residency_ledger' => $isResidential,
            'requires_title_deed'        => $data['requires_title_deed'] ?? true,
            'verification_workflow'      => $data['verification_workflow'] ?? 'standard_crosscheck',
            'default_units'              => $data['default_units'] ?? null,
            'sort_order'                 => $data['sort_order'] ?? 0,
            'field_config'               => $defaultConfig,
        ]));

        $propertyType->load('category');

        // Replicate category membership rules for this new property subtype
        $categoryCode = $propertyType->category?->code ?? ($isResidential ? 'residential' : 'commercial');
        $existingRules = \App\Models\PropertyMembershipRule::where('property_category_code', $categoryCode)->get()->unique('resident_type');
        foreach ($existingRules as $rule) {
            \App\Models\PropertyMembershipRule::updateOrInsert(
                [
                    'property_type_definition_id' => $propertyType->id,
                    'resident_type'               => $rule->resident_type,
                ],
                [
                    'description'            => $rule->description,
                    'requires_approval'      => $rule->requires_approval,
                    'is_primary_role'        => $rule->is_primary_role,
                    'generates_digital_id'   => $rule->generates_digital_id,
                    'digital_id_type_code'   => $rule->digital_id_type_code,
                    'property_category_code' => $categoryCode,
                ]
            );
        }

        return $this->sendResponse(
            new PropertyTypeResource($propertyType),
            'Property type created successfully',
            201
        );
    }

    /**
     * GET /admin/property-types/{propertyType}
     */
    public function show(PropertyType $propertyType): JsonResponse
    {
        $propertyType->load('category');

        return $this->sendResponse(
            new PropertyTypeResource($propertyType),
            'Property type retrieved successfully'
        );
    }

    /**
     * PUT /admin/property-types/{propertyType}
     * Update a property type's name, description, active status, or sort order.
     */
    public function update(PropertyType $propertyType): JsonResponse
    {
        $data = request()->validate([
            'property_category_id'        => ['sometimes', 'integer', 'exists:property_categories,id'],
            'code'                        => ['sometimes', 'string', 'max:50', Rule::unique('property_types', 'code')->ignore($propertyType->id)],
            'name'                        => ['sometimes', 'string', 'max:100'],
            'name_am'                     => ['nullable', 'string', 'max:100'],
            'name_om'                     => ['nullable', 'string', 'max:100'],
            'description'                 => ['nullable', 'string'],
            'description_am'              => ['nullable', 'string'],
            'description_om'              => ['nullable', 'string'],
            'is_active'                   => ['sometimes', 'boolean'],
            'supports_units'              => ['sometimes', 'boolean'],
            'generates_residency_ledger'  => ['sometimes', 'boolean'],
            'requires_title_deed'         => ['sometimes', 'boolean'],
            'verification_workflow'       => ['sometimes', 'string', 'in:standard_crosscheck,institutional_principal'],
            'default_units'               => ['nullable', 'array'],
            'default_units.*.unit_number' => ['required', 'string', 'max:50'],
            'default_units.*.unit_type'   => ['required', 'in:residential,commercial,storage,mixed'],
            'default_units.*.floor_number'=> ['nullable', 'integer'],
            'default_units.*.area_sqm'    => ['nullable', 'numeric', 'min:0'],
            'sort_order'                  => ['sometimes', 'integer', 'min:0'],
        ]);

        $propertyType->update($data);
        $propertyType->load('category');

        // Invalidate cached form schema
        Cache::forget("property_type_schema_{$propertyType->id}");

        return $this->sendResponse(
            new PropertyTypeResource($propertyType),
            'Property type updated successfully'
        );
    }

    /**
     * DELETE /admin/property-types/{propertyType}
     * Soft-delete a property type. Cannot delete if it has active properties.
     */
    public function destroy(PropertyType $propertyType): JsonResponse
    {
        if ($propertyType->properties()->exists()) {
            return $this->sendError(
                'Cannot delete a property type that has registered properties. Deactivate it instead.',
                [],
                422
            );
        }

        $propertyType->delete();
        Cache::forget("property_type_schema_{$propertyType->id}");

        return $this->sendResponse(null, 'Property type deleted successfully');
    }

    /**
     * GET /admin/property-types/{propertyType}/form-schema
     * Returns the dynamic intake form schema (type metadata, sections, unsectioned_fields)
     * used by PropertyFormPage to render intake forms.
     */
    public function formSchema(PropertyType $propertyType): JsonResponse
    {
        $data = Cache::remember(
            "property_type_schema_{$propertyType->id}",
            300,
            function () use ($propertyType) {
                $propertyType->load([
                    'category',
                    'sections' => fn ($q) => $q->active()->ordered(),
                    'sections.fields' => fn ($q) => $q->active()->ordered(),
                    'fields' => fn ($q) => $q->active()->ordered(),
                ]);

                return (new PropertyTypeFormSchemaResource($propertyType))->resolve();
            }
        );

        $data = $this->normalizeSchemaArrays($data);

        return $this->sendResponse($data, 'Property type form schema retrieved successfully');
    }

    /**
     * GET /admin/property-types/{propertyType}/full-schema
     * Returns the complete authoritative 4-section schema for a property type.
     * Delegates to PropertyTypeSchemaService — result is cached and domain-aware.
     */
    public function fullSchema(PropertyType $propertyType): JsonResponse
    {
        $schema = app(PropertyTypeSchemaService::class)->getFullSchema(
            $propertyType->load(['category', 'fields', 'sections'])
        );

        return $this->sendResponse($schema, 'Property type full schema retrieved successfully');
    }

    private function normalizeSchemaArrays(array $data): array
    {
        if (isset($data['sections']) && is_array($data['sections'])) {
            $data['sections'] = array_values($data['sections']);
            foreach ($data['sections'] as &$section) {
                if (isset($section['fields']) && is_array($section['fields'])) {
                    $section['fields'] = array_values($section['fields']);
                }
            }
        }
        if (isset($data['unsectioned_fields']) && is_array($data['unsectioned_fields'])) {
            $data['unsectioned_fields'] = array_values($data['unsectioned_fields']);
        }
        return $data;
    }

    /**
     * PUT /admin/property-types/{propertyType}/schema-config
     * Persists a single field toggle (enabled/disabled) into field_config JSON column.
     * Locked fields will return a 422 validation error.
     *
     * Request body: { "section": "physical_specs|stakeholder_identity", "key": "total_floors", "enabled": false }
     */
    public function updateSchemaConfig(PropertyType $propertyType): JsonResponse
    {
        $data = request()->validate([
            'section' => ['required', 'string', 'in:physical_specs,stakeholder_identity'],
            'key'     => ['required', 'string', 'regex:/^[a-z_]+$/'],
            'enabled' => ['required', 'boolean'],
        ]);

        try {
            $schema = app(PropertyTypeSchemaService::class)->updateSchemaConfig(
                $propertyType,
                $data['section'],
                $data['key'],
                (bool) $data['enabled']
            );

            return $this->sendResponse($schema, 'Schema configuration updated successfully');
        } catch (\InvalidArgumentException $e) {
            return $this->sendError($e->getMessage(), [], 422);
        }
    }

    /**
     * GET /admin/property-types/{propertyType}/history
     */
    public function history(PropertyType $propertyType): JsonResponse
    {
        $perPage   = min((int) request('per_page', 15), 100);
        $paginator = $propertyType->histories()
            ->with('changedBy')
            ->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            PropertyTypeHistoryResource::collection($paginator->items()),
            'Property type history retrieved successfully'
        );
    }
}
