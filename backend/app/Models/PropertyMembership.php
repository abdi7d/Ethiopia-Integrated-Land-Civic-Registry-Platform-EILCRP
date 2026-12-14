<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PropertyMembership extends Model
{
    protected $fillable = [
        'property_id',
        'property_unit_id',
        'person_id',
        'membership_type',
        'is_primary',
        'active_primary_guard',   // Set to property_id for active primaries, null otherwise
        'status',
        'started_at',
        'ended_at',
        'approved_by',
        'remarks',
        'residential_membership_id',
        // Note: residential_digital_id removed — use ->residentialMembership->digitalIdentity instead
    ];

    protected $casts = [
        'is_primary'  => 'boolean',
        'started_at'  => 'datetime',
        'ended_at'    => 'datetime',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function propertyUnit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class, 'property_unit_id');
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * The residential membership that anchors this person's root citizen identity.
     * Null for residential memberships themselves.
     * Null for external/commuter persons with no residential record in the system.
     */
    public function residentialMembership(): BelongsTo
    {
        return $this->belongsTo(PropertyMembership::class, 'residential_membership_id');
    }

    /**
     * Non-residential memberships that link back to this residential membership
     * as their root identity (e.g. the school principal who lives here).
     */
    public function linkedMemberships(): HasMany
    {
        return $this->hasMany(PropertyMembership::class, 'residential_membership_id');
    }

    /** The digital identity issued for this membership (if any). */
    public function digitalIdentity(): HasOne
    {
        return $this->hasOne(DigitalIdentity::class, 'property_membership_id');
    }

    /** All workflow history entries for this membership. */
    public function workflowHistories(): HasMany
    {
        return $this->hasMany(WorkflowHistory::class, 'model_id')
                    ->where('model_type', self::class)
                    ->orderByDesc('created_at');
    }

    // ─── Scopes ──────────────────────────────────────────────────────────────

    /** Only currently active memberships (not ended). */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /** Only pending approval. */
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    /** Current memberships: ended_at is null. */
    public function scopeCurrent($query)
    {
        return $query->whereNull('ended_at');
    }

    /** Primary member of a property. */
    public function scopePrimary($query)
    {
        return $query->where('is_primary', true);
    }

    /** Secondary members only. */
    public function scopeSecondary($query)
    {
        return $query->where('is_primary', false);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * End this membership by setting ended_at to now.
     * Append-only — never delete.
     */
    public function end(?string $remarks = null): void
    {
        $this->update([
            'status'   => 'ended',
            'ended_at' => now(),
            'remarks'  => $remarks ?? $this->remarks,
        ]);
    }

    /** True if this membership is currently active and not ended. */
    public function isActive(): bool
    {
        return $this->status === 'active' && $this->ended_at === null;
    }

    /**
     * Get the residential root digital ID number via relationship chain.
     * Replaces the removed residential_digital_id cache column.
     * Returns null if no residential root is linked or no digital ID issued yet.
     */
    public function getResidentialDigitalIdNumberAttribute(): ?string
    {
        return $this->residentialMembership?->digitalIdentity?->resident_id_number;
    }
}
