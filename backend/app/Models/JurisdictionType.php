<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JurisdictionType extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'code_prefix',
        'code_padding',
        'name',
        'name_om',
        'level',
        'is_terminal',
        'icon',
        'color',
        'dot_color',
        'description',
        'is_active',
    ];

    protected $casts = [
        'level'        => 'integer',
        'code_padding' => 'integer',
        'is_terminal'  => 'boolean',
        'is_active'    => 'boolean',
    ];

    /**
     * Parent types that can contain this jurisdiction type.
     */
    public function parentRules(): HasMany
    {
        return $this->hasMany(JurisdictionTypeRule::class, 'child_type_id');
    }

    /**
     * Child types that can sit under this jurisdiction type.
     */
    public function childRules(): HasMany
    {
        return $this->hasMany(JurisdictionTypeRule::class, 'parent_type_id');
    }

    public function allowedParents(): BelongsToMany
    {
        return $this->belongsToMany(
            JurisdictionType::class,
            'jurisdiction_type_rules',
            'child_type_id',
            'parent_type_id'
        )->wherePivot('is_active', true);
    }

    public function allowedChildren(): BelongsToMany
    {
        return $this->belongsToMany(
            JurisdictionType::class,
            'jurisdiction_type_rules',
            'parent_type_id',
            'child_type_id'
        )->wherePivot('is_active', true);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('level', 'asc')->orderBy('name', 'asc');
    }
}
