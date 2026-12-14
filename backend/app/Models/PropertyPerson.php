<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\Pivot;

class PropertyPerson extends Pivot
{
    use HasFactory;

    protected $table = 'property_person';

    public $incrementing = true;

    protected $fillable = [
        'property_id',
        'person_id',
        'ownership_type',
        'ownership_share',
        'title_deed_number',
    ];

    protected $casts = [
        'ownership_share' => 'decimal:2',
    ];

    public function property()
    {
        return $this->belongsTo(Property::class);
    }

    public function person()
    {
        return $this->belongsTo(Person::class);
    }
}
