<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class EnterpriseAsset extends Model
{
    use SoftDeletes, SystemScope;

    public const STATUSES = [
        'unknown',
        'planned',
        'in_service',
        'out_of_service',
        'maintenance',
        'retired',
    ];

    protected $fillable = [
        'enterprise_id',
        'organizational_unit_id',
        'asset_number',
        'asset_type',
        'name',
        'status',
        'serial_number',
        'jurisdiction_public_id',
        'road_id',
        'property_id',
        'specific_address',
        'latitude',
        'longitude',
        'technical_details',
        'source_name',
        'source_url',
        'verification_status',
        'last_reviewed_at',
        'commissioned_at',
        'retired_at',
        'created_by',
    ];

    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'technical_details' => 'array',
        'last_reviewed_at' => 'datetime',
        'commissioned_at' => 'date',
        'retired_at' => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (EnterpriseAsset $asset): void {
            $asset->public_id ??= (string) Str::uuid();
        });
    }

    public function enterprise(): BelongsTo
    {
        return $this->belongsTo(Enterprise::class);
    }

    public function organizationalUnit(): BelongsTo
    {
        return $this->belongsTo(EnterpriseOrganizationalUnit::class, 'organizational_unit_id');
    }

    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'jurisdiction_public_id', 'public_id');
    }

    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
