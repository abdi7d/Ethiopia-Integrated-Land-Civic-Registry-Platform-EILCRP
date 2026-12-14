<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Models\Person;
use App\Models\DigitalIdentity;
use App\Models\ResidencyRecord;
use App\Models\PropertyOwnership;
use App\Models\PropertyMembership;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class PersonDetailController extends Controller
{
    use ApiResponse;

    /**
     * Get comprehensive person profile with all relationships.
     * 
     * Endpoint: GET /api/admin/persons/{id}/profile
     * 
     * Returns:
     * - Person basic info
     * - All properties owned
     * - All residency records
     * - All digital IDs
     * - Household memberships
     * - Secondary resident registrations
     * - Verification history
     */
    public function profile(Person $person): JsonResponse
    {
        $person->load([
            'properties',
            'residencyRecords.property:id,full_code,property_type_id',
            'digitalIdentity',
            'householdMemberships.household',
            'ownerships.property:id,full_code',
            'registrar:id,name,email',
        ]);

        // Get all digital IDs for this person
        $digitalIds = DigitalIdentity::where('person_id', $person->id)
            ->with('residencyRecord.property:id,full_code')
            ->get();

        // Get all residency records
        $residencies = ResidencyRecord::where('person_id', $person->id)
            ->with('property:id,full_code,property_type_id', 'unit:id,unit_name,unit_number')
            ->orderByDesc('created_at')
            ->get();

        // Get property ownerships
        $ownerships = PropertyOwnership::where('person_id', $person->id)
            ->with('property:id,full_code,property_type_id', 'unit:id,unit_name,unit_number')
            ->get();

        // Get secondary resident requests where this person is the requester
        $secondaryResidentRequests = \App\Models\ResidentRequest::where('requested_by', $person->id)
            ->where('request_type', '!=', 'add_owner')
            ->with('property:id,full_code')
            ->orderByDesc('created_at')
            ->get();

        // Get secondary resident requests where this person is the target
        $secondaryResidentAsTarget = \App\Models\ResidentRequest::where('target_person_id', $person->id)
            ->with('property:id,full_code', 'requester:id,name')
            ->orderByDesc('created_at')
            ->get();

        return $this->sendResponse([
            'person' => [
                'id' => $person->id,
                'first_name' => $person->first_name,
                'middle_name' => $person->middle_name,
                'last_name' => $person->last_name,
                'full_name' => $person->full_name,
                'gender' => $person->gender,
                'date_of_birth' => $person->date_of_birth,
                'phone' => $person->phone,
                'email' => $person->email,
                'alternative_phone' => $person->alternative_phone,
                'photo_url' => $person->photo_url,
                'nationality' => $person->nationality,
                'fayda_fin' => $person->fayda_fin,
                'kebele_id_number' => $person->kebele_id_number,
                'passport_number' => $person->passport_number,
                'driving_license_number' => $person->driving_license_number,
                'person_type' => $person->person_type,
                'relationship_to_owner' => $person->relationship_to_owner,
                'verification_level' => $person->verification_level,
                'status' => $person->status,
                'is_flagged' => $person->is_flagged,
                'flag_reason' => $person->flag_reason,
                'admin_notes' => $person->admin_notes,
            ],
            'contact_info' => [
                'phone' => $person->phone,
                'email' => $person->email,
                'alternative_phone' => $person->alternative_phone,
                'current_residence_address' => $person->current_residence_address,
                'region' => $person->region,
                'zone' => $person->zone,
                'woreda' => $person->woreda,
                'kebele' => $person->kebele,
                'emergency_contact_name' => $person->emergency_contact_name,
                'emergency_contact_phone' => $person->emergency_contact_phone,
                'emergency_contact_relationship' => $person->emergency_contact_relationship,
            ],
            'professional_info' => [
                'occupation' => $person->occupation,
                'education_level' => $person->education_level,
                'employer_name' => $person->employer_name,
                'institution_name' => $person->institution_name,
            ],
            'family_info' => [
                'mother_name' => $person->mother_name,
                'marital_status' => $person->marital_status,
                'birth_place' => $person->birth_place,
            ],
            'properties_owned' => [
                // Sprint 6E: derive from query, not deprecated denormalized counter
                'count' => $ownerships->count(),
                'ownerships' => $ownerships->map(fn($o) => [
                    'id' => $o->id,
                    'property_code' => $o->property->full_code,
                    'property_type' => $o->property->propertyType?->name,
                    'unit' => $o->property_unit_id
                        ? ($o->unit ? $o->unit->name : 'Error: Referenced unit not found')
                        : null,
                    'ownership_type' => $o->ownership_type,
                    'ownership_share' => $o->ownership_share,
                    'title_deed_number' => $o->title_deed_number,
                ]),
            ],
            'residencies' => [
                // Sprint 6E: derive from query, not deprecated denormalized counter
                'count' => $residencies->count(),
                'records' => $residencies->map(fn($r) => [
                    'id' => $r->id,
                    'property_code' => $r->property->full_code,
                    'unit' => $r->property_unit_id
                        ? ($r->unit ? $r->unit->name : 'Error: Referenced unit not found')
                        : null,
                    'status' => $r->status,
                    'start_date' => $r->started_at,
                    'end_date' => $r->ended_at,
                    'started_at' => $r->started_at,
                    'ended_at' => $r->ended_at,
                ]),
            ],
            'digital_ids' => [
                // Sprint 6E: derive from query, not deprecated denormalized counter
                'count' => $digitalIds->count(),
                'ids' => $digitalIds->map(fn($id) => [
                    'id' => $id->id,
                    'resident_id_number' => $id->resident_id_number,
                    'digital_id_type' => $id->digital_id_type,
                    'status' => $id->status,
                    'issued_at' => $id->issued_at,
                    'expires_at' => $id->expires_at,
                    'property_code' => $id->residencyRecord?->property?->full_code,
                ]),
            ],
            'secondary_resident_requests' => [
                'as_requester' => $secondaryResidentRequests->map(fn($r) => [
                    'id' => $r->id,
                    'property_code' => $r->property->full_code,
                    'request_type' => $r->request_type,
                    'status' => $r->status,
                    'created_at' => $r->created_at,
                ]),
                'as_target' => $secondaryResidentAsTarget->map(fn($r) => [
                    'id' => $r->id,
                    'property_code' => $r->property->full_code,
                    'requester_name' => $r->requester?->full_name,
                    'request_type' => $r->request_type,
                    'status' => $r->status,
                    'created_at' => $r->created_at,
                ]),
            ],
            'verification_info' => [
                'verification_level' => $person->verification_level,
                'last_verified_at' => $person->last_verified_at,
                'kebele_verification_date' => $person->kebele_verification_date,
                'verified_by' => $person->registrar?->name,
            ],
            'system_info' => [
                'created_at' => $person->created_at,
                'updated_at' => $person->updated_at,
                'last_updated_by_person_at' => $person->last_updated_by_person_at,
                'registered_by' => $person->registrar?->name,
            ],
        ]);
    }

    /**
     * Update person profile information.
     * 
     * Endpoint: PUT /api/admin/persons/{id}/profile
     */
    public function updateProfile(Person $person, \Illuminate\Http\Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'nullable|email',
            'alternative_phone' => 'nullable|string',
            'current_residence_address' => 'nullable|string',
            'region' => 'nullable|string',
            'zone' => 'nullable|string',
            'woreda' => 'nullable|string',
            'kebele' => 'nullable|string',
            'education_level' => 'nullable|string',
            'employer_name' => 'nullable|string',
            'institution_name' => 'nullable|string',
            'emergency_contact_name' => 'nullable|string',
            'emergency_contact_phone' => 'nullable|string',
            'emergency_contact_relationship' => 'nullable|string',
            'admin_notes' => 'nullable|string',
            'is_flagged' => 'nullable|boolean',
            'flag_reason' => 'nullable|string',
        ]);

        $person->update($validated);
        $person->update(['last_updated_by_person_at' => now()]);

        return $this->sendResponse([
            'message' => 'Person profile updated successfully',
            'person' => $person,
        ]);
    }

    /**
     * Flag or unflag a person for review.
     * 
     * Endpoint: POST /api/admin/persons/{id}/flag
     */
    public function flag(Person $person, \Illuminate\Http\Request $request): JsonResponse
    {
        $validated = $request->validate([
            'is_flagged' => 'required|boolean',
            'flag_reason' => 'required_if:is_flagged,true|nullable|string|max:500',
        ]);

        $person->update([
            'is_flagged' => $validated['is_flagged'],
            'flag_reason' => $validated['flag_reason'] ?? null,
        ]);

        return $this->sendResponse([
            'message' => $validated['is_flagged'] ? 'Person flagged for review' : 'Person flag removed',
            'person' => $person,
        ]);
    }

    /**
     * Get person statistics for dashboard.
     * 
     * Endpoint: GET /api/admin/persons/stats/overview
     */
    public function stats(): JsonResponse
    {
        $totalPersons    = Person::count();
        $verifiedPersons = Person::where('verification_level', '!=', 'unverified')->count();
        $flaggedPersons  = Person::where('is_flagged', true)->count();

        // Sprint 6E: derive role stats from property_memberships, not deprecated person_type
        $activeMemberships = \App\Models\PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->selectRaw('membership_type, count(*) as total')
            ->groupBy('membership_type')
            ->pluck('total', 'membership_type')
            ->toArray();

        $propertyOwners = \App\Models\PropertyOwnership::where('status', 'active')->distinct('person_id')->count('person_id');

        return $this->sendResponse([
            'total_persons'    => $totalPersons,
            'verified_persons' => $verifiedPersons,
            'verification_rate'=> $totalPersons > 0 ? round(($verifiedPersons / $totalPersons) * 100, 2) : 0,
            'flagged_persons'  => $flaggedPersons,
            'property_owners'  => $propertyOwners,
            'by_verification_level' => [
                'unverified'          => Person::where('verification_level', 'unverified')->count(),
                'self_declared'       => Person::where('verification_level', 'self_declared')->count(),
                'document_verified'   => Person::where('verification_level', 'document_verified')->count(),
                'government_verified' => Person::where('verification_level', 'government_verified')->count(),
            ],
            // Sprint 6E: derived from active memberships, not person_type column
            'by_membership_type' => $activeMemberships,
        ]);
    }
}
