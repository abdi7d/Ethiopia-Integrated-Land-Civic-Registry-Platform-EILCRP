<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Citizen-facing step resource.
 * Never exposes officer_note.
 */
class ApplicationStepResource extends JsonResource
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
                'id'               => $this->serviceStep->id,
                'title'            => $this->serviceStep->title,
                'instructions'     => $this->serviceStep->instructions,
                'step_type'        => $this->serviceStep->step_type,
                'step_order'       => $this->serviceStep->step_order,
                'is_optional'      => $this->serviceStep->is_optional,
                'office_name'      => $this->serviceStep->office_name,
                'office_location'  => $this->serviceStep->office_location,
                'office_contacts'  => $this->serviceStep->office_contacts ?? [],
                // Required document definitions for this step (so citizen knows what to upload)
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
                fn () => ApplicationDocumentResource::collection($this->documents)
            ),

            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at'   => $this->created_at->toIso8601String(),
        ];
    }
}
