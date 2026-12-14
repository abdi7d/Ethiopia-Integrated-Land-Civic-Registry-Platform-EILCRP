<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApplicationStatusLog extends Model
{
    /**
     * This model is append-only — it has no updated_at column.
     * created_at is set manually on insert.
     */
    public $timestamps = false;

    protected $fillable = [
        'application_id',
        'changed_by',
        'old_status',
        'new_status',
        'note',
        'ip_address',
        'user_agent',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    // ─── Immutability guard ───────────────────────────────────────────────────

    /**
     * Status logs are legal evidence and must never be modified.
     * Throw immediately if anyone attempts to update an existing record.
     *
     * @throws \LogicException
     */
    public function save(array $options = []): bool
    {
        if ($this->exists) {
            throw new \LogicException(
                'ApplicationStatusLog records are append-only and cannot be updated. ' .
                'Application ID: ' . ($this->application_id ?? 'unknown')
            );
        }

        // Set created_at manually since $timestamps = false
        if (! $this->created_at) {
            $this->created_at = now();
        }

        return parent::save($options);
    }
}
