<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Document extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'issuing_authority',
        'is_uploadable',
        'max_file_size_kb',
        'allowed_file_types',
        'is_active',
    ];

    protected $casts = [
        'is_uploadable'      => 'boolean',
        'is_active'          => 'boolean',
        'max_file_size_kb'   => 'integer',
        'allowed_file_types' => 'array',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    /**
     * Steps this document is attached to, with per-step pivot overrides.
     */
    public function steps(): BelongsToMany
    {
        return $this->belongsToMany(ServiceStep::class, 'step_documents', 'document_id', 'step_id')
            ->using(StepDocument::class)
            ->withPivot(['is_required', 'max_file_size_kb', 'allowed_file_types'])
            ->withTimestamps();
    }
}
