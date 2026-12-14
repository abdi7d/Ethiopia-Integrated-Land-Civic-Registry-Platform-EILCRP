<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PropertyTypeHistory extends Model
{
    /**
     * Immutable append-only log — no updated_at, no deleted_at.
     * Any attempt to update a record throws a RuntimeException.
     */
    public $timestamps = false;

    const CREATED_AT = 'created_at';

    protected $fillable = [
        'property_type_id',
        'changed_by',
        'change_type',
        'schema_version',
        'snapshot',
    ];

    protected $casts = [
        'schema_version' => 'integer',
        'snapshot'       => 'array',
        'created_at'     => 'datetime',
    ];

    /**
     * Enforce immutability — history records must never be modified.
     */
    protected static function booted(): void
    {
        static::updating(function () {
            throw new \RuntimeException('Property type history records are immutable and cannot be updated.');
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class);
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
