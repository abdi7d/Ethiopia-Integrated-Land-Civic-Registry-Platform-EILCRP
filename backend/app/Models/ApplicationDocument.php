<?php

namespace App\Models;

use App\Enums\DocumentReviewStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ApplicationDocument extends Model
{
    use HasFactory;

    protected $fillable = [
        'application_id',
        'document_id',
        'application_step_id',
        'storage_disk',
        'file_path',
        'original_filename',
        'mime_type',
        'file_size_bytes',
        'review_status',
        'rejection_reason',
        'review_note',
        'reviewed_by',
        'reviewed_at',
    ];

    protected $casts = [
        'review_status' => DocumentReviewStatus::class,
        'reviewed_at'   => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }

    public function applicationStep(): BelongsTo
    {
        return $this->belongsTo(ApplicationStep::class, 'application_step_id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    // ─── Accessors ───────────────────────────────────────────────────────────

    /**
     * Returns a signed temporary URL valid for 30 minutes.
     * Falls back to a plain URL for local disk (which doesn't support temporaryUrl).
     */
    public function getTemporaryUrlAttribute(): ?string
    {
        if (! $this->file_path) {
            return null;
        }

        try {
            return Storage::disk($this->storage_disk)
                ->temporaryUrl($this->file_path, now()->addMinutes(30));
        } catch (\RuntimeException) {
            // Local disk does not support temporary URLs — fall back to public URL
            return Storage::disk($this->storage_disk)->url($this->file_path);
        }
    }
}
