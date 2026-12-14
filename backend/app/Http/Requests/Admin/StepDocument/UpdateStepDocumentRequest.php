<?php

namespace App\Http\Requests\Admin\StepDocument;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStepDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'is_required'        => 'nullable|boolean',
            'max_file_size_kb'   => 'nullable|integer|min:1',
            'allowed_file_types' => 'nullable|array',
            'allowed_file_types.*' => 'string|in:pdf,jpg,jpeg,png,webp,doc,docx',
        ];
    }
}
