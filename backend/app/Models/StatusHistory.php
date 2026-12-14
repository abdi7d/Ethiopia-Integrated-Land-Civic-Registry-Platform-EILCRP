<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StatusHistory extends Model
{
    protected $fillable = [
        'model_type',
        'model_id',
        'old_status',
        'new_status',
        'changed_by',
        'reason',
    ];

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    public static function record(string $modelType, int $modelId, ?string $oldStatus, string $newStatus, ?int $changedBy = null, ?string $reason = null): self
    {
        return self::create([
            'model_type' => $modelType,
            'model_id' => $modelId,
            'old_status' => $oldStatus,
            'new_status' => $newStatus,
            'changed_by' => $changedBy,
            'reason' => $reason,
        ]);
    }
}
