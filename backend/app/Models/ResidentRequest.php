<?php

namespace App\Models;

use App\Traits\SystemScope;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ResidentRequest extends Model
{
    use HasFactory, SystemScope;

    protected $guarded = [];
    protected $casts = [
        'request_data'    => 'array',
        'resulted_in'     => 'array',
        'is_property_draft' => 'boolean',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(PropertyUnit::class, 'property_unit_id');
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function targetPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'target_person_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(ResidentRequestDocument::class, 'request_id');
    }

    public function linkedResidential(): BelongsTo
    {
        return $this->belongsTo(DigitalIdentity::class, 'linked_residential_id', 'resident_id_number');
    }

    /** The PropertyMembership created when this request was approved. */
    public function resultedMembership(): BelongsTo
    {
        return $this->belongsTo(PropertyMembership::class, 'resulted_membership_id');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Derive the canonical membership_type from legacy request_type.
     * Used during the transition period before all code writes membership_type directly.
     *
     * Mapping:
     *   add_owner              → owner
     *   add_family_member      → family_member
     *   add_tenant             → tenant
     *   add_relative           → relative
     *   add_spouse             → spouse
     *   add_child              → child
     *   add_domestic_worker    → domestic_worker
     *   register_tenant        → tenant
     *   move_out               → (lifecycle, not a membership type)
     *   issue_id               → (action, not a membership type)
     */
    public function getEffectiveMembershipTypeAttribute(): ?string
    {
        if ($this->membership_type) {
            return $this->membership_type;
        }

        return match ($this->request_type) {
            'add_owner'           => 'owner',
            'add_family_member'   => 'family_member',
            'add_tenant',
            'register_tenant'     => 'tenant',
            'add_relative'        => 'relative',
            'add_spouse'          => 'spouse',
            'add_child'           => 'child',
            'add_domestic_worker' => 'domestic_worker',
            default               => ltrim($this->request_type ?? '', 'add_'),
        };
    }

    /**
     * True if this is a primary member request (owner/principal/manager/etc.)
     */
    public function isPrimaryRequest(): bool
    {
        $type = $this->getEffectiveMembershipTypeAttribute();
        return in_array($type, [
            'owner', 'tenant_primary', 'government_assigned',
            'principal', 'director', 'administrator',
            'manager', 'operator',
            'office_head',
            'head_doctor',
        ]);
    }
}
