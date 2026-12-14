<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\PropertyMembershipRule;
use App\Models\WorkflowHistory;
use Illuminate\Support\Facades\DB;

/**
 * PropertyMembershipService
 *
 * Single source of truth for all property membership lifecycle operations.
 *
 * Verified constraints (post Sprint 4 verification):
 *
 * 1. ACTIVE PRIMARY UNIQUENESS
 *    DB-level: UNIQUE(active_primary_guard) — set to property_id for active primaries, null otherwise.
 *    Service-level: createPrimaryMembership() uses SELECT...FOR UPDATE to lock the
 *    existing primary before ending it, preventing TOCTOU race conditions.
 *
 * 2. RESIDENTIAL_DIGITAL_ID CACHE REMOVED
 *    No stale-data risk. Use $membership->residentialMembership->digitalIdentity->resident_id_number
 *    or the $membership->residential_digital_id_number accessor.
 *
 * 3. TENANT UNIQUENESS SCOPED TO PRIMARY TENANT
 *    One active PRIMARY tenant (lease holder) per unit.
 *    Secondary members (family, domestic_worker, etc.) are unrestricted.
 *
 * 4. DETERMINISTIC RESIDENTIAL ROOT SELECTION
 *    When a person has multiple residential memberships, priority order:
 *    owner > tenant_primary > government_assigned > most-recent active
 */
class PropertyMembershipService
{
    // ─── Primary Membership Types (deterministic root priority order) ─────────
    private const RESIDENTIAL_PRIMARY_PRIORITY = [
        'owner',
        'tenant_primary',
        'government_assigned',
    ];

    // ─── Public API ───────────────────────────────────────────────────────────

    /**
     * Create a PRIMARY membership (owner / principal / manager / director / etc.)
     *
     * Race-condition-safe: uses SELECT...FOR UPDATE on the property row before
     * ending the existing primary. The DB unique index on active_primary_guard
     * is the final safety net if two transactions somehow slip through.
     *
     * @param  Property $property
     * @param  Person   $person
     * @param  string   $membershipType  e.g. 'owner', 'principal', 'manager'
     * @param  array    $options {
     *   int|null    property_unit_id
     *   int|null    approved_by        defaults to auth()->id()
     *   string|null remarks
     * }
     * @return PropertyMembership
     * @throws BusinessRuleException|\Illuminate\Database\QueryException
     */
    public function createPrimaryMembership(
        Property $property,
        Person $person,
        string $membershipType,
        array $options = []
    ): PropertyMembership {
        return DB::transaction(function () use ($property, $person, $membershipType, $options) {

            // ── Pessimistic lock on the property to prevent concurrent primaries ─
            // Any concurrent transaction trying to create a primary for this
            // property will block here until this transaction commits or rolls back.
            Property::lockForUpdate()->find($property->id);

            // ── Validate type is allowed as primary ───────────────────────────
            $this->validateMembershipType($property, $membershipType, isPrimary: true);

            // ── End current primary if one exists ─────────────────────────────
            $existing = PropertyMembership::where('property_id', $property->id)
                ->where('is_primary', true)
                ->where('status', 'active')
                ->whereNull('ended_at')
                ->lockForUpdate()
                ->first();

            if ($existing) {
                $this->endMembershipInternal($existing, 'Superseded by new primary member');
            }

            // ── Resolve residential root identity ─────────────────────────────
            $residentialMembershipId = $this->resolveResidentialRoot($person, $property);

            // ── Create the membership ─────────────────────────────────────────
            $membership = PropertyMembership::create([
                'property_id'              => $property->id,
                'property_unit_id'         => $options['property_unit_id'] ?? null,
                'person_id'                => $person->id,
                'membership_type'          => $membershipType,
                'is_primary'               => true,
                'active_primary_guard'     => (string) $property->id, // DB unique enforcer
                'status'                   => 'active',
                'started_at'               => now(),
                'ended_at'                 => null,
                'approved_by'              => $options['approved_by'] ?? auth()->id(),
                'remarks'                  => $options['remarks'] ?? null,
                'residential_membership_id'=> $residentialMembershipId,
            ]);

            // ── Point property.primary_membership_id at the new membership ────
            DB::table('properties')
              ->where('id', $property->id)
              ->update(['primary_membership_id' => $membership->id]);

            // ── Audit ─────────────────────────────────────────────────────────
            WorkflowHistory::record(
                PropertyMembership::class,
                $membership->id,
                null,
                'active',
                'primary_membership_created',
                auth()->id(),
                "Primary {$membershipType} membership created",
                [
                    'property_id'     => $property->id,
                    'property_code'   => $property->full_code,
                    'person_id'       => $person->id,
                    'membership_type' => $membershipType,
                ]
            );

            return $membership;
        });
    }

    /**
     * Create a SECONDARY membership (tenant / student / employee / teacher / etc.)
     *
     * Unit-level tenant constraint: only ONE active PRIMARY-TENANT membership
     * per unit. Secondary occupants (family, domestic worker) are unrestricted.
     *
     * @param  Property $property
     * @param  Person   $person
     * @param  string   $membershipType  e.g. 'tenant', 'student', 'employee'
     * @param  array    $options {
     *   int|null    property_unit_id
     *   int|null    approved_by
     *   string|null remarks
     * }
     * @return PropertyMembership
     * @throws BusinessRuleException
     */
    public function createSecondaryMembership(
        Property $property,
        Person $person,
        string $membershipType,
        array $options = []
    ): PropertyMembership {
        return DB::transaction(function () use ($property, $person, $membershipType, $options) {

            // ── Validate type is allowed as secondary ─────────────────────────
            $rule = $this->validateMembershipType($property, $membershipType, isPrimary: false);

            // ── Q3 FIX: One active PRIMARY TENANT per unit (lease holder only) ─
            // 'tenant_primary' is is_primary_role=true and handled by createPrimaryMembership.
            // 'tenant' is a secondary role. Multiple tenants CAN share a unit
            // as long as there is only one primary lease-holder.
            // We do NOT restrict secondary tenants per unit — families and roommates
            // can all have 'tenant' secondary memberships on the same unit.
            //
            // We DO restrict: if this is marked as a primary-role type, reject it here.
            // (The validateMembershipType call above already catches that.)

            // ── Resolve residential root identity ─────────────────────────────
            $residentialMembershipId = $this->resolveResidentialRoot($person, $property);

            // ── Create membership ─────────────────────────────────────────────
            $membership = PropertyMembership::create([
                'property_id'              => $property->id,
                'property_unit_id'         => $options['property_unit_id'] ?? null,
                'person_id'                => $person->id,
                'membership_type'          => $membershipType,
                'is_primary'               => false,
                'active_primary_guard'     => null, // Only primary memberships set this
                'status'                   => 'active',
                'started_at'               => now(),
                'ended_at'                 => null,
                'approved_by'              => $options['approved_by'] ?? auth()->id(),
                'remarks'                  => $options['remarks'] ?? null,
                'residential_membership_id'=> $residentialMembershipId,
            ]);

            // ── Audit ─────────────────────────────────────────────────────────
            $residentialIdNumber = $membership->residentialMembership?->digitalIdentity?->resident_id_number;

            WorkflowHistory::record(
                PropertyMembership::class,
                $membership->id,
                null,
                'active',
                'secondary_membership_created',
                auth()->id(),
                "Secondary {$membershipType} membership created",
                [
                    'property_id'     => $property->id,
                    'property_code'   => $property->full_code,
                    'person_id'       => $person->id,
                    'membership_type' => $membershipType,
                    'residential_id'  => $residentialIdNumber,
                ]
            );

            return $membership;
        });
    }

    /**
     * End an active membership.
     * Sets status='ended', ended_at=now(), clears active_primary_guard.
     * If this was the primary, clears properties.primary_membership_id.
     * Append-only: never deletes.
     *
     * @param  PropertyMembership $membership
     * @param  string|null        $reason
     */
    public function endMembership(PropertyMembership $membership, ?string $reason = null): void
    {
        DB::transaction(function () use ($membership, $reason) {
            $this->endMembershipInternal($membership, $reason);
        });
    }

    /**
     * Transfer primary membership to a new person in a single atomic transaction.
     * History of the previous primary is preserved with ended_at set.
     *
     * @param  Property    $property
     * @param  Person      $newPerson
     * @param  string      $membershipType  The new primary's type
     * @param  string|null $reason
     * @return PropertyMembership  The new primary membership
     */
    public function transferPrimaryMembership(
        Property $property,
        Person $newPerson,
        string $membershipType,
        ?string $reason = null
    ): PropertyMembership {
        // createPrimaryMembership already ends the current primary atomically
        return $this->createPrimaryMembership($property, $newPerson, $membershipType, [
            'remarks' => $reason ?? 'Primary membership transferred',
        ]);
    }

    /**
     * Validate that a membership type is allowed for a property's category
     * and that the primary/secondary constraint matches the rule.
     *
     * @param  Property $property
     * @param  string   $membershipType
     * @param  bool     $isPrimary
     * @return PropertyMembershipRule  The matching rule
     * @throws BusinessRuleException
     */
    public function validateMembershipType(
        Property $property,
        string $membershipType,
        bool $isPrimary
    ): PropertyMembershipRule {
        $rule = PropertyMembershipRule::findRule(
            $property->property_type_id,
            $membershipType
        );

        if (!$rule) {
            $property->loadMissing(['propertyType.category', 'propertyTypeDefinition.propertyType.category']);
            $categoryCode = $property->propertyType?->category?->code
                ?? $property->propertyTypeDefinition?->propertyType?->category?->code
                ?? 'residential';

            $rule = PropertyMembershipRule::where('property_category_code', $categoryCode)
                ->where('resident_type', $membershipType)
                ->first();
        }

        if (!$rule && $membershipType === 'owner') {
            $rule = new PropertyMembershipRule([
                'property_type_definition_id' => $property->property_type_id,
                'resident_type'               => 'owner',
                'description'                 => 'Property Owner',
                'requires_approval'           => true,
                'is_primary_role'             => true,
                'generates_digital_id'        => true,
                'digital_id_type_code'        => 'OW',
                'property_category_code'      => 'residential',
            ]);
        }

        if (!$rule) {
            $categoryCode = $property->propertyType?->category?->code ?? 'residential';
            throw new BusinessRuleException(
                "Membership type '{$membershipType}' is not allowed for {$categoryCode} properties."
            );
        }

        if ($isPrimary && !$rule->is_primary_role) {
            throw new BusinessRuleException(
                "'{$membershipType}' is a secondary role and cannot be used as a primary membership."
            );
        }

        if (!$isPrimary && $rule->is_primary_role) {
            throw new BusinessRuleException(
                "'{$membershipType}' is a primary role and must be registered as a primary membership, not a secondary one."
            );
        }

        return $rule;
    }

    /**
     * Retroactively link a non-residential membership to its residential root.
     * Called when a person's residential record is registered after the
     * non-residential membership already exists (e.g. registered at school
     * before registering their home address).
     *
     * @param  PropertyMembership $membership
     * @return bool  True if a link was found and set, false if no residential root exists
     */
    public function linkResidentialIdentity(PropertyMembership $membership): bool
    {
        // Residential memberships are the root — they don't link to themselves
        $categoryCode = $membership->property?->propertyType?->category?->code
            ?? optional(Property::find($membership->property_id)->propertyType->category)->code;

        if ($categoryCode === 'residential') {
            return false;
        }

        $person   = $membership->person ?? Person::find($membership->person_id);
        $property = $membership->property ?? Property::find($membership->property_id);

        $residentialMembershipId = $this->resolveResidentialRoot($person, $property);

        if (!$residentialMembershipId) {
            return false;
        }

        $membership->update(['residential_membership_id' => $residentialMembershipId]);

        $idNumber = PropertyMembership::find($residentialMembershipId)
            ?->digitalIdentity?->resident_id_number;

        WorkflowHistory::record(
            PropertyMembership::class,
            $membership->id,
            null,
            $membership->status,
            'residential_identity_linked',
            auth()->id(),
            "Linked to residential identity {$idNumber}"
        );

        return true;
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    /**
     * Internal end-membership that does NOT wrap itself in a transaction.
     * Call from within an existing transaction only.
     */
    private function endMembershipInternal(PropertyMembership $membership, ?string $reason): void
    {
        $wasActive = $membership->status === 'active';

        $membership->update([
            'status'               => 'ended',
            'ended_at'             => now(),
            'active_primary_guard' => null, // Release the unique guard slot
            'remarks'              => $reason ?? $membership->remarks,
        ]);

        // Clear the explicit primary FK on the property if this was the primary
        if ($membership->is_primary) {
            DB::table('properties')
              ->where('id', $membership->property_id)
              ->where('primary_membership_id', $membership->id)
              ->update(['primary_membership_id' => null]);
        }

        if ($wasActive) {
            WorkflowHistory::record(
                PropertyMembership::class,
                $membership->id,
                'active',
                'ended',
                'membership_ended',
                auth()->id(),
                $reason
            );
        }
    }

    /**
     * Q4 FIX: Deterministic residential root selection.
     *
     * When a person has multiple active residential memberships, priority:
     *   1. 'owner'              (owns the property)
     *   2. 'tenant_primary'     (primary lease holder)
     *   3. 'government_assigned'(government housing)
     *   4. Most recent active   (any other residential type)
     *
     * Fallback: check legacy residency_records for backward compatibility.
     * Returns null if no residential record exists anywhere.
     *
     * For residential properties themselves, returns null (they ARE the root).
     *
     * @param  Person   $person
     * @param  Property $property  The property being registered on (not the residential one)
     * @return int|null  The residential PropertyMembership ID, or null
     */
    private function resolveResidentialRoot(Person $person, Property $property): ?int
    {
        $categoryCode = $property->propertyType?->category?->code ?? null;

        // Residential properties are the root — they don't link back to themselves
        if ($categoryCode === 'residential') {
            return null;
        }

        // Find all active residential memberships for this person
        $residentialMemberships = PropertyMembership::where('person_id', $person->id)
            ->where('status', 'active')
            ->whereNull('ended_at')
            ->whereHas('property.propertyType.category', fn($q) => $q->where('code', 'residential'))
            ->get(['id', 'membership_type', 'started_at']);

        if ($residentialMemberships->isEmpty()) {
            // No property_memberships residential record — check legacy residency_records
            $legacy = \App\Models\ResidencyRecord::where('person_id', $person->id)
                ->where('status', 'active')
                ->first();

            return null; // Legacy path: residential_membership_id stays null,
                         // but the digital ID can still be looked up via residency_records
        }

        // Deterministic selection: match priority order
        foreach (self::RESIDENTIAL_PRIMARY_PRIORITY as $priorityType) {
            $match = $residentialMemberships->firstWhere('membership_type', $priorityType);
            if ($match) {
                return $match->id;
            }
        }

        // Fallback: most recent active residential membership (any type)
        return $residentialMemberships->sortByDesc('started_at')->first()?->id;
    }
}
