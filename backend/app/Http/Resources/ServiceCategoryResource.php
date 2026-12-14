<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ServiceCategoryResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'name'           => $this->name,
            'slug'           => $this->slug,
            // Raw storage path (e.g. "service-categories/abc.png")
            'icon'           => $this->icon,
            // Full public URL — null if no icon uploaded
            'icon_url'       => $this->icon ? Storage::disk('public')->url($this->icon) : null,
            'sort_order'     => $this->sort_order,
            'is_active'      => $this->is_active,
            // Count of active services — only present when eager-loaded via withCount()
            'services_count' => $this->when(
                isset($this->services_count),
                $this->services_count
            ),
            'created_at'     => $this->created_at->toDateTimeString(),
            'updated_at'     => $this->updated_at->toDateTimeString(),
        ];
    }
}
