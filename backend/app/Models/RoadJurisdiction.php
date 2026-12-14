<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Road-owned pivot and audit record for jurisdictions traversed or served by a road.
 *
 * NOTE: This is a Road domain-owned persistence layer.
 * It holds jurisdiction_public_id with ZERO foreign keys or Eloquent relations
 * to the Jurisdiction Registry module tables.
 */
class RoadJurisdiction extends Model
{
    protected $table = 'road_jurisdiction';

    protected $fillable = [
        'road_id',
        'jurisdiction_id', // legacy nullable column preserved until Migration C
        'jurisdiction_public_id',
        'sequence',
        'is_primary',
        'assignment_source',
        'spatial_classification',
        'traversed_length_meters',
        'detected_at',
        'registry_revision',
        'archived_at',
    ];

    protected $casts = [
        'is_primary'              => 'boolean',
        'sequence'                => 'integer',
        'traversed_length_meters' => 'decimal:2',
        'detected_at'             => 'datetime',
        'archived_at'             => 'datetime',
        'registry_revision'       => 'integer',
    ];

    public function road(): BelongsTo
    {
        return $this->belongsTo(Road::class);
    }

    /** Accessor for backward compatibility with legacy test suites */
    public function getPublicIdAttribute(): ?string
    {
        return $this->jurisdiction_public_id;
    }
}
