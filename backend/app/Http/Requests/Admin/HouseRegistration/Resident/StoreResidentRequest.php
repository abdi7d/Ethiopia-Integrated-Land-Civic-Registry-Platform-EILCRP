<?php

namespace App\Http\Requests\Admin\HouseRegistration\Resident;

use Illuminate\Foundation\Http\FormRequest;

class StoreResidentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_name'        => ['required', 'string', 'max:255'],
            'father_name'       => ['required', 'string', 'max:255'],
            'grandfather_name'  => ['required', 'string', 'max:255'],
            'nationality'       => ['required', 'string', 'max:255'],
            'ethnicity'         => ['nullable', 'string', 'max:255'],
            'date_of_birth'     => ['required', 'date'],
            'gender'            => ['required', 'in:male,female'],
            'marital_status'    => ['required', 'in:single,married,divorced,widowed'],
            'tenancy_type'      => ['required', 'in:permanent,temporary'],
            'occupation'        => ['nullable', 'string', 'max:255'],
            'employment_status' => ['nullable', 'string', 'max:255'],
            'id_number'         => ['nullable', 'string', 'max:255'],
            'digital_id'        => ['nullable', 'string', 'max:255'],
            'phone_number'      => ['required', 'string', 'max:255'],
            'property_id'       => ['required', 'exists:properties,id'],
        ];
    }
}
