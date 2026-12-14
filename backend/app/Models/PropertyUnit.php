<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class PropertyUnit extends Model
{
    use HasFactory, SoftDeletes, SystemScope;

    protected $fillable = [
        'property_id',
        'parent_id',
        'property_category_id',
        'property_type_id',
        'unit_number',
        'unit_name',
        'unit_type',
        'floor_number',
        'area_sqm',
        'undivided_land_share_pct',
        'room_count',
        'bathroom_count',
        'sub_meter_water',
        'sub_meter_electricity',
        'tin_number',
        'business_license_no',
        'lease_contract_no',
        'lease_expires_at',
        'status',
    ];

    protected $casts = [
        'floor_number'             => 'integer',
        'area_sqm'                 => 'decimal:2',
        'undivided_land_share_pct' => 'decimal:2',
        'room_count'               => 'integer',
        'bathroom_count'           => 'integer',
        'lease_expires_at'         => 'date',
    ];

    public function getNameAttribute(): string
    {
        if (!empty($this->unit_name)) {
            return $this->unit_name;
        }

        if (!empty($this->unit_number)) {
            return (string) $this->unit_number;
        }

        return 'Error: Unit identifier not configured';
    }

    public function parentUnit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class, 'parent_id');
    }

    public function childUnits(): HasMany
    {
        return $this->hasMany(PropertyUnit::class, 'parent_id');
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(PropertyCategory::class, 'property_category_id');
    }

    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class, 'property_type_id');
    }

    public function households(): HasMany
    {
        return $this->hasMany(Household::class);
    }

    public function residencyRecords(): HasMany
    {
        return $this->hasMany(ResidencyRecord::class);
    }

    public function ownerships(): HasMany
    {
        return $this->hasMany(PropertyOwnership::class);
    }

    public function tenancyRecords(): HasMany
    {
        return $this->hasMany(\App\Models\PropertyTenancyRecord::class);
    }

    public function memberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class, 'property_unit_id');
    }

    /**
     * Resolve effective property type for unit-level dynamic behavior flags.
     * Prefers unit's explicit propertyType, falls back to parent building's propertyType.
     */
    public function effectivePropertyType(): ?PropertyType
    {
        return $this->propertyType ?? $this->property?->propertyType;
    }
}
