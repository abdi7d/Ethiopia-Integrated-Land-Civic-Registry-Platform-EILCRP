<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class ServiceStep extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_id',
        'step_order',
        'title',
        'instructions',
        'step_type',
        'office_name',
        'office_location',
        'office_contacts',
        'is_optional',
    ];

    protected $casts = [
        'step_order'      => 'integer',
        'is_optional'     => 'boolean',
        'office_contacts' => 'array',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Documents attached to this step, with per-step pivot overrides.
     */
    public function documents(): BelongsToMany
    {
        return $this->belongsToMany(Document::class, 'step_documents', 'step_id', 'document_id')
            ->using(StepDocument::class)
            ->withPivot(['is_required', 'max_file_size_kb', 'allowed_file_types'])
            ->withTimestamps();
    }
}
