<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class JurisdictionLineage extends Model
{
    use HasFactory;

    protected $table = 'jurisdiction_lineage';

    protected $fillable = [
        'public_id',
        'predecessor_jurisdiction_id',
        'successor_jurisdiction_id',
        'relation_type',
        'change_order_id',
        'transferred_geometry',
        'transferred_geojson',
        'transferred_area_percentage',
        'effective_date',
        'legal_reference',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'transferred_geojson'         => 'array',
        'transferred_area_percentage' => 'decimal:2',
        'effective_date'              => 'date',
    ];

    protected static function booted(): void
    {
        static::creating(function (JurisdictionLineage $lineage) {
            if (empty($lineage->public_id)) {
                $lineage->public_id = method_exists(Str::class, 'uuid7')
                    ? (string) Str::uuid7()
                    : (string) Str::orderedUuid();
            }

            if (empty($lineage->effective_date)) {
                $lineage->effective_date = now()->toDateString();
            }
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function predecessor(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'predecessor_jurisdiction_id')->withoutGlobalScopes();
    }

    public function successor(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'successor_jurisdiction_id')->withoutGlobalScopes();
    }

    public function changeOrder(): BelongsTo
    {
        return $this->belongsTo(JurisdictionChangeOrder::class, 'change_order_id');
    }
}
