<?php

namespace App\Http\Requests\PropertyPortal;

use Illuminate\Foundation\Http\FormRequest;

class StorePortalResidentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return auth()->check();
    }

    /**
     * Get the validation rules that apply to the request.
     * Rules vary based on resident_type.
     */
    public function rules(): array
    {
        $residentType = $this->input('resident_type');

        $baseRules = [
            'resident_type'  => 'required|in:family_member,tenant,relative',
            'first_name'     => 'required|string|max:100',
            'middle_name'    => 'nullable|string|max:100',
            'last_name'      => 'nullable|string|max:100',
            'gender'         => 'required|in:male,female',
            'date_of_birth'  => 'nullable|date',
            'phone'          => 'nullable|string|max:20',
            'fayda_fin'      => 'nullable|string|max:50',
            'property_unit_id' => 'nullable|exists:property_units,id',
        ];

        // Type-specific validation rules
        $typeSpecificRules = match($residentType) {
            'family_member' => [
                'relationship' => 'required|in:spouse,child,parent,sibling,other',
            ],
            'tenant' => [
                'contract_number'      => 'required|string|max:100',
                'monthly_rent'         => 'required|numeric|min:0',
                'deposit_amount'       => 'nullable|numeric|min:0',
                'contract_start_date'  => 'required|date',
                'contract_end_date'    => 'required|date|after:contract_start_date',
                'business_name'        => 'nullable|string|max:200',
            ],
            'relative' => [
                'relationship_description' => 'required|string|max:255',
                'expected_duration_months' => 'required|integer|min:1',
            ],
            default => [],
        };

        return array_merge($baseRules, $typeSpecificRules);
    }

    /**
     * Get custom messages for validation errors.
     */
    public function messages(): array
    {
        return [
            'resident_type.required'           => 'Resident type is required.',
            'resident_type.in'                 => 'The selected resident type is not allowed.',
            'first_name.required'              => 'First name is required.',
            'gender.required'                  => 'Gender is required.',
            'contract_number.required'         => 'Contract number is required for tenant registration.',
            'monthly_rent.required'            => 'Monthly rent is required for tenant registration.',
            'contract_start_date.required'     => 'Contract start date is required for tenant registration.',
            'contract_end_date.required'       => 'Contract end date is required for tenant registration.',
            'contract_end_date.after'          => 'Contract end date must be after the start date.',
            'relationship.required'            => 'Relationship is required for family member registration.',
            'relationship_description.required' => 'Relationship description is required for relative registration.',
            'expected_duration_months.required' => 'Expected duration is required for relative registration.',
        ];
    }
}
