<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApplicationFieldValue extends Model
{
    use HasFactory;

    protected $fillable = [
        'application_id',
        'intake_field_id',
        'value_text',
        'storage_disk',
        'file_path',
        'original_filename',
        'mime_type',
        'file_size_bytes',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function intakeField(): BelongsTo
    {
        return $this->belongsTo(ServiceIntakeField::class, 'intake_field_id');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * True when this value holds a file upload rather than text.
     */
    public function isFileValue(): bool
    {
        return $this->file_path !== null;
    }
}
