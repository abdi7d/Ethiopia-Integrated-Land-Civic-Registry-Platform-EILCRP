<?php

namespace App\Http\Requests\Admin\Application;

use App\Enums\DocumentReviewStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Policy checked in controller
    }

    public function rules(): array
    {
        return [
            'review_status' => [
                'required',
                'string',
                Rule::in([
                    DocumentReviewStatus::Accepted->value,
                    DocumentReviewStatus::Rejected->value,
                    DocumentReviewStatus::RequiresReupload->value,
                ]),
            ],
            'rejection_reason' => [
                Rule::requiredIf(
                    fn () => $this->input('review_status') !== DocumentReviewStatus::Accepted->value
                ),
                'nullable',
                'string',
                'max:2000',
            ],
            'review_note' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'review_status.required' => 'A review decision is required.',
            'review_status.in'       => 'Invalid review status.',
            'rejection_reason.required' => 'A rejection reason is required when not accepting the document.',
        ];
    }
}
