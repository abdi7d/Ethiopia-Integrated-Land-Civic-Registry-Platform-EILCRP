<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnterprisePropertyAssociation extends Model
{
    protected $fillable = [
        'enterprise_id',
        'organizational_unit_id',
        'property_id',
        'relationship_type',
        'legal_reference',
        'starts_at',
        'ends_at',
        'status',
        'notes',
        'recorded_by',
    ];

    protected $casts = [
        'starts_at' => 'date',
        'ends_at' => 'date',
    ];

    public function enterprise(): BelongsTo
    {
        return $this->belongsTo(Enterprise::class);
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function organizationalUnit(): BelongsTo
    {
        return $this->belongsTo(EnterpriseOrganizationalUnit::class, 'organizational_unit_id');
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
