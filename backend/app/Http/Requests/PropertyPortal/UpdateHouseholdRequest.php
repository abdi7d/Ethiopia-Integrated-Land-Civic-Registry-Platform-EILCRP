<?php

namespace App\Http\Requests\PropertyPortal;

use Illuminate\Foundation\Http\FormRequest;

class UpdateHouseholdRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // Authorization is handled by middleware and controller
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => 'sometimes|string|max:255',
            'contact_person' => 'sometimes|string|max:255',
            'contact_phone' => 'sometimes|string|max:20',
            'contact_email' => 'sometimes|email|max:255',
            'notes' => 'sometimes|string|max:1000',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'name.string' => 'Household name must be a string.',
            'name.max' => 'Household name cannot exceed 255 characters.',
            'contact_person.string' => 'Contact person name must be a string.',
            'contact_person.max' => 'Contact person name cannot exceed 255 characters.',
            'contact_phone.string' => 'Contact phone must be a string.',
            'contact_phone.max' => 'Contact phone cannot exceed 20 characters.',
            'contact_email.email' => 'Contact email must be a valid email address.',
            'contact_email.max' => 'Contact email cannot exceed 255 characters.',
            'notes.string' => 'Notes must be a string.',
            'notes.max' => 'Notes cannot exceed 1000 characters.',
        ];
    }
}
