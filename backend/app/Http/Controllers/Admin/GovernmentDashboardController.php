<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\PropertyOwnership;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * GovernmentDashboardController — Sprint 7
 *
 * City-level operational overview for government officers.
 * Answers:
 *   - How many people live in our city?
 *   - How many work here?
 *   - How many study here?
 *   - Total properties by category
 *   - Digital ID coverage
 *   - Verification status breakdown
 *   - Jurisdiction-level breakdown
 *
 * Endpoint: GET /api/admin/government/city-dashboard
 */
class GovernmentDashboardController extends Controller
{
    use ApiResponse;

    public function cityDashboard(): JsonResponse
    {
        // ── Population ────────────────────────────────────────────────────────
        $totalPersons    = Person::count();
        $verifiedPersons = Person::where('verification_level', '!=', 'unverified')->count();
        $flaggedPersons  = Person::where('is_flagged', true)->count();

        // ── Memberships by type (who lives/works/studies here) ────────────────
        $membershipsByType = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->select('membership_type', DB::raw('count(*) as total'))
            ->groupBy('membership_type')
            ->orderByDesc('total')
            ->get()
            ->map(fn($m) => [
                'type'  => $m->membership_type,
                'label' => ucwords(str_replace('_', ' ', $m->membership_type)),
                'count' => (int) $m->total,
            ]);

        // ── Key category person IDs (for cross-analysis) ──────────────────────
        // Person IDs with active residential membership in this city
        $residentPersonIds = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->whereHas('property.propertyType.category', fn($q) => $q->where('code', 'residential'))
            ->pluck('person_id')
            ->unique();

        // Person IDs with active educational membership
        $studentPersonIds  = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->whereIn('membership_type', ['student', 'pupil'])
            ->pluck('person_id')
            ->unique();

        // Person IDs with active employment membership (any non-residential non-educational)
        $workerPersonIds   = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->whereIn('membership_type', ['employee', 'staff', 'teacher', 'manager', 'worker', 'doctor', 'nurse', 'principal', 'director', 'office_head', 'head_doctor', 'operator', 'administrator'])
            ->pluck('person_id')
            ->unique();

        // ── Population intelligence cross-segments ────────────────────────────
        // 1. Lives AND Works in city (both residential + employment memberships)
        $livesAndWorks = $residentPersonIds->intersect($workerPersonIds)->count();

        // 2. Lives AND Studies in city
        $livesAndStudies = $residentPersonIds->intersect($studentPersonIds)->count();

        // 3. Lives, Works AND Studies (all three)
        $livesWorksStudies = $residentPersonIds
            ->intersect($workerPersonIds)
            ->intersect($studentPersonIds)
            ->count();

        // 4. Works here but lives elsewhere (commuter workers)
        $commuterWorkers = $workerPersonIds->diff($residentPersonIds)->count();

        // 5. Studies here but lives elsewhere (commuter students)
        $commuterStudents = $studentPersonIds->diff($residentPersonIds)->count();

        // 6. Lives only (resident with no work or study membership in city)
        $residentsOnly = $residentPersonIds
            ->diff($workerPersonIds)
            ->diff($studentPersonIds)
            ->count();

        // 7. Total unique persons with any active membership
        $allActivePersonIds = $residentPersonIds
            ->union($studentPersonIds)
            ->union($workerPersonIds);
        $totalActiveInCity = $allActivePersonIds->count();

        $populationIntelligence = [
            'total_active_persons'      => $totalActiveInCity,
            'lives_in_city'             => $residentPersonIds->count(),
            'works_in_city'             => $workerPersonIds->count(),
            'studies_in_city'           => $studentPersonIds->count(),
            'lives_and_works'           => $livesAndWorks,
            'lives_and_studies'         => $livesAndStudies,
            'lives_works_and_studies'   => $livesWorksStudies,
            'commuter_workers'          => $commuterWorkers,
            'commuter_students'         => $commuterStudents,
            'residents_only'            => $residentsOnly,
        ];

        // ── Headline population counts ─────────────────────────────────────────
        $residentCount  = $membershipsByType->whereIn('type', ['primary_resident', 'resident', 'owner', 'tenant', 'family_member', 'spouse', 'child', 'relative', 'caretaker', 'domestic_worker'])->sum('count');
        $studentCount   = $membershipsByType->whereIn('type', ['student', 'pupil'])->sum('count');
        $employeeCount  = $membershipsByType->whereIn('type', ['employee', 'staff', 'teacher', 'manager', 'worker', 'doctor', 'nurse', 'principal', 'director', 'office_head', 'head_doctor', 'operator', 'administrator'])->sum('count');
        $otherCount     = max(0, $membershipsByType->sum('count') - $residentCount - $studentCount - $employeeCount);

        // ── Properties by category ─────────────────────────────────────────────
        $propertiesByCategory = Property::join('property_types', 'properties.property_type_id', '=', 'property_types.id')
            ->join('property_categories', 'property_types.property_category_id', '=', 'property_categories.id')
            ->select(
                'property_categories.code',
                'property_categories.name',
                DB::raw('count(properties.id) as total'),
                DB::raw("sum(case when properties.status = 'active' then 1 else 0 end) as active_count")
            )
            ->groupBy('property_categories.id', 'property_categories.code', 'property_categories.name')
            ->orderByDesc('total')
            ->get()
            ->map(fn($p) => [
                'category' => $p->code,
                'name'     => $p->name,
                'total'    => (int) $p->total,
                'active'   => (int) $p->active_count,
            ]);

        $totalProperties  = $propertiesByCategory->sum('total');
        $activeProperties = $propertiesByCategory->sum('active');

        // ── Digital ID coverage ────────────────────────────────────────────────
        $totalDigitalIds  = DigitalIdentity::count();
        $activeDigitalIds = DigitalIdentity::where('status', 'active')->count();

        $digitalIdsByType = DigitalIdentity::select('digital_id_type', DB::raw('count(*) as total'))
            ->where('status', 'active')
            ->groupBy('digital_id_type')
            ->orderByDesc('total')
            ->get()
            ->map(fn($d) => [
                'type'  => $d->digital_id_type,
                'label' => ucwords(str_replace('_', ' ', $d->digital_id_type ?? 'Unknown')),
                'count' => (int) $d->total,
            ]);

        // ── Property ownership ─────────────────────────────────────────────────
        $totalOwners = PropertyOwnership::where('status', 'active')->distinct('person_id')->count('person_id');

        // ── Verification breakdown ─────────────────────────────────────────────
        $verificationBreakdown = Person::select('verification_level', DB::raw('count(*) as total'))
            ->groupBy('verification_level')
            ->get()
            ->map(fn($v) => [
                'level' => $v->verification_level,
                'label' => ucwords(str_replace('_', ' ', $v->verification_level ?? 'Unknown')),
                'count' => (int) $v->total,
            ]);

        // ── Recent activity (last 7 days) ──────────────────────────────────────
        $recentMemberships = PropertyMembership::where('created_at', '>=', now()->subDays(7))->count();
        $recentDigitalIds  = DigitalIdentity::where('issued_at', '>=', now()->subDays(7))->count();
        $recentPersons     = Person::where('created_at', '>=', now()->subDays(7))->count();
        $recentProperties  = Property::where('created_at', '>=', now()->subDays(7))->count();

        // ── Top 5 jurisdictions by active members ─────────────────────────────
        $topJurisdictions = PropertyMembership::where('property_memberships.status', 'active')
            ->whereNull('property_memberships.ended_at')
            ->join('properties', 'property_memberships.property_id', '=', 'properties.id')
            ->join('jurisdictions', 'properties.jurisdiction_public_id', '=', 'jurisdictions.public_id')
            ->select('jurisdictions.id', 'jurisdictions.name', DB::raw('count(property_memberships.id) as total'))
            ->groupBy('jurisdictions.id', 'jurisdictions.name')
            ->orderByDesc('total')
            ->limit(5)
            ->get()
            ->map(fn($j) => [
                'jurisdiction_id' => $j->id,
                'jurisdiction'    => $j->name,
                'members'         => (int) $j->total,
            ]);

        return $this->sendResponse([
            'headline' => [
                'total_registered_persons' => $totalPersons,
                'verified_persons'         => $verifiedPersons,
                'verification_rate_pct'    => $totalPersons > 0 ? round(($verifiedPersons / $totalPersons) * 100, 1) : 0,
                'flagged_persons'          => $flaggedPersons,
                'total_properties'         => $totalProperties,
                'active_properties'        => $activeProperties,
                'total_digital_ids'        => $totalDigitalIds,
                'active_digital_ids'       => $activeDigitalIds,
                'total_owners'             => $totalOwners,
            ],
            'population' => [
                'residents'                => $residentCount,
                'students'                 => $studentCount,
                'employees'                => $employeeCount,
                'others'                   => $otherCount,
                'total_active_memberships' => $membershipsByType->sum('count'),
            ],
            // New: cross-segment intelligence
            'population_intelligence'  => $populationIntelligence,
            'memberships_by_type'      => $membershipsByType->values(),
            'properties_by_category'   => $propertiesByCategory->values(),
            'digital_ids_by_type'      => $digitalIdsByType->values(),
            'verification_breakdown'   => $verificationBreakdown->values(),
            'top_jurisdictions'        => $topJurisdictions->values(),
            'recent_activity' => [
                'new_memberships' => $recentMemberships,
                'new_digital_ids' => $recentDigitalIds,
                'new_persons'     => $recentPersons,
                'new_properties'  => $recentProperties,
            ],
        ]);
    }

    /**
     * GET /api/admin/government/population-segment/{segment}
     *
     * Drill-down for each population segment with pagination.
     * Segments: lives_in_city | works_in_city | studies_in_city |
     *           lives_and_works | lives_and_studies | lives_works_and_studies |
     *           commuter_workers | commuter_students | residents_only
     */
    public function populationSegment(string $segment): JsonResponse
    {
        $residentPersonIds = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->whereHas('property.propertyType.category', fn($q) => $q->where('code', 'residential'))
            ->pluck('person_id')->unique();

        $studentPersonIds = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->whereIn('membership_type', ['student', 'pupil'])
            ->pluck('person_id')->unique();

        $workerPersonIds = PropertyMembership::where('status', 'active')
            ->whereNull('ended_at')
            ->whereIn('membership_type', ['employee', 'staff', 'teacher', 'manager', 'worker', 'doctor', 'nurse', 'principal', 'director', 'office_head', 'head_doctor', 'operator', 'administrator'])
            ->pluck('person_id')->unique();

        $personIds = match($segment) {
            'lives_in_city'            => $residentPersonIds,
            'works_in_city'            => $workerPersonIds,
            'studies_in_city'          => $studentPersonIds,
            'lives_and_works'          => $residentPersonIds->intersect($workerPersonIds),
            'lives_and_studies'        => $residentPersonIds->intersect($studentPersonIds),
            'lives_works_and_studies'  => $residentPersonIds->intersect($workerPersonIds)->intersect($studentPersonIds),
            'commuter_workers'         => $workerPersonIds->diff($residentPersonIds),
            'commuter_students'        => $studentPersonIds->diff($residentPersonIds),
            'residents_only'           => $residentPersonIds->diff($workerPersonIds)->diff($studentPersonIds),
            default                    => collect(),
        };

        $persons = Person::whereIn('id', $personIds->values())
            ->with([
                'activeMemberships' => fn($q) => $q->with([
                    'property:id,full_code,property_type_id,jurisdiction_public_id,jurisdiction_snapshot',
                    'property.propertyType:id,name,property_category_id',
                    'property.propertyType.category:id,code,name',
                ]),
            ])
            ->select('id', 'first_name', 'middle_name', 'last_name', 'phone', 'fayda_fin', 'verification_level', 'status', 'photo_path', 'gender', 'date_of_birth')
            ->paginate(30);

        return $this->sendPaginated($persons, $persons->map(fn($p) => [
            'id'                 => $p->id,
            'full_name'          => trim(implode(' ', array_filter([$p->first_name, $p->middle_name, $p->last_name]))),
            'phone'              => $p->phone,
            'fayda_fin'          => $p->fayda_fin,
            'gender'             => $p->gender,
            'verification_level' => $p->verification_level,
            'status'             => $p->status,
            'photo_url'          => $p->photo_path ? '/storage/' . $p->photo_path : null,
            'memberships'        => $p->activeMemberships->map(fn($m) => [
                'id'              => $m->id,
                'membership_type' => $m->membership_type,
                'is_primary'      => $m->is_primary,
                'property_code'   => $m->property?->full_code,
                'category'        => $m->property?->propertyType?->category?->code,
                'category_name'   => $m->property?->propertyType?->category?->name,
                'jurisdiction'    => $m->property?->jurisdiction_snapshot['parent_name_at_registration'] ?? ($m->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
            ]),
        ]));
}
}