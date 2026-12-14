<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Citizen-facing application list resource.
 * Never exposes file_path, storage_disk, review_note, officer_note,
 * assigned_to ID, or any internal admin fields.
 */
class ApplicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Compute step progress if steps are loaded
        $totalSteps     = $this->relationLoaded('steps') ? $this->steps->count() : null;
        $completedSteps = $this->relationLoaded('steps')
            ? $this->steps->filter(fn ($s) => in_array($s->status->value, ['completed', 'skipped']))->count()
            : null;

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

            // Step progress for the list view
            'progress' => $totalSteps !== null ? [
                'completed' => $completedSteps,
                'total'     => $totalSteps,
                'percent'   => $totalSteps > 0 ? (int) round(($completedSteps / $totalSteps) * 100) : 0,
            ] : null,

            'service' => $this->whenLoaded('service', fn () => [
                'id'   => $this->service->id,
                'name' => $this->service->name,
                'slug' => $this->service->slug,
                'fee'  => $this->service->fee,
            ]),

            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'due_at'       => $this->due_at?->toIso8601String(),
            'created_at'   => $this->created_at->toIso8601String(),
            'updated_at'   => $this->updated_at->toIso8601String(),
        ];
    }
}
