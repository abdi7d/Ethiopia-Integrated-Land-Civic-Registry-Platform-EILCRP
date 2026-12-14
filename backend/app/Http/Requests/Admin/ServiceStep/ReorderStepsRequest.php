<?php

namespace App\Http\Requests\Admin\ServiceStep;

use Illuminate\Foundation\Http\FormRequest;

class ReorderStepsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'steps'            => 'required|array|min:1',
            'steps.*.id'       => 'required|integer|exists:service_steps,id',
            'steps.*.step_order' => 'required|integer|min:1',
        ];
    }

    public function messages(): array
    {
        return [
            'steps.required'             => 'Steps array is required.',
            'steps.*.id.exists'          => 'One or more step IDs are invalid.',
            'steps.*.step_order.required' => 'Each step must have a step_order.',
        ];
    }
}
