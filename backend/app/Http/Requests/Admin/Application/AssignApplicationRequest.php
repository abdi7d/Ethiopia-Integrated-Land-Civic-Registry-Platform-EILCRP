<?php

namespace App\Http\Requests\Admin\Application;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy checked in controller
    }

    public function rules(): array
    {
        return [
            'user_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id'),
                // Ensure the target user has the superadmin role
                function (string $attribute, mixed $value, \Closure $fail) {
                    $user = \App\Models\User::find($value);
                    if (! $user || ! $user->hasRole('superadmin')) {
                        $fail('The selected user does not have officer privileges.');
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.required' => 'Please select an officer to assign.',
            'user_id.exists'   => 'The selected user does not exist.',
        ];
    }
}
