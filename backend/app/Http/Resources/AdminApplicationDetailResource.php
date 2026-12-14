<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Admin-facing full application detail resource.
 * Includes all internal fields, all notes, officer info, and full step/document data.
 */
class AdminApplicationDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'reference_no' => $this->reference_no,
            'status'       => [
                'value'               => $this->status->value,
                'label'               => $this->status->label(),
                'allowed_transitions' => array_map(
                    fn ($s) => ['value' => $s->value, 'label' => $s->label()],
                    $this->status->allowedTransitions()
                ),
            ],
            'is_terminal'           => $this->status->isTerminal(),
            'is_citizen_actionable' => $this->status->isCitizenActionable(),
            'is_overdue'            => $this->isOverdue(),
            'rejection_reason'      => $this->rejection_reason,
            'service_version_at_submission' => $this->service_version_at_submission,

            'service' => $this->whenLoaded('service', fn () => [
                'id'          => $this->service->id,
                'name'        => $this->service->name,
                'slug'        => $this->service->slug,
                'fee'         => $this->service->fee,
                'description' => $this->service->description,
                'days_max'    => $this->service->days_max,
            ]),

            'citizen' => $this->whenLoaded('citizen', fn () => [
                'id'    => $this->citizen->id,
                'name'  => $this->citizen->name,
                'email' => $this->citizen->email,
            ]),

            'assigned_officer' => $this->whenLoaded('assignedOfficer', fn () => $this->assignedOfficer ? [
                'id'   => $this->assignedOfficer->id,
                'name' => $this->assignedOfficer->name,
            ] : null),

            'closed_by' => $this->whenLoaded('closedBy', fn () => $this->closedBy ? [
                'id'   => $this->closedBy->id,
                'name' => $this->closedBy->name,
            ] : null),

            // Intake field values
            'field_values' => $this->whenLoaded(
                'fieldValues',
                fn () => ApplicationFieldValueResource::collection($this->fieldValues)
            ),

            // Steps with documents (admin version includes officer_note, review_note)
            'steps' => $this->whenLoaded(
                'steps',
                fn () => AdminApplicationStepResource::collection($this->steps)
            ),

            // Full status log
            'status_logs' => $this->whenLoaded(
                'statusLogs',
                fn () => ApplicationStatusLogResource::collection($this->statusLogs)
            ),

            // All notes (admin sees all, including internal ones)
            'notes' => $this->whenLoaded(
                'notes',
                fn () => ApplicationNoteResource::collection($this->notes)
            ),

            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'decided_at'   => $this->decided_at?->toIso8601String(),
            'closed_at'    => $this->closed_at?->toIso8601String(),
            'due_at'       => $this->due_at?->toIso8601String(),
            'created_at'   => $this->created_at->toIso8601String(),
            'updated_at'   => $this->updated_at->toIso8601String(),
        ];
    }
}
