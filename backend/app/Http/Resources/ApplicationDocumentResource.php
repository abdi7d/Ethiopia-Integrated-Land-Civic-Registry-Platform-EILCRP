<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Citizen-facing document resource.
 * Never exposes file_path, storage_disk, review_note, or officer_note.
 */
class ApplicationDocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                 => $this->id,
            'application_step_id' => $this->application_step_id,

            'document' => $this->whenLoaded('document', fn () => [
                'id'   => $this->document->id,
                'name' => $this->document->name,
                'code' => $this->document->code,
            ]),

            'original_filename' => $this->original_filename,
            'mime_type'         => $this->mime_type,
            'file_size_bytes'   => $this->file_size_bytes,

            // Signed temporary URL — never the raw file_path
            'temporary_url' => $this->temporary_url,

            'review_status' => [
                'value' => $this->review_status->value,
                'label' => $this->review_status->label(),
            ],

            // Citizen-visible rejection reason
            'rejection_reason' => $this->rejection_reason,

            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'created_at'  => $this->created_at->toIso8601String(),
            'updated_at'  => $this->updated_at->toIso8601String(),
        ];
    }
}
