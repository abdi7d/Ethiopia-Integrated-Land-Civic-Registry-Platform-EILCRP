<?php

namespace App\Http\Requests\Admin\ServiceStep;

use Illuminate\Foundation\Http\FormRequest;

class StoreServiceStepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'step_order'         => 'nullable|integer|min:1',
            'title'              => 'required|string|max:255',
            'instructions'       => 'nullable|string',
            'step_type'          => 'required|string|max:100',
            'office_name'        => 'nullable|string|max:255',
            'office_location'    => 'nullable|string|max:255',
            // office_contacts is a key-value object: { "phone": "...", "email": "..." }
            // Validate as array; individual string values validated with wildcard
            'office_contacts'    => 'nullable|array',
            'office_contacts.*'  => 'nullable|string|max:255',
            'is_optional'        => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required'     => 'Step title is required.',
            'step_type.required' => 'Step type is required.',
        ];
    }
}
