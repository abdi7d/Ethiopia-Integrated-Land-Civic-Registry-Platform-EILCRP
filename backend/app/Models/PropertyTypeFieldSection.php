<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class PropertyTypeFieldSection extends Model
{
    use SoftDeletes;

    /**
     * No timestamps — sections are configuration data.
     * Changes are tracked via property_type_histories (schema versioning).
     */
    public $timestamps = false;

    protected $fillable = [
        'property_type_id',
        'section_key',
        'label',
        'label_am',
        'label_om',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'is_active'  => 'boolean',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class);
    }

    public function fields(): HasMany
    {
        return $this->hasMany(PropertyTypeField::class, 'section_id')->orderBy('sort_order');
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order');
    }
}
