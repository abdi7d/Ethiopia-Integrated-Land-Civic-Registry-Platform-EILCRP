<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Household extends Model
{
    use HasFactory, SoftDeletes, SystemScope;

    protected $fillable = [
        'property_id',
        'property_unit_id',
        'household_code',
        'status',
        'verified_by',
        'verified_at',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class, 'property_unit_id');
    }

    public function members(): HasMany
    {
        return $this->hasMany(HouseholdMember::class);
    }

    public function activeMembers(): HasMany
    {
        return $this->hasMany(HouseholdMember::class)->where('is_active', true);
    }

    public function head(): HasMany
    {
        return $this->hasMany(HouseholdMember::class)->where('is_head', true);
    }

    public function headMember(): HasOne
    {
        return $this->hasOne(HouseholdMember::class)->where('is_head', true);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function residencyRecords(): HasMany
    {
        return $this->hasMany(ResidencyRecord::class);
    }
}
