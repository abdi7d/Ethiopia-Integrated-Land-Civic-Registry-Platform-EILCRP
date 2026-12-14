<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;

class StepDocument extends Pivot
{
    protected $table = 'step_documents';

    /**
     * Pivot has its own id column so we can reference it directly.
     */
    public $incrementing = true;

    protected $fillable = [
        'step_id',
        'document_id',
        'is_required',
        'max_file_size_kb',
        'allowed_file_types',
    ];

    protected $casts = [
        'is_required'        => 'boolean',
        'max_file_size_kb'   => 'integer',
        'allowed_file_types' => 'array',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function step(): BelongsTo
    {
        return $this->belongsTo(ServiceStep::class, 'step_id');
    }

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class, 'document_id');
    }
}
