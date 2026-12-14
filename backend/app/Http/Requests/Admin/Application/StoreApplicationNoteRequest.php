<?php

namespace App\Http\Requests\Admin\Application;

use Illuminate\Foundation\Http\FormRequest;

class StoreApplicationNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy checked in controller
    }

    public function rules(): array
    {
        return [
            'note' => [
                'required',
                'string',
                'max:5000',
            ],
            'is_visible_to_citizen' => [
                'sometimes',
                'boolean',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'note.required' => 'Note content is required.',
            'note.max'      => 'Note cannot exceed 5000 characters.',
        ];
    }

    /**
     * Ensure is_visible_to_citizen defaults to false when not provided.
     */
    protected function prepareForValidation(): void
    {
        if (! $this->has('is_visible_to_citizen')) {
            $this->merge(['is_visible_to_citizen' => false]);
        }
    }
}
