<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JurisdictionBoundaryVersion extends Model
{
    use HasFactory;

    protected $fillable = [
        'public_id',
        'jurisdiction_id',
        'version_number',
        'boundary_geojson',
        'boundary_wkt',
        'centroid_lat',
        'centroid_lng',
        'area_km2',
        'source_dataset_name',
        'source_dataset_version',
        'source_administrative_level',
        'source_feature_name',
        'source_parent_path',
        'source_feature_id',
        'source_properties_json',
        'validation_status',
        'is_active',
        'effective_date',
        'superseded_date',
        'change_reason',
        'uploaded_by',
    ];

    /**
     * Bootstrap model events.
     */
    protected static function booted(): void
    {
        static::creating(function (JurisdictionBoundaryVersion $version) {
            if (empty($version->public_id)) {
                $version->public_id = method_exists(\Illuminate\Support\Str::class, 'uuid7')
                    ? (string) \Illuminate\Support\Str::uuid7()
                    : (string) \Illuminate\Support\Str::orderedUuid();
            }
        });
    }

    protected $casts = [
        'version_number'         => 'integer',
        'boundary_geojson'       => 'array',
        'centroid_lat'           => 'decimal:7',
        'centroid_lng'           => 'decimal:7',
        'area_km2'               => 'decimal:4',
        'source_properties_json' => 'array',
        'is_active'              => 'boolean',
        /**
         * DATE-only temporal fields — UTC boundary convention.
         *
         * `effective_date` and `superseded_date` are stored as DATE (YYYY-MM-DD), not DATETIME.
         * By system-wide convention these are interpreted as 00:00:00 UTC on the named
         * calendar day. Consumers integrating via the published API or OGC feed must
         * apply this rule when performing sub-day temporal comparisons:
         *
         *   effective_date: "2026-01-15"  →  2026-01-15T00:00:00Z
         *   superseded_date: "2026-06-01" →  2026-06-01T00:00:00Z
         *
         * Note: JurisdictionHierarchyVersion uses DATETIME fields (effective_from / effective_to)
         * and therefore supports time-of-day temporal resolution. Future boundary schema revisions
         * requiring sub-day legal precision must introduce DATETIME effective_from / effective_to
         * fields instead of the current DATE-only columns.
         *
         * See: docs/api/v1/jurisdiction-registry-openapi.yaml §BoundaryVersionSummary.effective_date
         */
        'effective_date'         => 'date',
        'superseded_date'        => 'date',
    ];


    /**
     * The jurisdiction this boundary version belongs to.
     */
    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'jurisdiction_id');
    }

    /**
     * The user who uploaded or committed this boundary version.
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * Topological neighbors linked to this boundary version.
     */
    public function neighbors()
    {
        return $this->hasMany(JurisdictionBoundaryNeighbor::class, 'jurisdiction_boundary_version_id');
    }
}

