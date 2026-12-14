<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

class Road extends Model
{
    use HasFactory, SoftDeletes, SystemScope;

    protected $fillable = [
        'jurisdiction_public_id',  // Authoritative public UUIDv7 from Registry
        'hierarchy_revision',
        'parent_road_id',
        'name',
        'road_type',
        'code',
        'description',
        'geometry_wkt',
        'start_latitude',
        'start_longitude',
        'end_latitude',
        'end_longitude',
        'distance_meters',
        'direction',
        'is_active',
    ];

    protected $casts = [
        'is_active'          => 'boolean',
        'hierarchy_revision' => 'integer',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    /** The admin-defined road type definition for this road. */
    public function roadTypeDefinition(): BelongsTo
    {
        return $this->belongsTo(RoadTypeDefinition::class, 'road_type', 'code');
    }

    /**
     * Traversed / served jurisdictions (Road-owned cache & audit layer).
     * Strictly references jurisdiction_public_id with ZERO FKs to the Registry module.
     */
    public function roadJurisdictions(): HasMany
    {
        return $this->hasMany(RoadJurisdiction::class)->orderBy('sequence');
    }

    /** Compatibility alias for roadJurisdictions */
    public function servedJurisdictions(): HasMany
    {
        return $this->roadJurisdictions();
    }

    /** The parent road this road branches off from. */
    public function parentRoad(): BelongsTo
    {
        return $this->belongsTo(Road::class, 'parent_road_id');
    }

    /** Child roads branching off this road. */
    public function childRoads(): HasMany
    {
        return $this->hasMany(Road::class, 'parent_road_id');
    }

    /** Properties that have this as their access road. */
    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }

    /** Traffic lights and street cameras installed on this road. */
    public function assets(): HasMany
    {
        return $this->hasMany(RoadAsset::class);
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('road_type', $type);
    }

    /** Top-level roads only (no parent). */
    public function scopeRoot($query)
    {
        return $query->whereNull('parent_road_id');
    }

    // ─── Spatial helpers ─────────────────────────────────────────────────────

    /** Check if this road has spatial geometry stored. */
    public function hasGeometry(): bool
    {
        try {
            return DB::selectOne(
                'SELECT road_geometry IS NOT NULL AS has_geom FROM roads WHERE id = ?',
                [$this->id]
            )?->has_geom ?? false;
        } catch (\Throwable $e) {
            return false;
        }
    }

    /** Get road geometry as WKT — prefers spatial column, falls back to text column. */
    public function getGeometryWktAttribute($value): ?string
    {
        if (is_string($value) && $value !== '') {
            return $value;
        }

        if ($this->exists) {
            try {
                $row = DB::selectOne(
                    'SELECT ST_AsText(road_geometry) as wkt FROM roads WHERE id = ?',
                    [$this->id]
                );
                if ($row?->wkt) {
                    return $row->wkt;
                }
            } catch (\Throwable $e) {
                // Column missing or spatial query unavailable — return attribute value
            }
        }

        return $value ?: null;
    }

    /** Get road geometry as GeoJSON array. */
    public function getGeometryGeoJsonAttribute(): ?array
    {
        if (!$this->exists) return null;
        try {
            $row = DB::selectOne(
                'SELECT ST_AsGeoJSON(road_geometry) as geojson FROM roads WHERE id = ?',
                [$this->id]
            );
            if (!$row?->geojson) return null;
            return json_decode($row->geojson, true);
        } catch (\Throwable $e) {
            return null;
        }
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Synchronize served jurisdictions cleanly in the Road-owned road_jurisdiction table.
     * Operates purely on jurisdiction public IDs without querying the Jurisdiction module.
     * Ensures EXACTLY ONE row has is_primary = true.
     */
    public function syncServedJurisdictions(array $jurisdictionIdentifiers, int|string|null $primaryIdentifier = null): void
    {
        DB::transaction(function () use ($jurisdictionIdentifiers, $primaryIdentifier) {
            $primary = $primaryIdentifier ? (string) $primaryIdentifier : (string) $this->jurisdiction_public_id;

            $cleanIdentifiers = array_values(array_unique(array_filter(
                array_map('strval', $jurisdictionIdentifiers)
            )));

            if ($primary && !in_array($primary, $cleanIdentifiers, true)) {
                array_unshift($cleanIdentifiers, $primary);
            } elseif ($primary) {
                $cleanIdentifiers = array_values(array_diff($cleanIdentifiers, [$primary]));
                array_unshift($cleanIdentifiers, $primary);
            }

            RoadJurisdiction::where('road_id', $this->id)->delete();

            $hasExtendedCols = \Illuminate\Support\Facades\Schema::hasColumn('road_jurisdiction', 'assignment_source');

            $rows = [];
            foreach ($cleanIdentifiers as $index => $identifier) {
                $isUuid = (bool) preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $identifier);
                $row = [
                    'road_id'                => $this->id,
                    'jurisdiction_id'        => $isUuid ? null : (is_numeric($identifier) ? (int) $identifier : null),
                    'jurisdiction_public_id' => $isUuid ? $identifier : null,
                    'sequence'               => $index + 1,
                    'is_primary'             => ($identifier === $primary),
                    'created_at'             => now(),
                    'updated_at'             => now(),
                ];
                if ($hasExtendedCols) {
                    $row['assignment_source'] = 'admin_confirmed';
                    $row['spatial_classification'] = 'traverses_interior';
                }
                $rows[] = $row;
            }

            if (!empty($rows)) {
                RoadJurisdiction::insert($rows);
            }
        });
    }

    /**
     * Recursively collect all descendant road IDs (for cycle prevention).
     *
     * @return int[]
     */
    public function descendantRoadIds(array &$visited = []): array
    {
        if (in_array($this->id, $visited, true)) {
            return [];
        }
        $visited[] = $this->id;

        $ids = [];
        $children = static::withoutGlobalScopes()
            ->where('parent_road_id', $this->id)
            ->get(['id']);

        foreach ($children as $child) {
            $ids[] = $child->id;
            $ids = array_merge($ids, $child->descendantRoadIds($visited));
        }

        return array_values(array_unique($ids));
    }

    /**
     * Bypass only SystemScope during route model binding so DELETE/SHOW/UPDATE
     * work on any road regardless of the active jurisdiction root.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        return $this->withoutGlobalScope('system_scope')
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->firstOrFail();
    }
}
