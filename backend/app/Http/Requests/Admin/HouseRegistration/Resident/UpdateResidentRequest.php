<?php

namespace App\Http\Requests\Admin\HouseRegistration\Resident;

use Illuminate\Foundation\Http\FormRequest;

class UpdateResidentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_name'        => ['sometimes', 'required', 'string', 'max:255'],
            'father_name'       => ['sometimes', 'required', 'string', 'max:255'],
            'grandfather_name'  => ['sometimes', 'required', 'string', 'max:255'],
            'nationality'       => ['sometimes', 'required', 'string', 'max:255'],
            'ethnicity'         => ['nullable', 'string', 'max:255'],
            'date_of_birth'     => ['sometimes', 'required', 'date'],
            'gender'            => ['sometimes', 'required', 'in:male,female'],
            'marital_status'    => ['sometimes', 'required', 'in:single,married,divorced,widowed'],
            'tenancy_type'      => ['sometimes', 'required', 'in:permanent,temporary'],
            'occupation'        => ['nullable', 'string', 'max:255'],
            'employment_status' => ['nullable', 'string', 'max:255'],
            'id_number'         => ['nullable', 'string', 'max:255'],
            'digital_id'        => ['nullable', 'string', 'max:255'],
            'phone_number'      => ['sometimes', 'required', 'string', 'max:255'],
            'property_id'       => ['sometimes', 'required', 'exists:properties,id'],
        ];
    }
}
