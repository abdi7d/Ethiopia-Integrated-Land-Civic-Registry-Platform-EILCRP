<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceIntakeField extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_id',
        'field_key',
        'label',
        'field_type',
        'placeholder',
        'help_text',
        'is_required',
        'sort_order',
        'options',
        'validation_rules',
        'allowed_file_types',
        'max_file_size_kb',
    ];

    protected $casts = [
        'options'            => 'array',
        'validation_rules'   => 'array',
        'allowed_file_types' => 'array',
        'is_required'        => 'boolean',
        'sort_order'         => 'integer',
        'max_file_size_kb'   => 'integer',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Returns true for field types that accept file uploads.
     */
    public function isFileType(): bool
    {
        return in_array($this->field_type, ['file', 'image', 'photo'], true);
    }
}
