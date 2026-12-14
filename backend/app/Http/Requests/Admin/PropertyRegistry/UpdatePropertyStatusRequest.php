<?php

namespace App\Http\Requests\Admin\PropertyRegistry;

use App\Enums\PropertyStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePropertyStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(PropertyStatus::class)],
            'note'   => 'nullable|string|max:500', // optional reason for the status change
        ];
    }

    public function messages(): array
    {
        return [
            'status.required' => 'A status is required.',
            'status.enum'     => 'Invalid status value.',
        ];
    }
}
