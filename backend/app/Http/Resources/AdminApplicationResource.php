<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Admin-facing application list resource.
 * Includes officer assignment info and citizen contact details.
 */
class AdminApplicationResource extends JsonResource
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

            'service' => $this->whenLoaded('service', fn () => [
                'id'   => $this->service->id,
                'name' => $this->service->name,
                'slug' => $this->service->slug,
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

            // The title of the first non-completed, non-skipped step — used in admin list table
            'current_step' => $this->whenLoaded('steps', function () {
                return $this->steps
                    ->filter(fn ($s) => ! in_array($s->status->value, ['completed', 'skipped'], true))
                    ->sortBy(fn ($s) => $s->serviceStep?->step_order ?? 999)
                    ->first()
                    ?->serviceStep
                    ?->title;
            }),

            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'due_at'       => $this->due_at?->toIso8601String(),
            'decided_at'   => $this->decided_at?->toIso8601String(),
            'created_at'   => $this->created_at->toIso8601String(),
            'updated_at'   => $this->updated_at->toIso8601String(),
        ];
    }
}
