<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnterpriseRepresentative extends Model
{
    protected $fillable = [
        'enterprise_id',
        'person_id',
        'name',
        'representative_type',
        'position',
        'email',
        'phone',
        'ownership_share',
        'is_primary',
        'is_active',
    ];

    protected $casts = [
        'ownership_share' => 'decimal:2',
        'is_primary' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function enterprise(): BelongsTo
    {
        return $this->belongsTo(Enterprise::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }
}
