<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyTypeFormSchemaResource extends JsonResource
{
    /**
     * Full form schema for a property type.
     * Used by the frontend to dynamically render the data entry form.
     *
     * Structure:
     * {
     *   "type": { id, code, name, schema_version, category },
     *   "sections": [
     *     {
     *       "id": 1,
     *       "section_key": "general_information",
     *       "label": "General Information",
     *       "sort_order": 1,
     *       "fields": [
     *         {
     *           "id": 1,
     *           "field_code": "school_name",
     *           "label": "School Name",
     *           "field_type": "text",
     *           "placeholder": "Enter school name",
     *           "help_text": null,
     *           "is_required": true,
     *           "is_public": true,
     *           "options": null,
     *           "validation_rules": null,
     *           "conditional_logic": null,
     *           "sort_order": 1
     *         }
     *       ]
     *     }
     *   ]
     * }
     */
    public function toArray(Request $request): array
    {
        // Build sections with their fields
        $sections = $this->sections
            ->where('is_active', true)
            ->map(function ($section) {
                return [
                    'id'          => $section->id,
                    'section_key' => $section->section_key,
                    'label'       => $section->label,
                    'label_am'    => $section->label_am,
                    'label_om'    => $section->label_om,
                    'sort_order'  => $section->sort_order,
                    'fields'      => $section->fields
                        ->where('is_active', true)
                        ->map(fn ($field) => $this->formatField($field))
                        ->values()
                        ->all(), // Convert Collection to plain PHP array
                ];
            })
            ->values()
            ->all(); // Convert Collection to plain PHP array

        // Fields not assigned to any section
        $unsectionedFields = $this->fields
            ->where('is_active', true)
            ->whereNull('section_id')
            ->map(fn ($field) => $this->formatField($field))
            ->values()
            ->all(); // Convert Collection to plain PHP array

        return [
            'type' => [
                'id'                         => $this->id,
                'code'                       => $this->code,
                'name'                       => $this->name,
                'name_am'                    => $this->name_am,
                'name_om'                    => $this->name_om,
                'description'                => $this->description,
                'description_am'             => $this->description_am,
                'description_om'             => $this->description_om,
                'schema_version'             => $this->schema_version,
                'supports_units'             => (bool) $this->supports_units,
                'generates_residency_ledger' => (bool) ($this->generates_residency_ledger ?? true),
                'requires_title_deed'        => (bool) ($this->requires_title_deed ?? true),
                'verification_workflow'      => $this->verification_workflow ?? 'standard_crosscheck',
                'default_units'              => $this->default_units ?? [],
                'category'                   => $this->relationLoaded('category') ? [
                    'id'      => $this->category->id,
                    'code'    => $this->category->code,
                    'name'    => $this->category->name,
                    'name_am' => $this->category->name_am,
                    'name_om' => $this->category->name_om,
                ] : null,
            ],
            'sections'           => $sections,
            'unsectioned_fields' => $unsectionedFields,
        ];
    }

    private function formatField($field): array
    {
        return [
            'id'                => $field->id,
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
            'is_public'         => $field->is_public,
            'options'           => $field->options,
            'validation_rules'  => $field->validation_rules,
            'conditional_logic' => $field->conditional_logic,
            'sort_order'        => $field->sort_order,
        ];
    }
}
