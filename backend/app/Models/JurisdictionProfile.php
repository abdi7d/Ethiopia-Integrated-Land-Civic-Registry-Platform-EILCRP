<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class JurisdictionProfile extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'jurisdiction_id',
        'centroid_lat',
        'centroid_lng',
        'area_km2',
        'elevation_m',
        'population',
        'population_year',
        'bordering_names',
        'boundary_wkt',
        'established_year',
        'timezone',
        'data_source',
        'office_address',
        'boundary_segments',
        'portal_tagline',
        'portal_description',
        'portal_vision',
        'portal_banner_url',
        'portal_announcements',
        'portal_links',
        'portal_is_published',
    ];

    protected $casts = [
        'centroid_lat'         => 'decimal:7',
        'centroid_lng'         => 'decimal:7',
        'area_km2'             => 'decimal:4',
        'elevation_m'          => 'integer',
        'population'           => 'integer',
        'population_year'      => 'integer',
        'established_year'     => 'integer',
        'bordering_names'      => 'array',
        'boundary_segments'    => 'array',
        'portal_announcements' => 'array',
        'portal_links'         => 'array',
        'portal_is_published'  => 'boolean',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function jurisdiction(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class);
    }
}
