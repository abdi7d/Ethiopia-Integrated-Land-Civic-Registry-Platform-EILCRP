<?php

namespace App\Http\Requests\Admin\StepDocument;

use Illuminate\Foundation\Http\FormRequest;

class AttachDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'document_id'        => 'required|integer|exists:documents,id',
            'is_required'        => 'nullable|boolean',
            // Per-step overrides — null means fall back to document defaults
            'max_file_size_kb'   => 'nullable|integer|min:1',
            'allowed_file_types' => 'nullable|array',
            'allowed_file_types.*' => 'string|in:pdf,jpg,jpeg,png,webp,doc,docx',
        ];
    }

    public function messages(): array
    {
        return [
            'document_id.required' => 'A document must be selected.',
            'document_id.exists'   => 'The selected document does not exist.',
            'allowed_file_types.*.in' => 'Allowed file types must be one of: pdf, jpg, jpeg, png, webp, doc, docx.',
        ];
    }
}
