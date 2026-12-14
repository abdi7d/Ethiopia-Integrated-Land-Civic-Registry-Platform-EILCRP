<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PropertyDynamicDataHistory extends Model
{
    /**
     * Immutable append-only log — no updated_at, no deleted_at.
     * Any attempt to update a record throws a RuntimeException.
     */
    public $timestamps = false;

    const CREATED_AT = 'created_at';

    protected $fillable = [
        'property_id',
        'changed_by',
        'schema_version_id',
        'old_data',
        'new_data',
    ];

    protected $casts = [
        'schema_version_id' => 'integer',
        'old_data'          => 'array',
        'new_data'          => 'array',
        'created_at'        => 'datetime',
    ];

    /**
     * Enforce immutability — history records must never be modified.
     */
    protected static function booted(): void
    {
        static::updating(function () {
            throw new \RuntimeException('Property dynamic data history records are immutable and cannot be updated.');
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
