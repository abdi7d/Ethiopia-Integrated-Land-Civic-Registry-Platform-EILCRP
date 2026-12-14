<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Resident extends Model
{
    use SoftDeletes, SystemScope;

    protected $fillable = [
        'first_name',
        'father_name',
        'grandfather_name',
        'nationality',
        'ethnicity',
        'date_of_birth',
        'gender',
        'marital_status',
        'blood_group',
        'disability_status',
        'tenancy_type',
        'occupation',
        'employment_status',
        'id_number',
        'digital_id',
        'phone_number',
        'property_id',
        'registered_date',
        'registered_by',
        'person_id',
    ];

    protected $casts = [
        'date_of_birth'   => 'date',
        'registered_date' => 'date',
    ];

    protected $appends = ['full_name'];

    // ─── Accessors ───────────────────────────────────────────────────────────

    public function getFullNameAttribute(): string
    {
        return "{$this->first_name} {$this->father_name} {$this->grandfather_name}";
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }
}
