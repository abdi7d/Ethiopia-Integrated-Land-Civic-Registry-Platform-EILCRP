<?php

namespace App\Http\Requests\Admin\Document;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $documentId = $this->route('document')?->id ?? $this->route('document');

        return [
            'name'               => 'nullable|string|max:255',
            'code'               => [
                'nullable',
                'string',
                'max:100',
                'regex:/^[A-Z0-9_]+$/',
                Rule::unique('documents', 'code')->ignore($documentId),
            ],
            'issuing_authority'  => 'nullable|string|max:255',
            'is_uploadable'      => 'nullable|boolean',
            'max_file_size_kb'   => 'nullable|integer|min:1',
            'allowed_file_types' => 'nullable|array',
            'allowed_file_types.*' => 'string|in:pdf,jpg,jpeg,png,webp,doc,docx',
            'is_active'          => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'code.regex' => 'Code must be uppercase letters, numbers, and underscores only (e.g. NATIONAL_ID).',
            'allowed_file_types.*.in' => 'Allowed file types must be one of: pdf, jpg, jpeg, png, webp, doc, docx.',
        ];
    }
}
