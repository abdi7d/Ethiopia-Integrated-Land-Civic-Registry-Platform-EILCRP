<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Represents a rule defining which membership types are valid for
 * a given property type definition, and how they behave.
 *
 * Table: property_membership_rules  (renamed from property_type_resident_types)
 *
 * Usage example — checking if a type is allowed:
 *   PropertyMembershipRule::allowedFor($propertyTypeDefinitionId, 'student')
 */
class PropertyMembershipRule extends Model
{
    protected $table = 'property_membership_rules';

    protected $fillable = [
        'property_type_definition_id',
        'resident_type',           // membership_type value (e.g. 'student', 'teacher', 'owner')
        'description',
        'requires_approval',
        'is_primary_role',
        'generates_digital_id',
        'digital_id_type_code',    // e.g. 'OW', 'TN', 'ST', 'TC', 'EM', 'PR'
        'property_category_code',  // e.g. 'residential', 'educational', 'commercial'
    ];

    protected $casts = [
        'requires_approval'   => 'boolean',
        'is_primary_role'     => 'boolean',
        'generates_digital_id'=> 'boolean',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function propertyTypeDefinition(): BelongsTo
    {
        return $this->belongsTo(PropertyTypeDefinition::class, 'property_type_definition_id');
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopePrimaryRoles($query)
    {
        return $query->where('is_primary_role', true);
    }

    public function scopeSecondaryRoles($query)
    {
        return $query->where('is_primary_role', false);
    }

    public function scopeForCategory($query, string $categoryCode)
    {
        return $query->where('property_category_code', $categoryCode);
    }

    // ─── Static Helpers ───────────────────────────────────────────────────────

    /**
     * Check if a membership type is allowed for a given property type definition.
     *
     * @param int    $propertyTypeDefinitionId
     * @param string $membershipType
     * @return bool
     */
    public static function allowedFor(int $propertyTypeDefinitionId, string $membershipType): bool
    {
        return static::findRule($propertyTypeDefinitionId, $membershipType) !== null;
    }

    /**
     * Get the rule for a given property type definition and membership type.
     * Returns definition rule or falls back to category-level rule.
     */
    public static function findRule(int $propertyTypeDefinitionId, string $membershipType): ?self
    {
        $rule = static::where('property_type_definition_id', $propertyTypeDefinitionId)
                     ->where('resident_type', $membershipType)
                     ->first();

        if ($rule) {
            return $rule;
        }

        // Fallback: Resolve property category and find category-level rule
        $categoryCode = null;
        $type = \App\Models\PropertyType::with('category')->find($propertyTypeDefinitionId);
        if ($type && $type->category) {
            $categoryCode = $type->category->code;
        } else {
            $def = \App\Models\PropertyTypeDefinition::find($propertyTypeDefinitionId);
            $categoryCode = is_string($def?->category) ? $def->category : null;
        }

        if (!$categoryCode) {
            $categoryCode = 'residential';
        }

        $fallback = static::where('property_category_code', $categoryCode)
                          ->where('resident_type', $membershipType)
                          ->first();

        if ($fallback) {
            try {
                return static::create([
                    'property_type_definition_id' => $propertyTypeDefinitionId,
                    'resident_type'               => $membershipType,
                    'description'                 => $fallback->description,
                    'requires_approval'           => $fallback->requires_approval,
                    'is_primary_role'             => $fallback->is_primary_role,
                    'generates_digital_id'        => $fallback->generates_digital_id,
                    'digital_id_type_code'        => $fallback->digital_id_type_code,
                    'property_category_code'      => $categoryCode,
                ]);
            } catch (\Throwable $e) {
                return $fallback;
            }
        }

        return null;
    }

    /**
     * Get all allowed membership types for a property category code.
     * Useful for populating dropdowns in forms.
     */
    public static function forCategory(string $categoryCode): \Illuminate\Database\Eloquent\Collection
    {
        return static::where('property_category_code', $categoryCode)
                     ->orderBy('is_primary_role', 'desc')
                     ->orderBy('resident_type')
                     ->get();
    }
}
