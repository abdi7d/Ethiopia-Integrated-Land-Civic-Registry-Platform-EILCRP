<?php

namespace App\Services;

use App\Models\PropertyTypeField;
use Illuminate\Support\Collection;

class PropertyDynamicDataValidator
{
    /**
     * Load all active, non-deleted fields for a property type.
     * Results are cached per type — invalidated by PropertyTypeObserver
     * and PropertyTypeFieldObserver on any schema change.
     *
     * Cache key: property_type_schema_{id}
     */
    public function resolveActiveFields(int $propertyTypeId): Collection
    {
        // Query directly — do not cache Eloquent model instances here.
        // Caching raw models causes deserialization issues (plain arrays instead
        // of model objects) that break property access like $field->field_code.
        // The form-schema endpoint has its own separate cache for the API response.
        return PropertyTypeField::where('property_type_id', $propertyTypeId)
            ->active()
            ->ordered()
            ->get();
    }

    /**
     * Validate dynamic_data against the live field schema for a property type.
     *
     * Returns an array of errors keyed as "dynamic_data.{field_code}".
     * An empty array means validation passed.
     *
     * @param  array  $data           The submitted dynamic_data values
     * @param  int    $propertyTypeId The property type to validate against
     * @return array<string, string[]> Errors keyed as dynamic_data.{field_code}
     */
    public function validate(array $data, int $propertyTypeId): array
    {
        $fields = $this->resolveActiveFields($propertyTypeId);
        $errors = [];

        foreach ($fields as $field) {
            // Skip fields hidden by conditional logic
            if (! $this->evaluateConditionalLogic($data, $field)) {
                continue;
            }

            $value = $data[$field->field_code] ?? null;
            $fieldErrors = [];

            // Required check
            if ($field->is_required && ($value === null || $value === '')) {
                $fieldErrors[] = "The {$field->label} field is required.";
            }

            // Only validate further if a value was provided
            if ($value !== null && $value !== '') {
                $fieldErrors = array_merge(
                    $fieldErrors,
                    $this->validateFieldValue($field, $value)
                );
            }

            if (! empty($fieldErrors)) {
                $errors["dynamic_data.{$field->field_code}"] = $fieldErrors;
            }
        }

        return $errors;
    }

    /**
     * Evaluate whether a field should be shown (and validated) based on its conditional_logic.
     *
     * Returns true if the field should be shown (no condition, or condition is met).
     * Returns false if the field is hidden (condition is not met).
     *
     * Supported operators: equals, not_equals, in, not_in, greater_than, less_than
     *
     * conditional_logic format:
     * {"show_when": {"field": "school_type", "operator": "equals", "value": "private"}}
     */
    public function evaluateConditionalLogic(array $data, PropertyTypeField $field): bool
    {
        $logic = $field->conditional_logic;

        // No conditional logic — always show
        if (empty($logic) || empty($logic['show_when'])) {
            return true;
        }

        $condition   = $logic['show_when'];
        $targetField = $condition['field'] ?? null;
        $operator    = $condition['operator'] ?? 'equals';
        $expected    = $condition['value'] ?? null;
        $actual      = $data[$targetField] ?? null;

        return match ($operator) {
            'equals'       => $actual == $expected,
            'not_equals'   => $actual != $expected,
            'in'           => is_array($expected) && in_array($actual, $expected),
            'not_in'       => is_array($expected) && ! in_array($actual, $expected),
            'greater_than' => is_numeric($actual) && is_numeric($expected) && $actual > $expected,
            'less_than'    => is_numeric($actual) && is_numeric($expected) && $actual < $expected,
            default        => true, // Unknown operator — show the field
        };
    }

    /**
     * Remove keys from $data that have no matching active field_code in the schema.
     * Unknown keys are silently stripped — not rejected.
     *
     * @param  array       $data         The submitted dynamic_data
     * @param  Collection  $activeFields Active fields for the property type
     * @return array       Cleaned data with only known field keys
     */
    public function stripUnknownKeys(array $data, Collection $activeFields): array
    {
        $knownKeys = $activeFields->pluck('field_code')->all();

        return array_intersect_key($data, array_flip($knownKeys));
    }

    /**
     * Validate a single field value against its validation_rules and field_type constraints.
     *
     * @return string[] Array of error messages (empty if valid)
     */
    private function validateFieldValue(PropertyTypeField $field, mixed $value): array
    {
        $errors = [];
        $rules  = $field->validation_rules ?? [];
        $customMsg = ! empty($rules['message']) ? $rules['message'] : null;

        switch ($field->field_type) {
            case 'number':
                if (! is_numeric($value)) {
                    $errors[] = "The {$field->label} must be a number.";
                    break;
                }
                if (isset($rules['min']) && $value < $rules['min']) {
                    $errors[] = $customMsg ?: "The {$field->label} must be at least {$rules['min']}.";
                }
                if (isset($rules['max']) && $value > $rules['max']) {
                    $errors[] = $customMsg ?: "The {$field->label} must not exceed {$rules['max']}.";
                }
                break;

            case 'text':
            case 'textarea':
                if (isset($rules['min_length']) && strlen((string) $value) < $rules['min_length']) {
                    $errors[] = $customMsg ?: "The {$field->label} must be at least {$rules['min_length']} characters.";
                }
                if (isset($rules['max_length']) && strlen((string) $value) > $rules['max_length']) {
                    $errors[] = $customMsg ?: "The {$field->label} must not exceed {$rules['max_length']} characters.";
                }
                if (isset($rules['pattern']) && ! preg_match('/' . $rules['pattern'] . '/', (string) $value)) {
                    $errors[] = $customMsg ?: "The {$field->label} format is invalid.";
                }
                break;

            case 'select':
            case 'radio':
                $allowedValues = array_column($field->options ?? [], 'value');
                if (! in_array($value, $allowedValues, true)) {
                    $errors[] = "The selected {$field->label} is invalid.";
                }
                break;

            case 'multiselect':
            case 'checkbox':
                if (! is_array($value)) {
                    $errors[] = "The {$field->label} must be an array of selected values.";
                    break;
                }
                $allowedValues = array_column($field->options ?? [], 'value');
                foreach ($value as $selected) {
                    if (! in_array($selected, $allowedValues, true)) {
                        $errors[] = "The selected value '{$selected}' for {$field->label} is invalid.";
                    }
                }
                break;

            case 'email':
                if (! filter_var($value, FILTER_VALIDATE_EMAIL)) {
                    $errors[] = "The {$field->label} must be a valid email address.";
                }
                break;

            case 'boolean':
                if (! is_bool($value) && ! in_array($value, [0, 1, '0', '1', 'true', 'false'], true)) {
                    $errors[] = "The {$field->label} must be true or false.";
                }
                break;

            case 'date':
                if (! strtotime((string) $value)) {
                    $errors[] = "The {$field->label} must be a valid date.";
                }
                break;
        }

        return $errors;
    }
}
