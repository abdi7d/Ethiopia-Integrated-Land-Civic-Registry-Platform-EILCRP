<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Citizen-facing application detail resource.
 * Includes steps, documents, field values, and status logs.
 * Never exposes file_path, storage_disk, review_note, officer_note,
 * or admin-only notes.
 */
class ApplicationDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'reference_no' => $this->reference_no,
            'status'       => [
                'value' => $this->status->value,
                'label' => $this->status->label(),
            ],
            'is_terminal'           => $this->status->isTerminal(),
            'is_citizen_actionable' => $this->status->isCitizenActionable(),
            'is_overdue'            => $this->isOverdue(),
            'rejection_reason'      => $this->rejection_reason,

            'service' => $this->whenLoaded('service', fn () => [
                'id'          => $this->service->id,
                'name'        => $this->service->name,
                'slug'        => $this->service->slug,
                'fee'         => $this->service->fee,
                'description' => $this->service->description,
            ]),

            // Intake field values — file types get temporary_url, not file_path
            'field_values' => $this->whenLoaded(
                'fieldValues',
                fn () => ApplicationFieldValueResource::collection($this->fieldValues)
            ),

            // Application steps with their documents
            'steps' => $this->whenLoaded(
                'steps',
                fn () => ApplicationStepResource::collection($this->steps)
            ),

            // Status change history
            'status_logs' => $this->whenLoaded(
                'statusLogs',
                fn () => ApplicationStatusLogResource::collection($this->statusLogs)
            ),

            // Only notes visible to citizen
            'notes' => $this->whenLoaded(
                'notes',
                fn () => ApplicationNoteResource::collection(
                    $this->notes->where('is_visible_to_citizen', true)
                )
            ),

            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'decided_at'   => $this->decided_at?->toIso8601String(),
            'due_at'       => $this->due_at?->toIso8601String(),
            'created_at'   => $this->created_at->toIso8601String(),
            'updated_at'   => $this->updated_at->toIso8601String(),
        ];
    }
}
