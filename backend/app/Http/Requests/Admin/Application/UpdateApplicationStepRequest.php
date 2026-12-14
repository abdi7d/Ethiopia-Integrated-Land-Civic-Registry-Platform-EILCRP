<?php

namespace App\Http\Requests\Admin\Application;

use App\Enums\ApplicationStepStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateApplicationStepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy checked in controller via $this->authorize('transition', $step->application)
    }

    public function rules(): array
    {
        return [
            'status' => [
                'required',
                'string',
                Rule::in(array_map(fn ($s) => $s->value, ApplicationStepStatus::cases())),
            ],
            'officer_note' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'status.required' => 'A step status is required.',
            'status.in'       => 'The requested step status is not valid.',
        ];
    }
}
