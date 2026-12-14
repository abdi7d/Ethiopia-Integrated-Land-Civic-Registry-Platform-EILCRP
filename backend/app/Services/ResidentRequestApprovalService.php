<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\AuditLog;
use App\Models\DigitalIdentity;
use App\Models\Household;
use App\Models\HouseholdMember;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyOwnership;
use App\Models\PropertyType;
use App\Models\ResidentRequest;
use App\Models\ResidencyRecord;
use App\Models\Resident;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class ResidentRequestApprovalService
{
    protected ResidencyService $residencyService;
    protected DigitalIdentityService $identityService;

    public function __construct(
        ResidencyService $residencyService,
        DigitalIdentityService $identityService
    ) {
        $this->residencyService = $residencyService;
        $this->identityService = $identityService;
    }

    /**
     * Approve a resident request and generate resources.
     * Handles: add_owner, add_family_member, add_tenant, add_relative
     */
    public function approve(ResidentRequest $request): void
    {
        DB::transaction(function() use ($request) {
            $data = $request->request_data;
            $type = str_replace('add_', '', $request->request_type);

            // ── 0. Pre-approval business rule checks ─────────────────────

            // Ownership business rule checks
            if ($type === 'owner') {
                $ownershipType = $data['ownership_type'] ?? 'sole';

                // 6.4 Ownership share sum validation
                $existingShareSum = PropertyOwnership::where('property_id', $request->property_id)
                    ->where('status', 'active')
                    ->sum('ownership_share');

                $newShare = (float) ($data['ownership_share'] ?? 1.0);
                if (($existingShareSum + $newShare) > 1.0001) {
                    throw new BusinessRuleException(
                        'Total ownership share cannot exceed 100%. Currently allocated: ' . round($existingShareSum * 100, 2) . '%.'
                    );
                }

                // 6.5 Sole ownership conflict check
                if ($ownershipType === 'sole') {
                    $existingActiveOwnerCount = PropertyOwnership::where('property_id', $request->property_id)
                        ->where('status', 'active')
                        ->count();

                    if ($existingActiveOwnerCount > 0) {
                        throw new BusinessRuleException(
                            'Sole ownership cannot be registered when other active owners exist.'
                        );
                    }
                }
            }

            // Only 1 active tenant per unit
            if ($type === 'tenant' && $request->property_unit_id) {
                $activeTenant = ResidencyRecord::where('property_unit_id', $request->property_unit_id)
                    ->where('residency_type', 'tenant')
                    ->where('status', 'active')
                    ->exists();
                if ($activeTenant) {
                    throw new BusinessRuleException(
                        'This unit already has an active tenant. End the current tenancy before registering a new one.'
                    );
                }
            }

            // ── 1. Create or link person (deduplication) ──────────────────
            $person = $this->createOrLinkPerson($data);

            // ── 2. Find or create household ───────────────────────────────
            $household = Household::firstOrCreate(
                [
                    'property_id'      => $request->property_id,
                    'property_unit_id' => $request->property_unit_id,
                ],
                [
                    'household_code' => 'HH-' . strtoupper(bin2hex(random_bytes(4))),
                    'status'         => 'active',
                ]
            );

            // ── 3. Add to household (map type → valid enum role) ──────────
            $memberRole = $this->mapTypeToHouseholdRole($type);
            $isHead     = ($type === 'owner');

            // If registering an owner, demote any existing head
            if ($isHead) {
                HouseholdMember::where('household_id', $household->id)
                    ->where('is_head', true)
                    ->where('is_active', true)
                    ->update(['is_head' => false]);
            }

            HouseholdMember::create([
                'household_id' => $household->id,
                'person_id'    => $person->id,
                'role'         => $memberRole,
                'is_head'      => $isHead,
                'joined_at'    => now()->toDateString(),
                'is_active'    => true,
            ]);

            // ── 4. Create residency ───────────────────────────────────────
            $residency = $this->residencyService->createResidency([
                'person_id'          => $person->id,
                'property_id'        => $request->property_id,
                'property_unit_id'   => $request->property_unit_id,
                'household_id'       => $household->id,
                'residency_type'     => $this->mapRoleToResidencyType($type),
                'started_at'         => now()->toDateString(),
                'status'             => 'active',
                'verification_level' => $this->determineVerificationLevel($request),
            ]);

            // ── 4.5 Create ownership record for owner requests ────────────
            $ownershipId = null;
            if ($type === 'owner') {
                $ownershipType = $data['ownership_type'] ?? 'sole';
                $newShare      = (float) ($data['ownership_share'] ?? 1.0);

                $ownership = PropertyOwnership::create([
                    'property_id'                    => $request->property_id,
                    'property_unit_id'               => $request->property_unit_id,
                    'person_id'                      => $person->id,
                    'ownership_type'                 => $ownershipType,
                    'ownership_share'                => $newShare,
                    'title_deed_number'              => $data['title_deed_number'] ?? null,
                    'land_holding_certificate_number'=> $data['land_holding_certificate_number'] ?? null,
                    'acquisition_method'             => $data['acquisition_method'] ?? null,
                    'started_at'                     => now(),
                    'status'                         => 'active',
                ]);
                $ownershipId = $ownership->id;
            }

            // ── 5. Generate portal credentials for owner ──────────────────
            $plainPin = null;
            if ($type === 'owner') {
                $property = $request->property ?? Property::find($request->property_id);
                $plainPin = $this->generatePin();
                $hashedPin = Hash::make($plainPin);

                $property->update([
                    'portal_username' => $property->full_code,
                    'portal_password' => $hashedPin,
                    'owner_user_id'   => null,
                    'metadata' => array_merge($property->metadata ?? [], [
                        'pin_changed' => false,
                        'initial_pin' => $plainPin,
                    ]),
                ]);
            }

            // ── 5.5 Generate digital ID for secondary residents ──────────
            $digitalIdentityId = null;
            if ($type !== 'owner') {
                $property = $request->property ?? Property::find($request->property_id);
                $digitalIdentity = $this->generateDigitalId($person, $residency, $property);
                $digitalIdentityId = $digitalIdentity->id;
            }

            // ── 6. Update request ─────────────────────────────────────────
            $request->update([
                'status'      => 'approved',
                'reviewed_by' => auth()->id(),
                'reviewed_at' => now(),
                'resulted_in' => array_filter([
                    'person_id'             => $person->id,
                    'residency_id'          => $residency->id,
                    'property_ownership_id' => $ownershipId,
                    'digital_identity_id'   => $digitalIdentityId,
                    'portal_username'       => $type === 'owner' ? Property::find($request->property_id)->full_code : null,
                    'portal_pin'            => $plainPin,
                ]),
            ]);

            // ── 7. Audit log ──────────────────────────────────────────────
            AuditLog::record('resident_request.approved', $request, null, $request->toArray());
        });
    }

    /**
     * Create or link person (deduplication).
     * Check by: first_name + middle_name + last_name + date_of_birth
     * If exists: Link to existing person
     * If not: Create new person
     *
     * @param array $data Person data
     * @return Person
     */
    private function createOrLinkPerson(array $data): Person
    {
        // Check for existing person
        $existingPerson = Person::where('first_name', $data['first_name'])
            ->where('middle_name', $data['middle_name'] ?? null)
            ->where('last_name', $data['last_name'] ?? null)
            ->where('date_of_birth', $data['date_of_birth'] ?? null)
            ->first();

        if ($existingPerson) {
            return $existingPerson;
        }

        // Create new person
        return Person::create([
            'first_name'         => $data['first_name'],
            'middle_name'        => $data['middle_name'] ?? null,
            'last_name'          => $data['last_name'] ?? null,
            'gender'             => $data['gender'] ?? 'male',
            'phone'              => $data['phone'] ?? null,
            'date_of_birth'      => $data['date_of_birth'] ?? null,
            'email'              => $data['email'] ?? null,
            'photo_path'         => $data['photo_path'] ?? null,
            'nationality'        => $data['nationality'] ?? 'Ethiopian',
            'mother_name'        => $data['mother_name'] ?? null,
            'birth_place'        => $data['birth_place'] ?? null,
            'occupation'         => $data['occupation'] ?? null,
            'marital_status'     => $data['marital_status'] ?? 'single',
            'blood_group'        => $data['blood_group'] ?? null,
            'disability_status'  => $data['disability_status'] ?? 'none',
            'fayda_fin'          => $data['fayda_fin'] ?? null,
            'status'             => 'active',
            'verification_level' => 'self_declared',
        ]);
    }

    /**
     * Reject a resident request.
     *
     * @param ResidentRequest $request
     * @param string $reason
     * @return void
     */
    public function reject(ResidentRequest $request, string $reason): void
    {
        $request->update([
            'status' => 'rejected',
            'reviewed_by' => auth()->id(),
            'reviewed_at' => now(),
            'review_notes' => $reason,
        ]);

        AuditLog::record('resident_request.rejected', $request, null, [
            'reason' => $reason,
        ]);
    }

    /**
     * Map registration type → valid household_members.role enum value.
     * Enum: head | spouse | child | relative | tenant | domestic_worker | caretaker
     */
    private function mapTypeToHouseholdRole(string $type): string
    {
        return match($type) {
            'owner'           => 'head',
            'family_member'   => 'relative', // generic family — use relative as fallback
            'relative'        => 'relative',
            'tenant'          => 'tenant',
            'domestic_worker' => 'domestic_worker',
            'caretaker'       => 'caretaker',
            default           => 'relative',
        };
    }

    private function mapRoleToResidencyType(string $type): string
    {
        return match($type) {
            'owner'                            => 'owner_occupant',
            'family_member'                    => 'family_member',
            'relative'                         => 'relative',
            'tenant'                           => 'tenant',
            'domestic_worker', 'caretaker'     => 'domestic_worker',
            default                            => 'temporary',
        };
    }

    private function determineVerificationLevel(ResidentRequest $request): string
    {
        $hasVerifiedDoc = $request->documents()
            ->where('status', 'verified')
            ->exists();
        return $hasVerifiedDoc ? 'document_verified' : 'self_declared';
    }

    /**
     * Generate a random 6-digit PIN for property portal access.
     * Returns plain text PIN (must be hashed before storing).
     *
     * @return string Plain text 6-digit PIN
     */
    private function generatePin(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    /**
     * Generate digital ID for a person after approval.
     * Called separately after owner approval is complete.
     * This ensures only verified residents get digital IDs.
     *
     * @param Person $person The person to generate ID for
     * @param ResidencyRecord $residency The residency record
     * @param Property $property The property
     * @return DigitalIdentity The generated digital identity
     */
    public function generateDigitalId(
        Person $person,
        ResidencyRecord $residency,
        Property $property
    ): DigitalIdentity {
        // Determine digital ID type based on property type and residency type
        $digitalIdType = $this->determineDigitalIdType($property, $residency->residency_type);

        // Determine template code
        $templateCode = $this->determineTemplateCode($property, $residency->residency_type);

        // Issue digital identity with dynamic type
        $identity = $this->identityService->issue(
            $person,
            $residency->id,
            $digitalIdType
        );

        // Update template code
        $identity->update(['template_code' => $templateCode]);

        return $identity;
    }

    /**
     * Determine digital ID type based on property type and residency type.
     * Queries property type to determine category, then combines with residency type.
     *
     * @param Property $property The property
     * @param string $residencyType The residency type (owner_occupant, tenant, family_member, etc.)
     * @return string Digital ID type (e.g., 'owner_occupant_residential')
     */
    private function determineDigitalIdType(Property $property, string $residencyType): string
    {
        $propertyType = $property->propertyType ?? PropertyType::find($property->property_type_id);
        $categoryCode = $propertyType?->category?->code ?? 'residential';

        return "{$residencyType}_{$categoryCode}";
    }

    /**
     * Determine template code for digital ID.
     * Format: {category_code}_{residency_type}_v1
     *
     * @param Property $property The property
     * @param string $residencyType The residency type
     * @return string Template code (e.g., 'residential_owner_occupant_v1')
     */
    private function determineTemplateCode(Property $property, string $residencyType): string
    {
        $propertyType = $property->propertyType ?? PropertyType::find($property->property_type_id);
        $categoryCode = $propertyType?->category?->code ?? 'residential';

        return "{$categoryCode}_{$residencyType}_v1";
    }
}
