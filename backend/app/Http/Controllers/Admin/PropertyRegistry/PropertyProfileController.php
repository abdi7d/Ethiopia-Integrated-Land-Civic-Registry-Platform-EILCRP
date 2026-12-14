<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\PropertyOwnership;
use App\Models\ResidentRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

/**
 * PropertyProfileController — Sprint 7
 *
 * Property 360 Profile:
 *   - Property information
 *   - Primary member / owner
 *   - All active and historical members (by category)
 *   - Digital IDs issued under this property
 *   - Ownership records
 *   - Request history
 *   - Occupancy summary
 *
 * Endpoint: GET /api/admin/properties/{property}/profile
 */
class PropertyProfileController extends Controller
{
    use ApiResponse;

    public function show(Property $property): JsonResponse
    {
        $property->load([
            'propertyType.category',
            'registeredBy:id,name',
            'verifiedBy:id,name',
        ]);

        // ── Primary member ─────────────────────────────────────────────────
        $primaryMembership = PropertyMembership::where('property_id', $property->id)
            ->where('is_primary', true)
            ->where('status', 'active')
            ->whereNull('ended_at')
            ->with(['person:id,first_name,middle_name,last_name,phone,email,photo_path,fayda_fin,gender,date_of_birth,verification_level'])
            ->first();

        // ── All memberships ────────────────────────────────────────────────
        $memberships = PropertyMembership::where('property_id', $property->id)
            ->with([
                'person:id,first_name,middle_name,last_name,phone,email,photo_path,fayda_fin,verification_level',
                'digitalIdentity:id,resident_id_number,digital_id_type,status,issued_at,expires_at,property_membership_id',
                'approvedBy:id,name',
            ])
            ->orderByDesc('started_at')
            ->get();

        $activeMembers = $memberships->filter(fn($m) => $m->status === 'active' && $m->ended_at === null);
        $historicalMembers = $memberships->filter(fn($m) => $m->status !== 'active' || $m->ended_at !== null);

        // ── Ownership records ──────────────────────────────────────────────
        $ownerships = PropertyOwnership::where('property_id', $property->id)
            ->with(['person:id,first_name,middle_name,last_name,fayda_fin', 'propertyUnit:id,unit_number'])
            ->orderByDesc('started_at')
            ->get();

        // ── Digital IDs issued under this property ─────────────────────────
        $digitalIds = DigitalIdentity::whereHas('propertyMembership', fn($q) =>
            $q->where('property_id', $property->id)
        )
            ->orWhereHas('residencyRecord', fn($q) =>
                $q->where('property_id', $property->id)
            )
            ->with(['person:id,first_name,middle_name,last_name'])
            ->orderByDesc('issued_at')
            ->get();

        // ── Request history ────────────────────────────────────────────────
        $requests = ResidentRequest::where('property_id', $property->id)
            ->with(['requester:id,name', 'targetPerson:id,first_name,middle_name,last_name'])
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        // ── Load units if multi-unit ───────────────────────────────────────
        $units = $property->units()
            ->with(['memberships.person:id,first_name,middle_name,last_name'])
            ->get();

        // ── Occupancy summary ──────────────────────────────────────────────
        $occupancyByType = $activeMembers->groupBy('membership_type')
            ->map(fn($group) => $group->count());

        // ── Calculate Compliance & Health Score (0-100%) ──────────────────
        $complianceScore = 0;
        if ($primaryMembership !== null) $complianceScore += 25;
        if ($ownerships->where('status', 'active')->count() > 0) $complianceScore += 25;
        if ($digitalIds->where('status', 'active')->count() > 0) $complianceScore += 25;
        if ($property->latitude && $property->longitude) $complianceScore += 25;

        // SHA-256 Cryptographic deed hash for verification
        $cryptoHash = strtoupper(hash('sha256', "PROP-{$property->id}-{$property->full_code}-{$property->created_at}"));

        return $this->sendResponse([
            'property' => [
                'id'                   => $property->id,
                'full_code'            => $property->full_code,
                'property_number'      => $property->formatted_property_number,
                'status'               => $property->status,
                'category'             => $property->propertyType?->category?->code,
                'category_name'        => $property->propertyType?->category?->name,
                'property_type'        => $property->propertyType?->name,
                'terminal_code'        => $property->jurisdiction_snapshot['jurisdiction_code_at_registration'] ?? null,
                'terminal_name'        => $property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
                'jurisdiction'         => $property->jurisdiction_snapshot['parent_name_at_registration'] ?? ($property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
                'full_address'         => $property->jurisdiction_snapshot['full_path_code_at_registration'] ?? null,
                'latitude'             => $property->latitude,
                'longitude'            => $property->longitude,
                'total_floors'         => $property->total_floors,
                'year_of_construction' => $property->year_of_construction,
                'is_multi_unit'        => $property->is_multi_unit,
                'registered_by'        => $property->registeredBy?->name,
                'verified_by'          => $property->verifiedBy?->name,
                'verified_at'          => $property->verified_at?->toDateString(),
                'created_at'           => $property->created_at?->toDateString(),
                'compliance_score'     => $complianceScore,
                'crypto_hash'          => $cryptoHash,
                'qr_token'             => $property->qr_token,
                'qr_image_url'         => app(\App\Services\QrCodeService::class)->imageUrl($property),
                'portal_username'      => $property->portal_username ?? $property->full_code,
                'initial_pin'          => ($property->metadata['pin_changed'] ?? false) ? null : ($property->metadata['initial_pin'] ?? null),
            ],
            'summary' => [
                'total_active_members'   => $activeMembers->count(),
                'total_ownerships'       => $ownerships->where('status', 'active')->count(),
                'total_digital_ids'      => $digitalIds->count(),
                'active_digital_ids'     => $digitalIds->where('status', 'active')->count(),
                'occupancy_by_type'      => $occupancyByType,
                'has_primary_member'     => $primaryMembership !== null,
                'total_request_history'  => $requests->count(),
                'total_units'            => $units->count(),
            ],
            'units' => $units->map(fn($u) => [
                'id'            => $u->id,
                'unit_number'   => $u->unit_number,
                'unit_type'     => $u->unit_type,
                'floor_number'  => $u->floor_number,
                'area_sqm'      => $u->area_sqm,
                'status'        => $u->status,
                'members_count' => $u->memberships->count(),
            ]),
            'primary_member' => $primaryMembership ? [
                'membership_id'    => $primaryMembership->id,
                'membership_type'  => $primaryMembership->membership_type,
                'started_at'       => $primaryMembership->started_at?->toDateString(),
                'person'           => $this->formatPerson($primaryMembership->person),
                'digital_id'       => $primaryMembership->digitalIdentity?->resident_id_number,
            ] : null,
            'active_members' => $activeMembers->values()->map(fn($m) => [
                'id'              => $m->id,
                'membership_type' => $m->membership_type,
                'is_primary'      => (bool) $m->is_primary,
                'started_at'      => $m->started_at?->toDateString(),
                'person'          => $this->formatPerson($m->person),
                'digital_id'      => $m->digitalIdentity?->resident_id_number,
                'digital_id_type' => $m->digitalIdentity?->digital_id_type,
                'approved_by'     => $m->approvedBy?->name,
            ]),
            'historical_members' => $historicalMembers->values()->map(fn($m) => [
                'id'              => $m->id,
                'membership_type' => $m->membership_type,
                'is_primary'      => (bool) $m->is_primary,
                'status'          => $m->status,
                'started_at'      => $m->started_at?->toDateString(),
                'ended_at'        => $m->ended_at?->toDateString(),
                'person'          => $this->formatPerson($m->person),
                'remarks'         => $m->remarks,
            ]),
            'ownerships' => $ownerships->map(fn($o) => [
                'id'             => $o->id,
                'person'         => $this->formatPerson($o->person),
                'unit'           => $o->propertyUnit?->unit_number,
                'ownership_type' => $o->ownership_type,
                'ownership_share'=> round(($o->ownership_share ?? 0) * 100, 2),
                'title_deed'     => $o->title_deed_number,
                'status'         => $o->status,
                'started_at'     => $o->started_at?->toDateString(),
                'ended_at'       => $o->ended_at?->toDateString(),
            ]),
            'digital_ids' => $digitalIds->map(fn($d) => [
                'id'                 => $d->id,
                'resident_id_number' => $d->resident_id_number,
                'digital_id_type'    => $d->digital_id_type,
                'status'             => $d->status,
                'issued_at'          => $d->issued_at?->toDateString(),
                'expires_at'         => $d->expires_at?->toDateString(),
                'qr_token'           => $d->qr_token,
                'qr_image_url'       => $d->qr_image_path ? asset('storage/' . $d->qr_image_path) : null,
                'person'             => $this->formatPerson($d->person),
            ]),
            'request_history' => $requests->map(fn($r) => [
                'id'              => $r->id,
                'request_type'    => $r->request_type,
                'membership_type' => $r->membership_type ?? null,
                'status'          => $r->status,
                'requester'       => $r->requester?->name ?? null,
                'target_person'   => $r->targetPerson
                    ? trim(implode(' ', array_filter([$r->targetPerson->first_name, $r->targetPerson->middle_name, $r->targetPerson->last_name])))
                    : null,
                'created_at'      => $r->created_at?->toDateString(),
            ]),
        ]);
    }

    private function formatPerson(?object $person): ?array
    {
        if (! $person) return null;
        return [
            'id'                 => $person->id,
            'full_name'          => trim(implode(' ', array_filter([$person->first_name, $person->middle_name, $person->last_name]))),
            'phone'              => $person->phone ?? null,
            'email'              => $person->email ?? null,
            'fayda_fin'          => $person->fayda_fin ?? null,
            'gender'             => $person->gender ?? null,
            'verification_level' => $person->verification_level ?? null,
            'photo_url'          => isset($person->photo_path) ? '/storage/' . $person->photo_path : null,
        ];
    }
}
