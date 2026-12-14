<?php

namespace App\Http\Requests\Admin\Service;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $serviceId = $this->route('service')?->id ?? $this->route('service');

        return [
            'category_id' => 'nullable|integer|exists:service_categories,id',
            'name'        => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('services', 'name')->ignore($serviceId),
            ],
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
            'days_max.gte'       => 'Maximum days must be greater than or equal to minimum days.',
        ];
    }
}
