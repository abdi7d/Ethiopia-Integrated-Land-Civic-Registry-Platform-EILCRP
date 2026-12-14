<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnterpriseUnitUser extends Model
{
    protected $fillable = [
        'organizational_unit_id',
        'user_id',
        'role',
        'is_active',
        'assigned_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function organizationalUnit(): BelongsTo
    {
        return $this->belongsTo(EnterpriseOrganizationalUnit::class, 'organizational_unit_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }
}
