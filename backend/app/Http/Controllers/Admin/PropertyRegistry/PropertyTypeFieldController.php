<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Models\PropertyType;
use App\Models\PropertyTypeField;
use App\Models\PropertyTypeFieldSection;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class PropertyTypeFieldController extends Controller
{
    use ApiResponse;

    /**
     * GET /admin/property-types/{propertyType}/fields
     * List all fields for a property type (including inactive).
     */
    public function index(PropertyType $propertyType): JsonResponse
    {
        $fields = $propertyType->fields()
            ->with('section')
            ->orderBy('sort_order')
            ->get();

        return $this->sendResponse(
            $fields->map(fn ($f) => $this->formatField($f)),
            'Fields retrieved successfully'
        );
    }

    /**
     * POST /admin/property-types/{propertyType}/fields
     * Add a new field to a property type.
     */
    public function store(PropertyType $propertyType): JsonResponse
    {
        $data = request()->validate([
            'section_id'        => ['nullable', 'integer', 'exists:property_type_field_sections,id'],
            'target_group'      => ['nullable', 'string', 'in:property_specs,stakeholder_profile'],
            'field_code'        => [
                'required', 'string', 'max:60', 'regex:/^[a-z_]+$/',
                Rule::unique('property_type_fields', 'field_code')
                    ->where('property_type_id', $propertyType->id)
                    ->whereNull('deleted_at'),
            ],
            'label'             => ['required', 'string', 'max:100'],
            'label_am'          => ['nullable', 'string', 'max:100'],
            'label_om'          => ['nullable', 'string', 'max:100'],
            'field_type'        => ['required', Rule::in([
                'text', 'textarea', 'number', 'boolean', 'select', 'multiselect',
                'radio', 'checkbox', 'date', 'phone', 'email', 'gps', 'file', 'image',
            ])],
            'placeholder'       => ['nullable', 'string', 'max:255'],
            'placeholder_am'    => ['nullable', 'string', 'max:255'],
            'placeholder_om'    => ['nullable', 'string', 'max:255'],
            'help_text'         => ['nullable', 'string'],
            'help_text_am'      => ['nullable', 'string'],
            'help_text_om'      => ['nullable', 'string'],
            'is_required'       => ['boolean'],
            'is_searchable'     => ['boolean'],
            'is_public'         => ['boolean'],
            'options'           => ['nullable', 'array'],
            'options.*.value'   => ['required_with:options', 'string'],
            'options.*.label'   => ['required_with:options', 'string'],
            'options.*.label_am'=> ['nullable', 'string'],
            'options.*.label_om'=> ['nullable', 'string'],
            'validation_rules'  => ['nullable', 'array'],
            'conditional_logic' => ['nullable', 'array'],
            'sort_order'        => ['integer', 'min:0'],
            'is_active'         => ['boolean'],
        ]);

        // Validate options required for choice fields
        $choiceFields = ['select', 'multiselect', 'radio', 'checkbox'];
        if (in_array($data['field_type'], $choiceFields) && empty($data['options'])) {
            return $this->sendError(
                "The 'options' field is required for field type '{$data['field_type']}'.",
                [],
                422
            );
        }

        $field = $propertyType->fields()->create(array_merge($data, [
            'property_type_id' => $propertyType->id,
            'target_group'     => $data['target_group']  ?? 'property_specs',
            'is_required'      => $data['is_required']   ?? false,
            'is_searchable'    => $data['is_searchable'] ?? false,
            'is_public'        => $data['is_public']     ?? true,
            'is_active'        => $data['is_active']     ?? true,
            'sort_order'       => $data['sort_order']    ?? 0,
        ]));

        Cache::forget("property_type_schema_{$propertyType->id}");
        Cache::forget("property_type_full_schema_{$propertyType->id}");

        return $this->sendResponse(
            $this->formatField($field->load('section')),
            'Field created successfully',
            201
        );
    }

    /**
     * PUT /admin/property-types/{propertyType}/fields/{field}
     * Update a field definition.
     */
    public function update(PropertyType $propertyType, PropertyTypeField $field): JsonResponse
    {
        // Ensure field belongs to this type
        if ($field->property_type_id !== $propertyType->id) {
            return $this->sendError('Field does not belong to this property type.', [], 404);
        }

        $data = request()->validate([
            'section_id'        => ['nullable', 'integer', 'exists:property_type_field_sections,id'],
            'target_group'      => ['sometimes', 'nullable', 'string', 'in:property_specs,stakeholder_profile'],
            'field_code'        => [
                'sometimes', 'string', 'max:60', 'regex:/^[a-z_]+$/',
                Rule::unique('property_type_fields', 'field_code')
                    ->where('property_type_id', $propertyType->id)
                    ->whereNull('deleted_at')
                    ->ignore($field->id),
            ],
            'label'             => ['sometimes', 'string', 'max:100'],
            'label_am'          => ['nullable', 'string', 'max:100'],
            'label_om'          => ['nullable', 'string', 'max:100'],
            'field_type'        => ['sometimes', Rule::in([
                'text', 'textarea', 'number', 'boolean', 'select', 'multiselect',
                'radio', 'checkbox', 'date', 'phone', 'email', 'gps', 'file', 'image',
            ])],
            'placeholder'       => ['nullable', 'string', 'max:255'],
            'placeholder_am'    => ['nullable', 'string', 'max:255'],
            'placeholder_om'    => ['nullable', 'string', 'max:255'],
            'help_text'         => ['nullable', 'string'],
            'help_text_am'      => ['nullable', 'string'],
            'help_text_om'      => ['nullable', 'string'],
            'is_required'       => ['sometimes', 'boolean'],
            'is_searchable'     => ['sometimes', 'boolean'],
            'is_public'         => ['sometimes', 'boolean'],
            'options'           => ['nullable', 'array'],
            'options.*.value'   => ['required_with:options', 'string'],
            'options.*.label'   => ['required_with:options', 'string'],
            'options.*.label_am'=> ['nullable', 'string'],
            'options.*.label_om'=> ['nullable', 'string'],
            'validation_rules'  => ['nullable', 'array'],
            'conditional_logic' => ['nullable', 'array'],
            'sort_order'        => ['sometimes', 'integer', 'min:0'],
            'is_active'         => ['sometimes', 'boolean'],
        ]);

        $field->update($data);
        Cache::forget("property_type_schema_{$propertyType->id}");
        Cache::forget("property_type_full_schema_{$propertyType->id}");

        return $this->sendResponse(
            $this->formatField($field->load('section')),
            'Field updated successfully'
        );
    }

    /**
     * DELETE /admin/property-types/{propertyType}/fields/{field}
     * Deactivate (or soft-delete) a field definition.
     */
    public function destroy(PropertyType $propertyType, PropertyTypeField $field): JsonResponse
    {
        if ($field->property_type_id !== $propertyType->id) {
            return $this->sendError('Field does not belong to this property type.', [], 404);
        }

        $field->delete();
        Cache::forget("property_type_schema_{$propertyType->id}");
        Cache::forget("property_type_full_schema_{$propertyType->id}");

        return $this->sendResponse(null, 'Field deleted successfully');
    }

    /**
     * GET /admin/property-types/{propertyType}/sections
     */
    public function sections(PropertyType $propertyType): JsonResponse
    {
        $sections = $propertyType->sections()
            ->orderBy('sort_order')
            ->get();

        return $this->sendResponse($sections, 'Sections retrieved successfully');
    }

    /**
     * POST /admin/property-types/{propertyType}/sections
     */
    public function storeSection(PropertyType $propertyType): JsonResponse
    {
        $data = request()->validate([
            'section_key' => [
                'required', 'string', 'max:60', 'regex:/^[a-z_]+$/',
                Rule::unique('property_type_field_sections', 'section_key')
                    ->where('property_type_id', $propertyType->id)
                    ->whereNull('deleted_at'),
            ],
            'label'       => ['required', 'string', 'max:100'],
            'label_am'    => ['nullable', 'string', 'max:100'],
            'label_om'    => ['nullable', 'string', 'max:100'],
            'sort_order'  => ['integer', 'min:0'],
            'is_active'   => ['boolean'],
        ]);

        $section = PropertyTypeFieldSection::create(array_merge($data, [
            'property_type_id' => $propertyType->id,
            'is_active'        => $data['is_active'] ?? true,
            'sort_order'       => $data['sort_order'] ?? 0,
        ]));

        Cache::forget("property_type_schema_{$propertyType->id}");

        return $this->sendResponse($section, 'Section created successfully', 201);
    }

    /**
     * GET /admin/property-types/{propertyType}/global-library
     */
    public function globalLibrary(PropertyType $propertyType): JsonResponse
    {
        $activeCodes = $propertyType->fields()->pluck('field_code')->toArray();

        $allFields = PropertyTypeField::whereNotIn('field_code', $activeCodes)
            ->select([
                'field_code',
                'label',
                'label_am',
                'label_om',
                'field_type',
                'placeholder',
                'placeholder_am',
                'placeholder_om',
                'help_text',
                'help_text_am',
                'help_text_om',
                'is_required',
                'is_searchable',
                'options',
                'validation_rules',
                'conditional_logic',
            ])
            ->groupBy('field_code')
            ->get();

        return $this->sendResponse(
            $allFields,
            'Global field library retrieved successfully'
        );
    }

    /**
     * POST /admin/property-types/{propertyType}/attach-global-field
     */
    public function attachGlobalField(PropertyType $propertyType): JsonResponse
    {
        $data = request()->validate([
            'field_code' => ['required', 'string'],
            'section_id' => ['nullable', 'integer', 'exists:property_type_field_sections,id'],
        ]);

        if ($propertyType->fields()->where('field_code', $data['field_code'])->exists()) {
            return $this->sendError('Field already active in this property type schema.', [], 422);
        }

        $sourceField = PropertyTypeField::where('field_code', $data['field_code'])->first();
        if (!$sourceField) {
            return $this->sendError('Global field definition not found.', [], 404);
        }

        $field = $propertyType->fields()->create([
            'section_id'        => $data['section_id'] ?? null,
            'target_group'      => $sourceField->target_group,
            'field_code'        => $sourceField->field_code,
            'label'             => $sourceField->label,
            'label_am'          => $sourceField->label_am,
            'label_om'          => $sourceField->label_om,
            'field_type'        => $sourceField->field_type,
            'placeholder'       => $sourceField->placeholder,
            'placeholder_am'    => $sourceField->placeholder_am,
            'placeholder_om'    => $sourceField->placeholder_om,
            'help_text'         => $sourceField->help_text,
            'help_text_am'      => $sourceField->help_text_am,
            'help_text_om'      => $sourceField->help_text_om,
            'is_required'       => $sourceField->is_required,
            'is_searchable'     => $sourceField->is_searchable,
            'is_public'         => $sourceField->is_public,
            'options'           => $sourceField->options,
            'validation_rules'  => $sourceField->validation_rules,
            'conditional_logic' => $sourceField->conditional_logic,
            'sort_order'        => $propertyType->fields()->count(),
            'is_active'         => true,
        ]);

        Cache::forget("property_type_schema_{$propertyType->id}");
        Cache::forget("property_type_full_schema_{$propertyType->id}");

        return $this->sendResponse(
            $this->formatField($field->load('section')),
            'Global field enabled successfully',
            201
        );
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private function formatField(PropertyTypeField $field): array
    {
        return [
            'id'                => $field->id,
            'property_type_id'  => $field->property_type_id,
            'section_id'        => $field->section_id,
            'target_group'      => $field->target_group,
            'section'           => $field->section ? [
                'id'          => $field->section->id,
                'section_key' => $field->section->section_key,
                'label'       => $field->section->label,
                'label_am'    => $field->section->label_am,
                'label_om'    => $field->section->label_om,
            ] : null,
            'field_code'        => $field->field_code,
            'label'             => $field->label,
            'label_am'          => $field->label_am,
            'label_om'          => $field->label_om,
            'field_type'        => $field->field_type,
            'placeholder'       => $field->placeholder,
            'placeholder_am'    => $field->placeholder_am,
            'placeholder_om'    => $field->placeholder_om,
            'help_text'         => $field->help_text,
            'help_text_am'      => $field->help_text_am,
            'help_text_om'      => $field->help_text_om,
            'is_required'       => $field->is_required,
            'is_searchable'     => $field->is_searchable,
            'is_public'         => $field->is_public,
            'options'           => $field->options,
            'validation_rules'  => $field->validation_rules,
            'conditional_logic' => $field->conditional_logic,
            'sort_order'        => $field->sort_order,
            'is_active'         => $field->is_active,
            'created_at'        => $field->created_at?->toDateTimeString(),
            'deleted_at'        => $field->deleted_at?->toDateTimeString(),
        ];
    }
}
