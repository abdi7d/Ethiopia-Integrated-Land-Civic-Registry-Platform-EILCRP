<?php

namespace App\Http\Requests\Citizen;

use App\Models\Service;
use App\Models\ServiceIntakeField;
use Illuminate\Foundation\Http\FormRequest;

class SubmitApplicationRequest extends FormRequest
{
    /**
     * Only authenticated users may submit applications.
     * The auth:sanctum middleware handles the redirect/401 before this runs.
     */
    public function authorize(): bool
    {
        return auth()->check();
    }

    /**
     * Build validation rules dynamically from the service's intake fields
     * and step-1 document requirements.
     *
     * Intake field keys:   intake_fields.{field_key}
     * Step-1 doc keys:     step_documents.{document_id}
     */
    public function rules(): array
    {
        /** @var Service $service */
        $service = $this->route('service');

        $rules = [];

        // ── Intake field rules ────────────────────────────────────────────────
        $intakeFields = $service->intakeFields()->get();

        foreach ($intakeFields as $field) {
            $key        = "intake_fields.{$field->field_key}";
            $fieldRules = $this->rulesForField($field);
            $rules[$key] = $fieldRules;
        }

        // ── Step-1 document rules ─────────────────────────────────────────────
        $firstStep = $service->steps()->with('documents')->orderBy('step_order')->first();

        if ($firstStep) {
            foreach ($firstStep->documents as $document) {
                $key        = "step_documents.{$document->id}";
                $fieldRules = $this->rulesForStepDocument($document);
                $rules[$key] = $fieldRules;
            }
        }

        return $rules;
    }

    /**
     * Build human-readable attribute names for error messages.
     */
    public function attributes(): array
    {
        /** @var Service $service */
        $service = $this->route('service');
        $attrs   = [];

        foreach ($service->intakeFields()->get() as $field) {
            $attrs["intake_fields.{$field->field_key}"] = $field->label;
        }

        $firstStep = $service->steps()->with('documents')->orderBy('step_order')->first();
        if ($firstStep) {
            foreach ($firstStep->documents as $document) {
                $attrs["step_documents.{$document->id}"] = $document->name;
            }
        }

        return $attrs;
    }

    // ─── Private helpers ─────────────────────────────────────────────────────

    /**
     * Build the validation rule array for a single intake field.
     *
     * @return array<int, string>
     */
    private function rulesForField(ServiceIntakeField $field): array
    {
        $required = $field->is_required ? 'required' : 'nullable';
        $extra    = $field->validation_rules ?? [];

        return match($field->field_type) {
            'text', 'textarea' => array_values(array_filter([
                $required,
                'string',
                isset($extra['min']) ? "min:{$extra['min']}" : null,
                isset($extra['max']) ? "max:{$extra['max']}" : null,
            ])),

            'number' => array_values(array_filter([
                $required,
                'numeric',
                isset($extra['min']) ? "min:{$extra['min']}" : null,
                isset($extra['max']) ? "max:{$extra['max']}" : null,
            ])),

            'date' => [$required, 'date'],

            'select' => array_values(array_filter([
                $required,
                'string',
                ! empty($field->options)
                    ? 'in:' . implode(',', $field->options)
                    : null,
            ])),

            'checkbox' => [$required, 'boolean'],

            'file', 'image', 'photo' => array_values(array_filter([
                $required,
                'file',
                ! empty($field->allowed_file_types)
                    ? 'mimes:' . implode(',', $field->allowed_file_types)
                    : null,
                $field->max_file_size_kb
                    ? "max:{$field->max_file_size_kb}"
                    : null,
            ])),

            default => [$required, 'string'],
        };
    }

    /**
     * Build the validation rule array for a step-1 document upload.
     * Uses per-step pivot overrides, falling back to document defaults.
     */
    private function rulesForStepDocument(mixed $document): array
    {
        $isRequired = $document->pivot->is_required ?? true;
        $required   = $isRequired ? 'required' : 'nullable';

        // Per-step overrides take precedence over document defaults
        $allowedTypes = $document->pivot->allowed_file_types
            ?? $document->allowed_file_types
            ?? [];

        $maxKb = $document->pivot->max_file_size_kb
            ?? $document->max_file_size_kb
            ?? null;

        return array_values(array_filter([
            $required,
            'file',
            ! empty($allowedTypes) ? 'mimes:' . implode(',', $allowedTypes) : null,
            $maxKb ? "max:{$maxKb}" : null,
        ]));
    }
}
