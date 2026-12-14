<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Cache;

class RoadTypeDefinition extends Model
{
    protected $fillable = [
        'code',
        'label',
        'level',
        'color',
        'allowed_parent_codes',
        'code_prefix',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'allowed_parent_codes' => 'array',
        'is_active'            => 'boolean',
        'level'                => 'integer',
        'sort_order'           => 'integer',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function roads(): HasMany
    {
        return $this->hasMany(Road::class, 'road_type', 'code');
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('level')->orderBy('label');
    }

    // ─── Static helpers ───────────────────────────────────────────────────────

    /**
     * Return all active type codes — used for validation.
     * Cached per request via config() to avoid N queries per request.
     */
    public static function activeCodes(): array
    {
        $cached = config('road_type_definitions.codes');
        if ($cached !== null) {
            return $cached;
        }

        $codes = static::active()->pluck('code')->all();
        config(['road_type_definitions.codes' => $codes]);

        return $codes;
    }

    /**
     * Return allowed parent codes for a given type code.
     * Returns empty array if type not found or has no allowed parents (top-level).
     */
    public static function allowedParentsFor(string $typeCode): array
    {
        $def = static::where('code', $typeCode)->first();

        return $def?->allowed_parent_codes ?? [];
    }

    /**
     * Clear the request-scoped type codes cache.
     * Call after create/update/delete operations.
     */
    public static function clearCache(): void
    {
        config(['road_type_definitions.codes' => null]);
    }
}
