<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Admin-facing step resource.
 * Includes officer_note and completed_by info.
 */
class AdminApplicationStepResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'     => $this->id,
            'status' => [
                'value' => $this->status->value,
                'label' => $this->status->label(),
            ],

            'service_step' => $this->whenLoaded('serviceStep', fn () => [
                'id'           => $this->serviceStep->id,
                'title'        => $this->serviceStep->title,
                'instructions' => $this->serviceStep->instructions,
                'step_type'    => $this->serviceStep->step_type,
                'step_order'   => $this->serviceStep->step_order,
                'is_optional'  => $this->serviceStep->is_optional,
                // Required document definitions for this step
                'required_documents' => $this->serviceStep->relationLoaded('documents')
                    ? $this->serviceStep->documents->map(fn ($d) => [
                        'document_id'        => $d->id,
                        'name'               => $d->name,
                        'code'               => $d->code,
                        'is_required'        => $d->pivot->is_required,
                        'allowed_file_types' => $d->pivot->allowed_file_types ?? $d->allowed_file_types,
                        'max_file_size_kb'   => $d->pivot->max_file_size_kb ?? $d->max_file_size_kb,
                    ])
                    : [],
            ]),

            'documents' => $this->whenLoaded(
                'documents',
                fn () => AdminApplicationDocumentResource::collection($this->documents)
            ),

            // Internal officer note — admin only
            'officer_note' => $this->officer_note,

            'completed_by' => $this->whenLoaded('completedBy', fn () => $this->completedBy ? [
                'id'   => $this->completedBy->id,
                'name' => $this->completedBy->name,
            ] : null),

            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at'   => $this->created_at->toIso8601String(),
        ];
    }
}
