<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\AuditLog;
use App\Models\DigitalIdentity;
use App\Models\Household;
use App\Models\HouseholdMember;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\PropertyMembershipRule;
use App\Models\PropertyOwnership;
use App\Models\ResidentRequest;
use App\Models\ResidencyRecord;
use App\Models\WorkflowHistory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * PropertyMembershipApprovalService
 *
 * Sprint 5 — Replaces ResidentRequestApprovalService.
 *
 * Handles approval of ALL resident requests across ALL property categories.
 * Drives the two distinct approval paths:
 *
 * Path A — Primary Membership (owner / principal / manager / director)
 *   Creates: Person → PropertyMembership(primary) → DigitalIdentity → Portal Credentials
 *   Also creates: PropertyOwnership (residential/commercial owners only)
 *   Also creates: ResidencyRecord (residential only — legacy ledger)
 *
 * Path B — Secondary Membership (tenant / student / teacher / employee / family)
 *   Creates: Person → PropertyMembership(secondary) → DigitalIdentity (if rule.generates_digital_id)
 *   No portal credentials. No ownership.
 *
 * Old service (ResidentRequestApprovalService) is kept intact for backward compat.
 * New code should call this service. Both can coexist during migration.
 */
class PropertyMembershipApprovalService
{
    public function __construct(
        private PropertyMembershipService $membershipService,
        private DigitalIdentityService $identityService,
        private ResidencyService $residencyService
    ) {}

    // ─── Main Entry Point ─────────────────────────────────────────────────────

    /**
     * Approve a ResidentRequest using the new membership-driven flow.
     *
     * Detects whether this is a primary or secondary request and routes accordingly.
     * All operations are inside a single DB transaction.
     *
     * @param  ResidentRequest $request
     * @return array {
     *   membership: PropertyMembership,
     *   digital_identity: DigitalIdentity|null,
     *   portal_pin: string|null   (plain text, primary only, return once)
     * }
     * @throws BusinessRuleException
     */
    public function approve(ResidentRequest $request): array
    {
        return DB::transaction(function () use ($request) {

            $property = $request->property
                ?? Property::with('propertyType.category')->find($request->property_id);
            $data     = $request->request_data ?? [];

            // ── Review 3: membership_type is CANONICAL — request_type is legacy ──
            // Priority: explicit membership_type column > derived from request_type.
            // Never let request_type silently override membership_type.
            $membershipType = $request->membership_type
                ?? $this->deriveMembershipType($request);

            $isPrimary = $this->isPrimaryType($membershipType);

            // ── 1. Create or link Person ──────────────────────────────────────
            $person = $this->createOrLinkPerson($data);

            // ── 2. Route to appropriate path ──────────────────────────────────
            $result = $isPrimary
                ? $this->approvePrimary($request, $property, $person, $membershipType, $data)
                : $this->approveSecondary($request, $property, $person, $membershipType, $data);

            // ── 3. Mark request approved ──────────────────────────────────────
            $request->update([
                'status'                 => 'approved',
                'membership_type'        => $membershipType,  // Always write canonical type
                'resulted_membership_id' => $result['membership']->id,
                'resulted_in'            => array_filter([
                    'person_id'           => $person->id,
                    'membership_id'       => $result['membership']->id,
                    'digital_identity_id' => $result['digital_identity']?->id,
                    'portal_username'     => $result['portal_username'] ?? null,
                    'portal_pin'          => $result['portal_pin'] ?? null,
                    'ownership_id'        => $result['ownership_id'] ?? null,
                    'residency_id'        => $result['residency_id'] ?? null,
                ]),
                'reviewed_by'  => auth()->id(),
                'reviewed_at'  => now(),
            ]);

            // ── 4. Audit ──────────────────────────────────────────────────────
            WorkflowHistory::record(
                ResidentRequest::class,
                $request->id,
                'submitted',
                'approved',
                'request_approved',
                auth()->id(),
                null,
                [
                    'membership_type' => $membershipType,
                    'is_primary'      => $isPrimary,
                    'person_id'       => $person->id,
                    'property_id'     => $property->id,
                    'category'        => $property->propertyType?->category?->code,
                ]
            );

            return $result;
        });
    }

    /**
     * Reject a ResidentRequest.
     *
     * @param  ResidentRequest $request
     * @param  string          $reason
     */
    public function reject(ResidentRequest $request, string $reason): void
    {
        $request->update([
            'status'       => 'rejected',
            'reviewed_by'  => auth()->id(),
            'reviewed_at'  => now(),
            'review_notes' => $reason,
        ]);

        WorkflowHistory::record(
            ResidentRequest::class,
            $request->id,
            'submitted',
            'rejected',
            'request_rejected',
            auth()->id(),
            $reason
        );
    }

    // ─── Path A: Primary Membership ───────────────────────────────────────────

    /**
     * Approve a PRIMARY membership request.
     *
     * Creates:
     *  - PropertyMembership (primary, is_primary=true)
     *  - PropertyOwnership (if ownership types: owner / tenant_primary for residential/commercial)
     *  - ResidencyRecord (residential only — legacy ledger compatibility)
     *  - DigitalIdentity
     *  - Portal credentials on the Property
     *
     * @return array{membership, digital_identity, portal_username, portal_pin}
     */
    private function approvePrimary(
        ResidentRequest $request,
        Property $property,
        Person $person,
        string $membershipType,
        array $data
    ): array {
        // ── Resolve effective property type dynamically (unit-level first for mixed use, fallback to building) ──
        $unit = $request->property_unit_id ? \App\Models\PropertyUnit::find($request->property_unit_id) : null;
        $effectiveType = $unit?->effectivePropertyType() ?? $property->propertyType;

        $generatesResidency = $effectiveType ? $effectiveType->generatesResidencyLedger() : true;
        $requiresTitleDeed  = $effectiveType ? $effectiveType->requiresTitleDeed() : true;
        $typeCode           = $effectiveType?->code ?? 'residential';
        $categoryCode       = $effectiveType?->category?->code ?? 'residential';

        // ── Create primary membership ─────────────────────────────────────────
        // For local residents (is_local_resident = 'yes'), link their residential
        // membership as the root identity via residential_membership_id.
        $residentialMembershipId = null;
        if (($data['is_local_resident'] ?? '') === 'yes' || ($data['is_local_resident'] ?? '') === true) {
            $residentialMembership = \App\Models\PropertyMembership::where('person_id', $person->id)
                ->where('status', 'active')
                ->whereNull('ended_at')
                ->whereHas('property.propertyType', fn($q) => $q->where('generates_residency_ledger', true))
                ->first();
            $residentialMembershipId = $residentialMembership?->id;
        }

        $membership = $this->membershipService->createPrimaryMembership(
            $property,
            $person,
            $membershipType,
            [
                'property_unit_id'          => $request->property_unit_id,
                'approved_by'               => auth()->id(),
                'remarks'                   => $data['remarks'] ?? null,
                'residential_membership_id' => $residentialMembershipId,
            ]
        );

        // ── Create ownership record — ONLY for types requiring title deed ──────
        $ownershipId = null;
        if ($membershipType === 'owner' && $requiresTitleDeed) {
            $this->validateOwnershipShares($property, $data);
            $ownership   = $this->createOwnership($property, $person, $data, $request->property_unit_id);
            $ownershipId = $ownership->id;
        }

        // ── Determine scenario ───────────────────────────────────────────────
        $scenario = $data['residency_scenario']
            ?? $request->request_data['residency_scenario']
            ?? (($data['is_local_resident'] ?? '') === 'no' ? 'intra_city_resident' : 'on_site_resident');

        $isExternalScenario = in_array($scenario, ['commuter', 'external_resident', 'diaspora_resident', 'external', 'scenario_3', 'external_commuter'])
            || ($person->is_commuter ?? false)
            || (($person->residency_category ?? '') === 'commuter')
            || (($data['residency_category'] ?? '') === 'commuter');

        // ── ResidencyRecord + Household ONLY for On-Site Primary Domicile ──────
        // For commuters or secondary in-city holdings, do not create a primary residency record
        $residencyId = null;
        if ($generatesResidency && !$isExternalScenario && $scenario === 'on_site_resident') {
            $household   = $this->findOrCreateHousehold($property, $request->property_unit_id);
            $this->addHouseholdMember($household, $person, 'head', true);
            $residency   = $this->createResidencyRecord($property, $person, $household, $request, 'owner_occupant');
            $residencyId = $residency->id;
        }

        // ── Digital Identity Linking (Decoupled from Land Verification) ─────────
        // Property verification does NOT generate or issue Digital Resident IDs.
        // It ONLY reuses an existing citizen Digital Identity if one already exists.
        $digitalIdentity = null;
        if (!$isExternalScenario && $generatesResidency) {
            $existingIdentity = \App\Models\DigitalIdentity::where('person_id', $person->id)->first();
            if ($existingIdentity) {
                $digitalIdentity = $existingIdentity;
            }
        }
        // Commuters ($isExternalScenario) and Non-Residency properties ($generatesResidency === false)
        // NEVER receive a Digital Resident ID. Their ownership is anchored strictly to their Fayda FIN.

        // ── Generate portal credentials ───────────────────────────────────────
        // BUG 12 fix: only generate new credentials if the property doesn't already
        // have a portal password set. This prevents locking out an existing logged-in
        // principal when a second approval runs (e.g. retried registration).
        $plainPin = null;
        $isPinChanged = (bool) ($property->metadata['pin_changed'] ?? false);
        if (!$isPinChanged) {
            $plainPin = $property->metadata['initial_pin'] ?? null;
            if (empty($plainPin) || empty($property->portal_password)) {
                $plainPin = $this->generatePin();
                $property->update([
                    'portal_username' => $property->portal_username ?: $property->full_code,
                    'portal_password' => Hash::make($plainPin),
                    'metadata'        => array_merge($property->metadata ?? [], [
                        'pin_changed' => false,
                        'initial_pin' => $plainPin,
                    ]),
                ]);
            } elseif (empty($property->portal_username)) {
                $property->update(['portal_username' => $property->full_code]);
            }
        }

        return [
            'membership'      => $membership,
            'digital_identity'=> $digitalIdentity,
            'portal_username' => $property->full_code,
            'portal_pin'      => $plainPin,  // null if credentials already existed
            'ownership_id'    => $ownershipId,
            'residency_id'    => $residencyId,
        ];
    }

    // ─── Path B: Secondary Membership ────────────────────────────────────────

    /**
     * Approve a SECONDARY membership request.
     *
     * Creates:
     *  - PropertyMembership (secondary, is_primary=false)
     *  - DigitalIdentity (only if rule.generates_digital_id = true)
     *  - HouseholdMember + ResidencyRecord for RESIDENTIAL properties only
     *
     * No portal credentials. No ownership.
     *
     * @return array{membership, digital_identity}
     */
    private function approveSecondary(
        ResidentRequest $request,
        Property $property,
        Person $person,
        string $membershipType,
        array $data
    ): array {
        // ── Resolve effective property type dynamically (unit-level first for mixed use, fallback to building) ──
        $unit = $request->property_unit_id ? \App\Models\PropertyUnit::find($request->property_unit_id) : null;
        $effectiveType = $unit?->effectivePropertyType() ?? $property->propertyType;

        $generatesResidency = $effectiveType ? $effectiveType->generatesResidencyLedger() : true;
        $categoryCode       = $effectiveType?->category?->code ?? 'residential';

        // ── Create secondary membership ───────────────────────────────────────
        // For local residents, link their residential membership as root identity
        $residentialMembershipId = null;
        if (($data['is_local_resident'] ?? '') === 'yes' || ($data['is_local_resident'] ?? '') === true) {
            $residentialMembership = \App\Models\PropertyMembership::where('person_id', $person->id)
                ->where('status', 'active')
                ->whereNull('ended_at')
                ->whereHas('property.propertyType', fn($q) => $q->where('generates_residency_ledger', true))
                ->first();
            $residentialMembershipId = $residentialMembership?->id;
        }

        $membership = $this->membershipService->createSecondaryMembership(
            $property,
            $person,
            $membershipType,
            [
                'property_unit_id'          => $request->property_unit_id,
                'approved_by'               => auth()->id(),
                'remarks'                   => $data['remarks'] ?? null,
                'residential_membership_id' => $residentialMembershipId,
            ]
        );

        // ── Determine scenario ───────────────────────────────────────────────
        $scenario = $data['residency_scenario']
            ?? $request->request_data['residency_scenario']
            ?? (($data['is_local_resident'] ?? '') === 'no' ? 'intra_city_resident' : 'on_site_resident');

        $isExternalScenario = in_array($scenario, ['commuter', 'external_resident', 'diaspora_resident', 'external', 'scenario_3', 'external_commuter'])
            || ($person->is_commuter ?? false)
            || (($person->residency_category ?? '') === 'commuter')
            || (($data['residency_category'] ?? '') === 'commuter');

        // ── Household + ResidencyRecord for types generating residency ledger ──
        $residencyId = null;
        if ($generatesResidency && !$isExternalScenario) {
            $household   = $this->findOrCreateHousehold($property, $request->property_unit_id);
            $householdRole = $this->mapMembershipTypeToHouseholdRole($membershipType);
            $this->addHouseholdMember($household, $person, $householdRole, false);
            $residencyType = $this->mapMembershipTypeToResidencyType($membershipType);
            $residency     = $this->createResidencyRecord($property, $person, $household, $request, $residencyType);
            $residencyId   = $residency->id;
        }

        // ── Link existing digital identity if present (Decoupled from Land Verification) ──
        $digitalIdentity = null;
        if (!$isExternalScenario && $generatesResidency) {
            $digitalIdentity = \App\Models\DigitalIdentity::where('person_id', $person->id)->first();
        }

        return [
            'membership'      => $membership,
            'digital_identity'=> $digitalIdentity,
            'residency_id'    => $residencyId,
        ];
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    /**
     * Create or link a Person record (deduplication).
     * Match by: first_name + middle_name + last_name + date_of_birth.
     * If found: update with any new data. If not: create new.
     */
    private function createOrLinkPerson(array $data): Person
    {
        // ── Priority 1: Link via attached residential Digital ID ──────────────
        // When a residential ID is provided (institutional local-resident flow),
        // find the person who owns that ID — this is the most reliable dedup path.
        $attachedId = trim($data['attached_resident_id'] ?? '');
        $isLocal    = ($data['is_local_resident'] ?? '') === 'yes'
                   || ($data['is_local_resident'] ?? '') === true;

        if ($isLocal && $attachedId) {
            $linkedIdentity = \App\Models\DigitalIdentity::whereRaw('UPPER(resident_id_number) = UPPER(?)', [$attachedId])
                ->first();

            if ($linkedIdentity?->person) {
                $existing = $linkedIdentity->person;
                // Update with any newly provided non-empty data
                $updates = array_filter([
                    'phone'        => $data['phone']        ?? null ?: null,
                    'email'        => $data['email']        ?? null ?: null,
                    'work_email'   => $data['work_email']   ?? null ?: null,
                    'occupation'   => $data['occupation']   ?? null ?: null,
                    'employee_id_field' => null, // not a model column, ignore
                ], fn($v) => $v !== null && $v !== '');
                unset($updates['employee_id_field']);
                if (!empty($updates)) {
                    $existing->update($updates);
                }
                return $existing->fresh();
            }
        }

        // ── Priority 2: Deduplicate by Fayda National ID (FIN) ───────────────
        $faydaFin = trim($data['fayda_fin'] ?? '');
        if ($faydaFin) {
            $existingByFayda = Person::where('fayda_fin', $faydaFin)->first();
            if ($existingByFayda) {
                $existingExtra = is_array($existingByFayda->extra_attributes) ? $existingByFayda->extra_attributes : [];
                $newExtra = array_filter([
                    'previous_kebele_name' => $data['previous_kebele_name'] ?? null,
                    'kebele_clearance_path'=> $data['kebele_clearance_path'] ?? null,
                    'external_kebele_id'   => $data['external_kebele_id'] ?? null,
                ], fn($v) => $v !== null && $v !== '');
                $mergedExtra = array_merge($existingExtra, $newExtra);

                $updates = array_filter([
                    'blood_group'       => $data['blood_group'] ?? null ?: null,
                    'disability_status' => $data['disability_status'] ?? null ?: null,
                    'mother_name'       => $data['mother_name'] ?? null ?: null,
                    'birth_place'       => $data['birth_place'] ?? null ?: null,
                    'occupation'        => $data['occupation'] ?? null ?: null,
                    'marital_status'    => $data['marital_status'] ?? null ?: null,
                    'phone'             => $data['phone'] ?? null ?: null,
                    'kebele_id_number'  => $data['kebele_id_number'] ?? $data['external_kebele_id'] ?? null ?: null,
                    'extra_attributes'  => !empty($mergedExtra) ? $mergedExtra : null,
                ], fn($v) => $v !== null && $v !== '');
                if (!empty($updates)) {
                    $existingByFayda->update($updates);
                }
                return $existingByFayda->fresh();
            }
        }

        // ── Priority 3: Deduplicate by name + DOB ─────────────────────────────
        $existing = Person::where('first_name', $data['first_name'])
            ->where('middle_name', $data['middle_name'] ?? null)
            ->where('last_name', $data['last_name'] ?? null)
            ->where('date_of_birth', $data['date_of_birth'] ?? null)
            ->first();

        // Build extra_attributes array for extended metadata (commuters, institutions, employees)
        $existingExtra = is_array($existing?->extra_attributes) ? $existing->extra_attributes : [];
        $newExtra = array_filter([
            'is_local_resident'    => $data['is_local_resident'] ?? null,
            'attached_resident_id' => $data['attached_resident_id'] ?? null,
            'commuter_home_city'   => $data['commuter_home_city'] ?? null,
            'external_kebele_id'   => $data['external_kebele_id'] ?? null,
            'previous_kebele_name' => $data['previous_kebele_name'] ?? null,
            'kebele_clearance_path'=> $data['kebele_clearance_path'] ?? null,
            'employee_id'          => $data['employee_id'] ?? null,
            'designation'          => $data['designation'] ?? null,
            'work_email'           => $data['work_email'] ?? null,
            'residency_scenario'   => $data['residency_scenario'] ?? null,
        ], fn($v) => $v !== null && $v !== '');

        $mergedExtra = array_merge($existingExtra, $newExtra);

        $membershipType = $data['type'] ?? $data['membership_type'] ?? 'owner';
        $personType     = $this->mapToPersonType($membershipType);

        $personData = [
            'first_name'         => $data['first_name'],
            'middle_name'        => $data['middle_name'] ?? null,
            'last_name'          => $data['last_name'] ?? null,
            'gender'             => $data['gender'] ?? 'male',
            'date_of_birth'      => $data['date_of_birth'] ?? null,
            'phone'              => $data['phone']  ?? null ?: null,
            'email'              => $data['email'] ?? $data['work_email'] ?? null ?: null,
            'photo_path'         => $data['photo_path'] ?? null ?: null,
            'nationality'        => $data['nationality'] ?? 'Ethiopian',
            'mother_name'        => $data['mother_name'] ?? null ?: null,
            'birth_place'        => $data['birth_place'] ?? null ?: null,
            'occupation'         => $data['occupation'] ?? $data['designation'] ?? null ?: null,
            'marital_status'     => $data['marital_status'] ?? 'single',
            'blood_group'        => $data['blood_group'] ?? null ?: null,
            'disability_status'  => $data['disability_status'] ?? 'none',
            'fayda_fin'          => $data['fayda_fin'] ?? null ?: null,
            // Fallbacks for kebele_id_number & external_kebele_id
            'kebele_id_number'   => $data['kebele_id_number'] ?? $data['external_kebele_id'] ?? null ?: null,
            'kebele'             => $data['kebele_name'] ?? $data['kebele'] ?? null ?: null,
            'woreda'             => $data['sub_city'] ?? $data['woreda'] ?? null ?: null,
            'region'             => $data['city_name'] ?? $data['commuter_home_city'] ?? $data['region'] ?? null ?: null,
            'current_residence_address' => $data['commuter_home_city'] ?? $data['current_residence_address'] ?? null ?: null,
            'person_type'        => $personType,
            'status'             => 'active',
            'verification_level' => 'self_declared',
            'extra_attributes'   => !empty($mergedExtra) ? $mergedExtra : null,
        ];

        if ($existing) {
            // Update with any newly provided data (don't overwrite with nulls or empty strings)
            $updates = array_filter($personData, fn($v) => $v !== null && $v !== '');
            $existing->update($updates);
            return $existing->fresh();
        }

        return Person::create($personData);
    }

    /**
     * Map membership_type to the persons.person_type enum.
     */
    private function mapToPersonType(string $membershipType): string
    {
        return match(true) {
            in_array($membershipType, ['owner', 'tenant_primary', 'government_assigned']) => 'property_owner',
            in_array($membershipType, ['family_member', 'spouse', 'child'])               => 'family_member',
            $membershipType === 'tenant'                                                   => 'tenant',
            $membershipType === 'relative'                                                 => 'relative',
            in_array($membershipType, ['teacher', 'principal', 'director', 'administrator', 'staff']) => 'staff',
            in_array($membershipType, ['student'])                                         => 'student',
            in_array($membershipType, ['employee', 'office_head', 'manager', 'operator',
                                       'head_doctor', 'doctor', 'nurse', 'worker',
                                       'contractor', 'technician'])                        => 'employee',
            default                                                                        => 'other',
        };
    }

    /**
     * Validate that new ownership share doesn't exceed 100% for the property.
     * @throws BusinessRuleException
     */
    private function validateOwnershipShares(Property $property, array $data): void
    {
        $ownershipType  = $data['ownership_type'] ?? 'sole';
        $newShare       = (float) ($data['ownership_share'] ?? 1.0);
        $existingSum    = PropertyOwnership::where('property_id', $property->id)
            ->where('status', 'active')
            ->sum('ownership_share');

        if (($existingSum + $newShare) > 1.0001) {
            throw new BusinessRuleException(
                'Total ownership share cannot exceed 100%. Currently allocated: '
                . round($existingSum * 100, 2) . '%.'
            );
        }

        if ($ownershipType === 'sole' && $existingSum > 0) {
            throw new BusinessRuleException(
                'Sole ownership cannot be registered when other active owners exist.'
            );
        }
    }

    /** Create PropertyOwnership record. */
    private function createOwnership(
        Property $property,
        Person $person,
        array $data,
        ?int $unitId
    ): PropertyOwnership {
        return PropertyOwnership::create([
            'property_id'                     => $property->id,
            'property_unit_id'                => $unitId,
            'person_id'                       => $person->id,
            'ownership_type'                  => $data['ownership_type'] ?? 'sole',
            'ownership_share'                 => (float) ($data['ownership_share'] ?? 1.0),
            'title_deed_number'               => $data['title_deed_number'] ?? null,
            'land_holding_certificate_number' => $data['land_holding_certificate_number'] ?? null,
            'residency_scenario'              => $data['residency_scenario'] ?? 'on_site_resident',
            'acquisition_method'              => $data['acquisition_method'] ?? null,
            'started_at'                      => now(),
            'status'                          => 'active',
        ]);
    }

    /** Find or create a Household for a property/unit. */
    private function findOrCreateHousehold(Property $property, ?int $unitId): Household
    {
        return Household::firstOrCreate(
            ['property_id' => $property->id, 'property_unit_id' => $unitId],
            [
                'household_code' => 'HH-' . strtoupper(bin2hex(random_bytes(4))),
                'status'         => 'active',
            ]
        );
    }

    /** Add a person to a household (if not already an active member). */
    private function addHouseholdMember(
        Household $household,
        Person $person,
        string $role,
        bool $isHead
    ): void {
        // Demote any existing head if we're registering a new head
        if ($isHead) {
            HouseholdMember::where('household_id', $household->id)
                ->where('is_head', true)
                ->where('is_active', true)
                ->update(['is_head' => false]);
        }

        HouseholdMember::create([
            'household_id' => $household->id,
            'person_id'    => $person->id,
            'role'         => $role,
            'is_head'      => $isHead,
            'joined_at'    => now()->toDateString(),
            'is_active'    => true,
        ]);
    }

    /** Create a ResidencyRecord (residential legacy ledger). */
    private function createResidencyRecord(
        Property $property,
        Person $person,
        Household $household,
        ResidentRequest $request,
        string $residencyType
    ): ResidencyRecord {
        $hasVerifiedDoc = $request->documents()
            ->where('status', 'verified')
            ->exists();

        return $this->residencyService->createResidency([
            'person_id'          => $person->id,
            'property_id'        => $property->id,
            'property_unit_id'   => $request->property_unit_id,
            'household_id'       => $household->id,
            'residency_type'     => $residencyType,
            'started_at'         => now()->toDateString(),
            'status'             => 'active',
            'verification_level' => $hasVerifiedDoc ? 'document_verified' : 'self_declared',
        ]);
    }

    /** Derive membership_type from legacy request_type if membership_type not set. */
    private function deriveMembershipType(ResidentRequest $request): string
    {
        // Review 3: request_type is legacy-only. Strip 'add_' prefix to get base type.
        // This only runs when the new membership_type column is null (old requests).
        $legacy = $request->request_type ?? 'unknown';
        return match($legacy) {
            'add_owner'           => 'owner',
            'add_family_member'   => 'family_member',
            'add_tenant',
            'register_tenant'     => 'tenant',
            'add_relative'        => 'relative',
            'add_spouse'          => 'spouse',
            'add_child'           => 'child',
            'add_domestic_worker' => 'domestic_worker',
            default               => ltrim($legacy, 'add_'),
        };
    }

    /**
     * Review 3: Canonical primary-type check.
     * Works on a membership_type string, not on the ResidentRequest model.
     * This is the single source of truth for "is this a primary role?"
     */
    private function isPrimaryType(string $membershipType): bool
    {
        return in_array($membershipType, [
            // Residential primaries
            'owner', 'tenant_primary', 'government_assigned',
            // Educational primaries
            'principal', 'director', 'administrator',
            // Commercial primaries
            'manager', 'operator',
            // Government primaries
            'office_head',
            // Healthcare primaries
            'head_doctor',
        ], true);
    }
    private function mapMembershipTypeToHouseholdRole(string $type): string
    {
        return match ($type) {
            'owner', 'tenant_primary', 'government_assigned' => 'head',
            'spouse'           => 'spouse',
            'child'            => 'child',
            'family_member',
            'relative'         => 'relative',
            'tenant'           => 'tenant',
            'domestic_worker'  => 'domestic_worker',
            'caretaker'        => 'caretaker',
            default            => 'relative',
        };
    }

    /** Map membership_type to residency_records.residency_type enum. */
    private function mapMembershipTypeToResidencyType(string $type): string
    {
        return match ($type) {
            'owner', 'tenant_primary', 'government_assigned' => 'owner_occupant',
            'tenant'           => 'tenant',
            'family_member',
            'spouse', 'child'  => 'family_member',
            'relative'         => 'relative',
            'domestic_worker',
            'caretaker'        => 'domestic_worker',
            default            => 'temporary',
        };
    }

    /** Generate a random 6-digit PIN. Returns plain text (hash before storing). */
    private function generatePin(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }
}
