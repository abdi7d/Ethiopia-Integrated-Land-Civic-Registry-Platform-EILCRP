<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HouseholdMember extends Model
{
    use HasFactory;

    protected $fillable = [
        'household_id',
        'person_id',
        'role',
        'is_head',
        'joined_at',
        'left_at',
        'left_reason',
        'is_active',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'is_head'     => 'boolean',
        'is_active'   => 'boolean',
        'joined_at'   => 'datetime',
        'left_at'     => 'datetime',
        'verified_at' => 'datetime',
    ];

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
