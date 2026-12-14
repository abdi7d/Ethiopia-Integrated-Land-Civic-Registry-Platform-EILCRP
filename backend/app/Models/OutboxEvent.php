<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class OutboxEvent extends Model
{
    protected $table = 'outbox_events';

    protected $fillable = [
        'event_id',
        'event_type',
        'event_version',
        'jurisdiction_public_id',
        'change_order_public_id',
        'occurred_at',
        'published_at',
        'effective_from',
        'available_at',
        'payload',
    ];

    protected $casts = [
        'occurred_at' => 'datetime',
        'published_at' => 'datetime',
        'effective_from' => 'datetime',
        'available_at' => 'datetime',
        'payload' => 'array',
    ];

    protected static function booted(): void
    {
        static::creating(function (OutboxEvent $event) {
            if (empty($event->event_id)) {
                $event->event_id = (string) Str::uuid();
            }
            if (empty($event->occurred_at)) {
                $event->occurred_at = now();
            }
            if (empty($event->available_at)) {
                $event->available_at = $event->occurred_at;
            }
        });
    }

    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'jurisdiction_public_id', 'public_id');
    }

    public function changeOrder(): BelongsTo
    {
        return $this->belongsTo(JurisdictionChangeOrder::class, 'change_order_public_id', 'public_id');
    }
}
