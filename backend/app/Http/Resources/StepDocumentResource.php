<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Represents a Document as attached to a Step — includes pivot overrides.
 * Used inside ServiceStepResource to show documents with their per-step settings.
 */
class StepDocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Effective values: step override takes priority, falls back to document default
        $effectiveMaxSize  = $this->pivot->max_file_size_kb   ?? $this->max_file_size_kb;
        $effectiveTypes    = $this->pivot->allowed_file_types  ?? $this->allowed_file_types ?? [];

        return [
            'id'                 => $this->id,
            'name'               => $this->name,
            'code'               => $this->code,
            'issuing_authority'  => $this->issuing_authority,
            'is_uploadable'      => $this->is_uploadable,
            'is_active'          => $this->is_active,

            // Per-step pivot data
            'pivot' => [
                'is_required'        => (bool) $this->pivot->is_required,
                'max_file_size_kb'   => $this->pivot->max_file_size_kb,
                'allowed_file_types' => $this->pivot->allowed_file_types ?? [],
            ],

            // Resolved effective values (what actually applies for this step)
            'effective_max_file_size_kb'   => $effectiveMaxSize,
            'effective_allowed_file_types' => $effectiveTypes,
        ];
    }
}
