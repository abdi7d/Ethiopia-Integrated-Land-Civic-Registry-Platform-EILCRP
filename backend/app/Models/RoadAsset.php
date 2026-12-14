<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class RoadAsset extends Model
{
    use SoftDeletes;

    public const TYPE_TRAFFIC_LIGHT = 'traffic_light';
    public const TYPE_STREET_CAMERA = 'street_camera';
    public const TYPE_SPEED_RADAR   = 'speed_radar';
    public const TYPE_STREET_LIGHT  = 'street_light';
    public const TYPE_SIGNAGE_BOARD = 'signage_board';

    public const TYPES = [
        self::TYPE_TRAFFIC_LIGHT,
        self::TYPE_STREET_CAMERA,
        self::TYPE_SPEED_RADAR,
        self::TYPE_STREET_LIGHT,
        self::TYPE_SIGNAGE_BOARD,
    ];

    public const STATUSES = [
        'active',
        'inactive',
        'maintenance',
        'offline',
    ];

    protected $fillable = [
        'road_id',
        'type',
        'name',
        'code',
        'status',
        'latitude',
        'longitude',
        'notes',
        'meta',
    ];

    protected $casts = [
        'latitude'  => 'float',
        'longitude' => 'float',
        'meta'      => 'array',
    ];

    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }
}
