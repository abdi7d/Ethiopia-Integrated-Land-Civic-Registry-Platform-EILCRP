<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JurisdictionTypeRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'parent_type_id',
        'child_type_id',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function parentType(): BelongsTo
    {
        return $this->belongsTo(JurisdictionType::class, 'parent_type_id');
    }

    public function childType(): BelongsTo
    {
        return $this->belongsTo(JurisdictionType::class, 'child_type_id');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
