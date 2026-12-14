<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Address extends Model
{
    protected $fillable = [
        'address_code',
        'jurisdiction_id',
        'jurisdiction_public_id',
        'road_id',
        'property_id',
        'unit_id',
        'address_line_1',
        'address_line_2',
        'address_type',
    ];

    protected $casts = [
        'address_type' => 'string',
    ];

    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class);
    }
}
