<?php

namespace App\Http\Requests\Admin\ServiceStep;

use Illuminate\Foundation\Http\FormRequest;

class UpdateServiceStepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'step_order'         => 'nullable|integer|min:1',
            'title'              => 'nullable|string|max:255',
            'instructions'       => 'nullable|string',
            'step_type'          => 'nullable|string|max:100',
            'office_name'        => 'nullable|string|max:255',
            'office_location'    => 'nullable|string|max:255',
            // office_contacts is a key-value object: { "phone": "...", "email": "..." }
            // null explicitly clears all contacts; omitting the field keeps existing value
            'office_contacts'    => 'nullable|array',
            'office_contacts.*'  => 'nullable|string|max:255',
            'is_optional'        => 'nullable|boolean',
        ];
    }
}
