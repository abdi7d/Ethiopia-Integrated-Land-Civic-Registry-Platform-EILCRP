<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JurisdictionBoundaryNeighbor extends Model
{
    use HasFactory;

    protected $fillable = [
        'jurisdiction_boundary_version_id',
        'neighbor_jurisdiction_boundary_version_id',
        'relation_type',
        'shared_length_meters',
        'computed_at',
        'verified_by',
        'verification_status',
    ];

    protected $casts = [
        'shared_length_meters' => 'decimal:2',
        'computed_at'          => 'datetime',
    ];

    public function boundaryVersion(): BelongsTo
    {
        return $this->belongsTo(JurisdictionBoundaryVersion::class, 'jurisdiction_boundary_version_id');
    }

    public function neighborBoundaryVersion(): BelongsTo
    {
        return $this->belongsTo(JurisdictionBoundaryVersion::class, 'neighbor_jurisdiction_boundary_version_id');
    }

    public function verifiedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
