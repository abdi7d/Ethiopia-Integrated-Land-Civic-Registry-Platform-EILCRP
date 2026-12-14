<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class WorkflowHistory extends Model
{
    // Only created_at — this is an immutable audit record
    const UPDATED_AT = null;

    protected $fillable = [
        'model_type',
        'model_id',
        'from_status',
        'to_status',
        'action',
        'changed_by',
        'remarks',
        'context',
    ];

    protected $casts = [
        'context'    => 'array',
        'created_at' => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    /** The model that this history entry belongs to (polymorphic). */
    public function subject(): MorphTo
    {
        return $this->morphTo('model');
    }

    /** The user who made the change. */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    // ─── Static Factory ───────────────────────────────────────────────────────

    /**
     * Record a workflow status transition.
     *
     * @param string      $modelType  Fully qualified class name
     * @param int         $modelId
     * @param string|null $fromStatus Previous status (null for initial creation)
     * @param string      $toStatus   New status
     * @param string      $action     e.g. 'submitted', 'approved', 'rejected', 'ended'
     * @param int|null    $changedBy  User ID performing the action
     * @param string|null $remarks    Human-readable note
     * @param array|null  $context    JSON context snapshot
     */
    public static function record(
        string $modelType,
        int $modelId,
        ?string $fromStatus,
        string $toStatus,
        string $action,
        ?int $changedBy = null,
        ?string $remarks = null,
        ?array $context = null
    ): self {
        return static::create([
            'model_type'  => $modelType,
            'model_id'    => $modelId,
            'from_status' => $fromStatus,
            'to_status'   => $toStatus,
            'action'      => $action,
            'changed_by'  => $changedBy ?? auth()->id(),
            'remarks'     => $remarks,
            'context'     => $context,
        ]);
    }
}
