<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\PropertyOwnership;
use App\Models\ResidentRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * ReportController — Sprint 7
 *
 * Operational reports for the government registry:
 *   - Properties report (by status, category, jurisdiction)
 *   - Persons report (by verification level, status)
 *   - Memberships report (by type, category)
 *   - Digital IDs report (by type, status)
 *   - Verification activity report
 *
 * Each report supports filtering and CSV export.
 */
class ReportController extends Controller
{
    use ApiResponse;

    /**
     * GET /api/admin/reports/properties
     */
    public function properties(Request $request): JsonResponse
    {
        $query = Property::with(['propertyType.category']);

        // Filters
        if ($categoryId = $request->input('category_id')) {
            $query->whereHas('propertyType', fn($q) => $q->where('property_category_id', $categoryId));
        }
        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }
        if ($jurisdictionId = $request->input('jurisdiction_id')) {
            $jur = \App\Models\Jurisdiction::find($jurisdictionId);
            if ($jur?->public_id) {
                $descendantPublicIds = app(\App\Contracts\Jurisdiction\JurisdictionRegistryClient::class)->getDescendantPublicIds($jur->public_id);
                $ids = !empty($descendantPublicIds) ? $descendantPublicIds : [$jur->public_id];
                $query->whereIn('jurisdiction_public_id', $ids);
            }
        }

        $properties = $query->with(['propertyType.category'])
            ->select([
                'id', 'full_code', 'status', 'property_type_id', 'jurisdiction_public_id',
                'jurisdiction_snapshot', 'verified_at', 'created_at',
            ])->orderBy('created_at', 'desc')->paginate(50);

        return $this->sendPaginated($properties, $properties->map(fn($p) => [
            'id'           => $p->id,
            'full_code'    => $p->full_code,
            'status'       => $p->status instanceof \BackedEnum ? $p->status->value : $p->status,
            'category'     => $p->propertyType?->category?->name,
            'property_type'=> $p->propertyType?->name,
            'jurisdiction' => $p->jurisdiction_snapshot['parent_name_at_registration'] ?? ($p->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
            'verified_at'  => $p->verified_at?->toDateString(),
            'created_at'   => $p->created_at?->toDateString(),
        ]));
    }

    /**
     * GET /api/admin/reports/persons
     */
    public function persons(Request $request): JsonResponse
    {
        $query = Person::query();

        // Filters
        if ($verificationLevel = $request->input('verification_level')) {
            $query->where('verification_level', $verificationLevel);
        }
        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }
        if ($flagged = $request->input('flagged')) {
            $query->where('is_flagged', $flagged === 'true' || $flagged === '1');
        }

        $persons = $query->select([
            'id', 'first_name', 'middle_name', 'last_name', 'fayda_fin',
            'phone', 'status', 'verification_level', 'is_flagged', 'created_at',
        ])->orderBy('created_at', 'desc')->paginate(50);

        return $this->sendPaginated($persons, $persons->map(fn($p) => [
            'id'                 => $p->id,
            'full_name'          => trim(implode(' ', array_filter([$p->first_name, $p->middle_name, $p->last_name]))),
            'fayda_fin'          => $p->fayda_fin,
            'phone'              => $p->phone,
            'status'             => $p->status,
            'verification_level' => $p->verification_level,
            'is_flagged'         => (bool) $p->is_flagged,
            'created_at'         => $p->created_at?->toDateString(),
        ]));
    }

    /**
     * GET /api/admin/reports/memberships
     */
    public function memberships(Request $request): JsonResponse
    {
        $query = PropertyMembership::with(['property.propertyType.category', 'person']);

        // Filters
        if ($membershipType = $request->input('membership_type')) {
            $query->where('membership_type', $membershipType);
        }
        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }
        if ($categoryCode = $request->input('category')) {
            $query->whereHas('property.propertyType.category', fn($q) => $q->where('code', $categoryCode));
        }

        $memberships = $query->select([
            'id', 'property_id', 'person_id', 'membership_type', 'is_primary',
            'status', 'started_at', 'ended_at',
        ])->orderBy('started_at', 'desc')->paginate(50);

        return $this->sendPaginated($memberships, $memberships->map(fn($m) => [
            'id'              => $m->id,
            'property_code'   => $m->property?->full_code,
            'category'        => $m->property?->propertyType?->category?->name,
            'person_name'     => $m->person
                ? trim(implode(' ', array_filter([$m->person->first_name, $m->person->middle_name, $m->person->last_name])))
                : null,
            'membership_type' => $m->membership_type,
            'is_primary'      => (bool) $m->is_primary,
            'status'          => $m->status,
            'started_at'      => $m->started_at?->toDateString(),
            'ended_at'        => $m->ended_at?->toDateString(),
        ]));
    }

    /**
     * GET /api/admin/reports/digital-ids
     */
    public function digitalIds(Request $request): JsonResponse
    {
        $query = DigitalIdentity::with(['person']);

        // Filters
        if ($type = $request->input('digital_id_type')) {
            $query->where('digital_id_type', $type);
        }
        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        $ids = $query->select([
            'id', 'person_id', 'resident_id_number', 'digital_id_type', 'status',
            'issued_at', 'expires_at',
        ])->orderBy('issued_at', 'desc')->paginate(50);

        return $this->sendPaginated($ids, $ids->map(fn($d) => [
            'id'                 => $d->id,
            'resident_id_number' => $d->resident_id_number,
            'person_name'        => $d->person
                ? trim(implode(' ', array_filter([$d->person->first_name, $d->person->middle_name, $d->person->last_name])))
                : null,
            'digital_id_type'    => $d->digital_id_type,
            'status'             => $d->status,
            'issued_at'          => $d->issued_at?->toDateString(),
            'expires_at'         => $d->expires_at?->toDateString(),
        ]));
    }

    /**
     * GET /api/admin/reports/verification-activity
     *
     * Summary of verification activity:
     *   - Approvals by officer (ResidentRequests approved)
     *   - Rejections by officer
     *   - Memberships created
     *   - Digital IDs issued
     */
    public function verificationActivity(Request $request): JsonResponse
    {
        $startDate = $request->input('start_date', now()->subMonth()->toDateString());
        $endDate   = $request->input('end_date', now()->toDateString());

        // Approvals
        $approvals = ResidentRequest::where('status', 'approved')
            ->whereBetween('updated_at', [$startDate, $endDate])
            ->select('reviewed_by', DB::raw('count(*) as total'))
            ->groupBy('reviewed_by')
            ->with('reviewer:id,name')
            ->get()
            ->map(fn($r) => [
                'officer'   => $r->reviewer?->name ?? 'Unknown',
                'approvals' => $r->total,
            ]);

        // Rejections
        $rejections = ResidentRequest::where('status', 'rejected')
            ->whereBetween('updated_at', [$startDate, $endDate])
            ->select('reviewed_by', DB::raw('count(*) as total'))
            ->groupBy('reviewed_by')
            ->with('reviewer:id,name')
            ->get()
            ->map(fn($r) => [
                'officer'    => $r->reviewer?->name ?? 'Unknown',
                'rejections' => $r->total,
            ]);

        // Memberships created
        $memberships = PropertyMembership::whereBetween('created_at', [$startDate, $endDate])
            ->count();

        // Digital IDs issued
        $digitalIds = DigitalIdentity::whereBetween('issued_at', [$startDate, $endDate])
            ->count();

        return $this->sendResponse([
            'period'             => ['start_date' => $startDate, 'end_date' => $endDate],
            'total_approvals'    => $approvals->sum('approvals'),
            'total_rejections'   => $rejections->sum('rejections'),
            'memberships_created'=> $memberships,
            'digital_ids_issued' => $digitalIds,
            'approvals_by_officer'  => $approvals,
            'rejections_by_officer' => $rejections,
        ]);
    }

    /**
     * GET /api/admin/reports/summary
     *
     * Dashboard summary statistics
     */
    public function summary(): JsonResponse
    {
        return $this->sendResponse([
            'total_properties'  => Property::count(),
            'active_properties' => Property::where('status', 'active')->count(),
            'total_persons'     => Person::count(),
            'verified_persons'  => Person::where('verification_level', '!=', 'unverified')->count(),
            'flagged_persons'   => Person::where('is_flagged', true)->count(),
            'active_memberships'=> PropertyMembership::where('status', 'active')->whereNull('ended_at')->count(),
            'active_ownerships' => PropertyOwnership::where('status', 'active')->count(),
            'active_digital_ids'=> DigitalIdentity::where('status', 'active')->count(),
        ]);
    }
}
