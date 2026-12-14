<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class JurisdictionHierarchyVersion extends Model
{
    use HasFactory;

    protected $fillable = [
        'public_id',
        'child_jurisdiction_id',
        'parent_jurisdiction_id',
        'jurisdiction_type_id',
        'change_order_id',
        'name_snapshot',
        'code_snapshot',
        'full_path_snapshot',
        'full_path_code_snapshot',
        'effective_from',
        'effective_to',
        'is_active',
        'revision',
        'created_by',
    ];

    protected $casts = [
        'effective_from' => 'datetime',
        'effective_to'   => 'datetime',
        'is_active'      => 'boolean',
        'revision'       => 'integer',
    ];

    protected static function booted(): void
    {
        static::creating(function (JurisdictionHierarchyVersion $version) {
            if (empty($version->attributes['public_id'])) {
                $version->public_id = method_exists(Str::class, 'uuid7')
                    ? (string) Str::uuid7()
                    : (string) Str::orderedUuid();
            }

            if (empty($version->attributes['effective_from'])) {
                $version->effective_from = now();
            }

            if (!isset($version->attributes['is_active'])) {
                $version->is_active = true;
            }
        });
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function child(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'child_jurisdiction_id')->withoutGlobalScopes();
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Jurisdiction::class, 'parent_jurisdiction_id')->withoutGlobalScopes();
    }

    public function jurisdictionType(): BelongsTo
    {
        return $this->belongsTo(JurisdictionType::class, 'jurisdiction_type_id');
    }

    public function changeOrder(): BelongsTo
    {
        return $this->belongsTo(JurisdictionChangeOrder::class, 'change_order_id');
    }

    // ─── Scopes ───────────────────────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeAsOf($query, Carbon|string $date)
    {
        $target = is_string($date) ? Carbon::parse($date) : $date;

        return $query->where('effective_from', '<=', $target)
            ->where(function ($q) use ($target) {
                $q->whereNull('effective_to')
                  ->orWhere('effective_to', '>', $target);
            });
    }
}
