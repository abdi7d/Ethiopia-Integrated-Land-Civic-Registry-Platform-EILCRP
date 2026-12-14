<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class Jurisdiction extends Model
{
    use HasFactory, SoftDeletes, SystemScope;

    protected $fillable = [
        'public_id',
        'name',
        'type',
        'jurisdiction_type_id',
        'parent_id',
        'road_id',
        'code',
        'level',
        'full_path',
        'full_path_code',
        'revision',
        'lifecycle_status',
        'published_at',
        'retired_at',
        'latitude',
        'longitude',
        'boundary_geojson',
        'is_active',
    ];

    protected $casts = [
        'level'                => 'integer',
        'revision'             => 'integer',
        'jurisdiction_type_id' => 'integer',
        'latitude'             => 'decimal:7',
        'longitude'            => 'decimal:7',
        'boundary_geojson'     => 'array',
        'is_active'            => 'boolean',
        'published_at'         => 'datetime',
        'retired_at'           => 'datetime',
    ];

    /**
     * Bootstrap model events.
     */
    protected static function booted(): void
    {
        static::creating(function (Jurisdiction $jurisdiction) {
            if (empty($jurisdiction->public_id)) {
                $jurisdiction->public_id = method_exists(\Illuminate\Support\Str::class, 'uuid7')
                    ? (string) \Illuminate\Support\Str::uuid7()
                    : (string) \Illuminate\Support\Str::orderedUuid();
            }

            if (empty($jurisdiction->revision)) {
                $jurisdiction->revision = 1;
            }

            if (empty($jurisdiction->lifecycle_status)) {
                $jurisdiction->lifecycle_status = 'published';
            }

            if ($jurisdiction->lifecycle_status === 'published' && empty($jurisdiction->published_at)) {
                $jurisdiction->published_at = now();
            }

            if (empty($jurisdiction->jurisdiction_type_id) && !empty($jurisdiction->type)) {
                $type = JurisdictionType::where('code', $jurisdiction->type)->first();
                if ($type) {
                    $jurisdiction->jurisdiction_type_id = $type->id;
                }
            }
        });

        static::updating(function (Jurisdiction $jurisdiction) {
            if ($jurisdiction->isDirty('type') && !empty($jurisdiction->type)) {
                $type = JurisdictionType::where('code', $jurisdiction->type)->first();
                if ($type) {
                    $jurisdiction->jurisdiction_type_id = $type->id;
                }
            }
        });
    }

    // ─── Scopes ───────────────────────────────────────────────────────────────

    /**
     * Scope query to published (active & published) jurisdictions.
     */
    public function scopePublished($query)
    {
        return $query->where(function ($q) {
            $q->where('lifecycle_status', 'published')
              ->orWhere(function ($sub) {
                  $sub->whereNull('lifecycle_status')
                      ->where('is_active', true);
              });
        })->where('is_active', true);
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function jurisdictionType(): BelongsTo
    {
        return $this->belongsTo(JurisdictionType::class, 'jurisdiction_type_id');
    }

    public function typeModel(): BelongsTo
    {
        return $this->belongsTo(JurisdictionType::class, 'type', 'code');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'parent_id')->withoutGlobalScopes();
    }

    public function children(): HasMany
    {
        return $this->hasMany(Jurisdiction::class, 'parent_id');
    }

    /** Recursive all descendants — use with caution on large trees. */
    public function descendants(): HasMany
    {
        return $this->children()->with('descendants');
    }

    public function profile(): HasOne
    {
        return $this->hasOne(JurisdictionProfile::class);
    }

    public function properties(): HasMany
    {
        return $this->hasMany(Property::class, 'jurisdiction_public_id', 'public_id');
    }

    public function roads(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Road::class, 'road_jurisdiction')
            ->withPivot('sequence', 'is_primary')
            ->withTimestamps()
            ->orderBy('road_jurisdiction.sequence');
    }

    /** All roads that pass through or serve this jurisdiction (via road_jurisdiction pivot). */
    public function roadsVia(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->roads();
    }


    public function boundaryVersions(): HasMany
    {
        return $this->hasMany(JurisdictionBoundaryVersion::class)->orderByDesc('version_number');
    }

    public function activeBoundaryVersion(): HasOne
    {
        return $this->hasOne(JurisdictionBoundaryVersion::class)->where('is_active', true);
    }

    public function hierarchyVersions(): HasMany
    {
        return $this->hasMany(JurisdictionHierarchyVersion::class, 'child_jurisdiction_id')->orderByDesc('effective_from');
    }

    public function childHierarchyVersions(): HasMany
    {
        return $this->hasMany(JurisdictionHierarchyVersion::class, 'parent_jurisdiction_id')->orderByDesc('effective_from');
    }

    public function activeHierarchyVersion(): HasOne
    {
        return $this->hasOne(JurisdictionHierarchyVersion::class, 'child_jurisdiction_id')->where('is_active', true);
    }

    public function predecessorLineages(): HasMany
    {
        return $this->hasMany(JurisdictionLineage::class, 'predecessor_jurisdiction_id');
    }

    public function successorLineages(): HasMany
    {
        return $this->hasMany(JurisdictionLineage::class, 'successor_jurisdiction_id');
    }

    /**
     * Look up the active hierarchy snapshot record as of a given timestamp.
     */
    public function hierarchyVersionAsOf(\Carbon\Carbon|string $date): ?JurisdictionHierarchyVersion
    {
        $target = is_string($date) ? \Carbon\Carbon::parse($date) : $date;

        return $this->hierarchyVersions()
            ->with(['parent', 'jurisdictionType'])
            ->asOf($target)
            ->first();
    }

    /**
     * Retrieve ordered ancestor chain as of a historical date (root to self).
     */
    public function ancestorsAsOf(\Carbon\Carbon|string $date): \Illuminate\Support\Collection
    {
        $target = is_string($date) ? \Carbon\Carbon::parse($date) : $date;
        $ancestors = collect();

        $currentVersion = $this->hierarchyVersionAsOf($target);

        // If no version history exists, check creation time and fall back to current tree
        if (!$currentVersion) {
            if ($this->created_at && $this->created_at->gt($target)) {
                return collect();
            }

            $current = $this;
            while ($current) {
                $ancestors->prepend($current);
                $current = $current->parent;
            }
            return $ancestors;
        }

        $visited = [];
        $curr = $currentVersion;

        while ($curr && !in_array($curr->child_jurisdiction_id, $visited, true)) {
            $visited[] = $curr->child_jurisdiction_id;
            $ancestors->prepend($curr);

            if (!$curr->parent_jurisdiction_id) {
                break;
            }

            $parentJurisdiction = Jurisdiction::withoutGlobalScopes()->find($curr->parent_jurisdiction_id);
            if (!$parentJurisdiction) {
                break;
            }

            $curr = $parentJurisdiction->hierarchyVersionAsOf($target);
            if (!$curr) {
                $ancestors->prepend($parentJurisdiction);
                break;
            }
        }

        return $ancestors;
    }

    /**
     * Retrieve child jurisdiction hierarchy versions active as of a given timestamp.
     */
    public function childrenAsOf(\Carbon\Carbon|string $date): \Illuminate\Support\Collection
    {
        $target = is_string($date) ? \Carbon\Carbon::parse($date) : $date;

        return JurisdictionHierarchyVersion::where('parent_jurisdiction_id', $this->id)
            ->asOf($target)
            ->with(['child', 'jurisdictionType'])
            ->get();
    }

    /**
     * Dynamically evaluate if a jurisdiction type code represents a terminal unit.
     */
    public static function isTerminalType(?string $type): bool
    {
        if (empty($type)) {
            return false;
        }

        return (bool) Cache::remember("jurisdiction_type_is_terminal_{$type}", 300, function () use ($type) {
            return JurisdictionType::where('code', $type)->where('is_terminal', true)->exists();
        });
    }

    /**
     * Check if this jurisdiction is a terminal node.
     */
    public function isTerminal(): bool
    {
        if ($this->relationLoaded('typeModel') && $this->typeModel) {
            return (bool) $this->typeModel->is_terminal;
        }

        return self::isTerminalType($this->type);
    }

    /**
     * Check whether this jurisdiction is a descendant of the given root ancestor.
     */
    public function isDescendantOf(Jurisdiction|string $ancestor): bool
    {
        $ancestorId = is_string($ancestor) ? $ancestor : $ancestor->public_id;

        if ($this->public_id === $ancestorId) {
            return true;
        }

        $current = $this;
        while ($current && $current->parent_id) {
            $parent = $current->parent;
            if (!$parent) {
                break;
            }
            if ($parent->public_id === $ancestorId) {
                return true;
            }
            $current = $parent;
        }

        return false;
    }

    /**
     * Atomically increment optimistic locking revision token.
     */
    public function incrementRevision(): void
    {
        $this->increment('revision');
    }


    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopeAtLevel($query, int $level)
    {
        return $query->where('level', $level);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Build the full_path string by walking up the parent chain.
     * e.g. "Ethiopia/Oromia/Sheger/Gelan"
     * Called by JurisdictionObserver — result is cached in the column.
     */
    /**
     * Build the full_path string by walking up the parent chain.
     * e.g. "Ethiopia → Oromia → Sheger → Gelan"
     * Called by JurisdictionObserver — result is cached in the column.
     */
    public function buildFullPath(): string
    {
        $parts = [$this->name];
        // Use withoutGlobalScopes to ensure we can see parents outside the active root
        $parent = Jurisdiction::withoutGlobalScopes()->find($this->parent_id);

        while ($parent) {
            array_unshift($parts, $parent->name);
            $parent = Jurisdiction::withoutGlobalScopes()->find($parent->parent_id);
        }

        return implode(' → ', $parts);
    }

    /**
     * Build the full_path_code string by walking up the parent chain.
     * e.g. "ETH-OR-SH-GL"
     * Called by JurisdictionObserver — result is cached in the column.
     */
    public function buildFullPathCode(): string
    {
        $parts = [$this->code];
        // Use withoutGlobalScopes to ensure we can see parents outside the active root
        $parent = Jurisdiction::withoutGlobalScopes()->find($this->parent_id);

        while ($parent) {
            array_unshift($parts, $parent->code);
            $parent = Jurisdiction::withoutGlobalScopes()->find($parent->parent_id);
        }

        return implode('/', $parts);
    }

    public const SUBTREE_CACHE_VERSION_KEY = 'jurisdiction.tree_version';

    /** Columns safe for list/tree payloads — excludes large GeoJSON blobs. */
    public const LIST_COLUMNS = [
        'id', 'name', 'type', 'code', 'level', 'parent_id',
        'full_path', 'full_path_code', 'latitude', 'longitude',
        'is_active', 'created_at', 'updated_at',
    ];

    public static function bumpSubtreeCache(): void
    {
        $current = (int) Cache::get(self::SUBTREE_CACHE_VERSION_KEY, 1);
        Cache::put(self::SUBTREE_CACHE_VERSION_KEY, $current + 1, 86400 * 30);
    }

    /**
     * Get all IDs in this jurisdiction's subtree (self + all descendants).
     * One recursive CTE (or one query per tree level) instead of one query per node.
     *
     * @return int[]
     */
    public function subtreeIds(array &$visited = []): array
    {
        if ($visited !== [] && in_array($this->id, $visited, true)) {
            return [];
        }

        $version = (int) Cache::get(self::SUBTREE_CACHE_VERSION_KEY, 1);

        return Cache::remember(
            "jurisdiction.subtree.{$this->id}.v{$version}",
            3600,
            fn () => $this->querySubtreeIds()
        );
    }

    /** @return int[] */
    private function querySubtreeIds(): array
    {
        try {
            $rows = DB::select('
                WITH RECURSIVE tree AS (
                    SELECT id FROM jurisdictions WHERE id = ? AND deleted_at IS NULL
                    UNION ALL
                    SELECT j.id
                    FROM jurisdictions j
                    INNER JOIN tree t ON j.parent_id = t.id
                    WHERE j.deleted_at IS NULL
                )
                SELECT id FROM tree
            ', [$this->id]);

            return array_values(array_unique(array_map(
                static fn ($row) => (int) $row->id,
                $rows
            )));
        } catch (\Throwable) {
            return $this->querySubtreeIdsByLevel();
        }
    }

    /** @return int[] */
    private function querySubtreeIdsByLevel(): array
    {
        $ids = [(int) $this->id];
        $frontier = [(int) $this->id];

        while ($frontier !== []) {
            $children = static::withoutGlobalScopes()
                ->whereNull('deleted_at')
                ->whereIn('parent_id', $frontier)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            $frontier = $children;
            foreach ($children as $id) {
                $ids[] = $id;
            }
        }

        return array_values(array_unique($ids));
    }

    /**
     * Retrieve the model for a bound value.
     * Bypass only the system_scope global scope when resolving by ID or public_id via route model binding.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        $query = $this->withoutGlobalScope('system_scope');

        if ($field) {
            return $query->where($field, $value)->firstOrFail();
        }

        if (is_string($value) && (\Illuminate\Support\Str::isUuid($value) || !ctype_digit((string) $value))) {
            return $query->where('public_id', $value)->firstOrFail();
        }

        return $query->where($this->getRouteKeyName(), $value)->firstOrFail();
    }
}

