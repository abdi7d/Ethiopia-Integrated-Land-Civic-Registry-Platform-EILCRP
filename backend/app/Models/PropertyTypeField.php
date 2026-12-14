<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PropertyTypeField extends Model
{
    use SoftDeletes;

    /**
     * No updated_at — field changes are tracked via property_type_histories.
     */
    public $timestamps = false;

    const CREATED_AT = 'created_at';

    protected $fillable = [
        'property_type_id',
        'section_id',
        'target_group',
        'field_code',
        'label',
        'label_am',
        'label_om',
        'field_type',
        'placeholder',
        'placeholder_am',
        'placeholder_om',
        'help_text',
        'help_text_am',
        'help_text_om',
        'is_required',
        'is_searchable',
        'is_public',
        'options',
        'validation_rules',
        'conditional_logic',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'is_required'       => 'boolean',
        'is_searchable'     => 'boolean',
        'is_public'         => 'boolean',
        'sort_order'        => 'integer',
        'is_active'         => 'boolean',
        'options'           => 'array',
        'validation_rules'  => 'array',
        'conditional_logic' => 'array',
        'created_at'        => 'datetime',
    ];

    public function getTargetGroupAttribute(): string
    {
        if (array_key_exists('target_group', $this->attributes) && !empty($this->attributes['target_group'])) {
            return $this->attributes['target_group'];
        }
        $rules = $this->validation_rules ?? [];
        return $rules['target_group'] ?? 'property_specs';
    }

    public function setTargetGroupAttribute($value): void
    {
        $group = in_array($value, ['property_specs', 'stakeholder_profile']) ? $value : 'property_specs';
        if (\Illuminate\Support\Facades\Schema::hasColumn('property_type_fields', 'target_group')) {
            $this->attributes['target_group'] = $group;
        }
        $rules = $this->validation_rules ?? [];
        $rules['target_group'] = $group;
        $this->validation_rules = $rules;
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class);
    }

    public function section(): BelongsTo
    {
        return $this->belongsTo(PropertyTypeFieldSection::class, 'section_id');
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

    public function scopeSearchable($query)
    {
        return $query->where('is_searchable', true);
    }
}
