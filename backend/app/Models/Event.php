<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Event extends Model
{
    protected $fillable = [
        'event_type',
        'entity_type',
        'entity_id',
        'triggered_by',
        'event_data',
    ];

    protected $casts = [
        'event_data' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }

    public static function log(string $eventType, string $entityType, int $entityId, ?int $triggeredBy = null, ?array $eventData = null): self
    {
        return self::create([
            'event_type' => $eventType,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'triggered_by' => $triggeredBy,
            'event_data' => $eventData,
        ]);
    }
}
