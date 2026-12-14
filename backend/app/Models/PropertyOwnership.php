<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PropertyOwnership extends Model
{
    use HasFactory, SystemScope;

    protected $fillable = [
        'property_id',
        'property_unit_id',
        'person_id',
        'ownership_type',
        'ownership_share',
        'title_deed_number',
        'land_holding_certificate_number',
        'residency_scenario',
        'acquisition_method',
        'started_at',
        'ended_at',
        'status',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'started_at'  => 'date',
        'ended_at'    => 'date',
        'verified_at' => 'datetime',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function propertyUnit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class);
    }

    public function unit(): BelongsTo
    {
        return $this->propertyUnit();
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
