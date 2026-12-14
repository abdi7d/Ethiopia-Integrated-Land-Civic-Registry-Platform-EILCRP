<?php

namespace App\Http\Requests\Admin\Application;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateApplicationStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy checked in controller
    }

    public function rules(): array
    {
        /** @var Application $application */
        $application = $this->route('application');

        // Only allow transitions that are valid from the current status
        $allowedValues = array_map(
            fn (ApplicationStatus $s) => $s->value,
            $application->status->allowedTransitions()
        );

        return [
            'status' => [
                'required',
                'string',
                Rule::in($allowedValues),
            ],
            'note' => [
                Rule::requiredIf(fn () => $this->input('status') === ApplicationStatus::Rejected->value),
                'nullable',
                'string',
                'max:5000',
            ],
            'rejection_reason' => [
                Rule::requiredIf(fn () => $this->input('status') === ApplicationStatus::Rejected->value),
                'nullable',
                'string',
                'max:2000',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'status.required' => 'A target status is required.',
            'status.in'       => 'The requested status transition is not allowed from the current status.',
            'note.required'   => 'A note is required when rejecting an application.',
            'rejection_reason.required' => 'A rejection reason is required when rejecting an application.',
        ];
    }
}
