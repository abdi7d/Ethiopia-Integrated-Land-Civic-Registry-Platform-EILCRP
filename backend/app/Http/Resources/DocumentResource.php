<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                 => $this->id,
            'name'               => $this->name,
            'code'               => $this->code,
            'issuing_authority'  => $this->issuing_authority,
            'is_uploadable'      => $this->is_uploadable,
            'max_file_size_kb'   => $this->max_file_size_kb,
            'allowed_file_types' => $this->allowed_file_types ?? [],
            'is_active'          => $this->is_active,
            'created_at'         => $this->created_at->toDateTimeString(),
            'updated_at'         => $this->updated_at->toDateTimeString(),
        ];
    }
}
