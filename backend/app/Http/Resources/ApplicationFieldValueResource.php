<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Citizen-facing field value resource.
 * For file types: exposes temporary_url instead of file_path.
 * Never exposes storage_disk or file_path.
 */
class ApplicationFieldValueResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isFile = $this->isFileValue();

        return [
            'id'            => $this->id,
            'intake_field'  => $this->whenLoaded('intakeField', fn () => [
                'id'         => $this->intakeField->id,
                'field_key'  => $this->intakeField->field_key,
                'label'      => $this->intakeField->label,
                'field_type' => $this->intakeField->field_type,
            ]),

            // Text value — only for non-file fields
            'value_text' => $this->when(! $isFile, $this->value_text),

            // File metadata — only for file fields, never expose raw path
            'original_filename' => $this->when($isFile, $this->original_filename),
            'mime_type'         => $this->when($isFile, $this->mime_type),
            'file_size_bytes'   => $this->when($isFile, $this->file_size_bytes),
            'temporary_url'     => $this->when($isFile, fn () => $this->temporary_url),
        ];
    }
}
