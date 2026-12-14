<?php

namespace App\Http\Requests\Admin\Service;

use Illuminate\Foundation\Http\FormRequest;

class StoreServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category_id' => 'required|integer|exists:service_categories,id',
            'name'        => 'required|string|max:255|unique:services,name',
            'summary'     => 'nullable|string|max:500',
            'description' => 'nullable|string',
            'days_min'    => 'nullable|integer|min:0',
            'days_max'    => 'nullable|integer|min:0|gte:days_min',
            'fee'         => 'nullable|numeric|min:0',
            'is_active'   => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'category_id.exists' => 'The selected category does not exist.',
            'name.unique'        => 'A service with this name already exists.',
            'days_max.gte'       => 'Maximum days must be greater than or equal to minimum days.',
        ];
    }
}
