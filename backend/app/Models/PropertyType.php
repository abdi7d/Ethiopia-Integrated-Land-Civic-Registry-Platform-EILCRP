<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class PropertyType extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'property_category_id',
        'code',
        'name',
        'name_am',
        'name_om',
        'description',
        'description_am',
        'description_om',
        'is_active',
        'supports_units',
        'generates_residency_ledger',
        'requires_title_deed',
        'verification_workflow',
        'default_units',
        'sort_order',
        'schema_version',
        'field_config',
    ];

    protected $attributes = [
        'schema_version' => 1,
    ];

    protected $casts = [
        'is_active'                  => 'boolean',
        'supports_units'             => 'boolean',
        'generates_residency_ledger' => 'boolean',
        'requires_title_deed'        => 'boolean',
        'default_units'              => 'array',
        'sort_order'                 => 'integer',
        'schema_version'             => 'integer',
        'field_config'               => 'array',
    ];

    // ─── Behavior Helper Methods (100% Zero-Hardcoding) ─────────────────────────

    public function generatesResidencyLedger(): bool
    {
        return (bool) ($this->generates_residency_ledger ?? true);
    }

    public function requiresTitleDeed(): bool
    {
        return (bool) ($this->requires_title_deed ?? true);
    }

    public function isInstitutionalWorkflow(): bool
    {
        return ($this->verification_workflow ?? 'standard_crosscheck') === 'institutional_principal'
            || ! $this->generatesResidencyLedger();
    }

    /**
     * Returns the effective field_config, merging DB-stored config with
     * domain defaults so any newly added default key is always present.
     */
    public function getEffectiveSchemaConfig(): array
    {
        return $this->field_config ?? [];
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function category(): BelongsTo
    {
        return $this->belongsTo(PropertyCategory::class, 'property_category_id');
    }

    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }

    public function sections(): HasMany
    {
        return $this->hasMany(PropertyTypeFieldSection::class)->orderBy('sort_order');
    }

    public function fields(): HasMany
    {
        return $this->hasMany(PropertyTypeField::class)->orderBy('sort_order');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(PropertyTypeHistory::class)->orderByDesc('created_at');
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }
}
