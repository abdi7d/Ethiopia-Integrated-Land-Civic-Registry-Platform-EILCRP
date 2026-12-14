<?php

namespace App\Http\Requests\Admin\ServiceCategory;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServiceCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $categoryId = $this->route('service_category');

        return [
            'name' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('service_categories', 'name')->ignore($categoryId),
            ],
            'icon'        => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048',
            'remove_icon' => 'nullable|boolean',
            'sort_order'  => 'nullable|integer|min:0',
            'is_active'   => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'icon.image' => 'The icon must be an image file.',
            'icon.max'   => 'The icon image must not exceed 2MB.',
        ];
    }
}
