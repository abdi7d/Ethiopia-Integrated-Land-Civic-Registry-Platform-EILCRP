<?php

namespace App\Http\Controllers\PropertyPortal;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Services\DashboardResolverService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyPortalPropertyController extends Controller
{
    use ApiResponse;

    /**
     * Get full property details for the authenticated owner.
     * Includes property info, units, residents, and ownership details.
     *
     * @param Property $property
     * @return JsonResponse
     */
    public function show(Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Load all relationships
        $property->load([
            'jurisdiction.parent',
            'propertyTypeDefinition',
            'propertyUnits',
            'residentRequests' => fn($q) => $q->where('request_type', '!=', 'add_owner')->with('requester'),
            'residencyRecords' => fn($q) => $q->where('status', 'active')->with('person.digitalIdentity'),
            'propertyOwnerships' => fn($q) => $q->where('status', 'active')->with('person'),
        ]);

        return $this->sendResponse([
            'property' => $property,
            'summary' => [
                'total_units' => $property->propertyUnits()->count(),
                'active_residents' => $property->residencyRecords()->where('status', 'active')->count(),
                'pending_requests' => $property->residentRequests()->where('status', 'submitted')->count(),
                'property_type' => $property->propertyTypeDefinition?->name,
                'property_code' => $property->full_code,
            ],
        ]);
    }

    /**
     * GET /api/property-portal/me
     *
     * Sprint 6A: Returns complete portal identity context.
     * Drives category-aware dashboard without extra API calls.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $token = $this->getBearerToken($request);
        if (!$token) {
            return $this->sendError('Unauthenticated', [], 401);
        }

        $pat = \Laravel\Sanctum\PersonalAccessToken::findToken($token);
        if (!$pat || !($pat->tokenable instanceof \App\Models\Property)) {
            return $this->sendError('Invalid token', [], 401);
        }

        $property = $pat->tokenable;
        if (!$property) {
            return $this->sendError('Unauthenticated', [], 401);
        }

        try {
            // Load everything the resolver needs in one query set
            $property->load([
                'jurisdiction.parent',
                'propertyType.category',
                'propertyUnits',
                'primaryMembershipFk.person',
                'primaryMembershipFk.digitalIdentity',
            ]);

            // Sprint 6A: base context from resolver
            $context = DashboardResolverService::resolve($property);

            // Active secondary members via property_memberships (canonical)
            // Also loads digital IDs via person_id fallback for legacy IDs not linked
            // via property_membership_id (issued before Sprint 5 or via residency path).
            $activeMembers = PropertyMembership::where('property_id', $property->id)
                ->where('is_primary', false)
                ->where('status', 'active')
                ->whereNull('ended_at')
                ->with([
                    'person:id,first_name,middle_name,last_name,photo_path',
                    'digitalIdentity:id,property_membership_id,person_id,resident_id_number,status,digital_id_type',
                ])
                ->orderByDesc('started_at')
                ->get();

            // Collect person IDs that have no membership-linked digital ID so we can
            // fall back to a person-level lookup in one query.
            $noIdPersonIds = $activeMembers
                ->filter(fn($m) => $m->digitalIdentity === null && $m->person_id)
                ->pluck('person_id')
                ->unique()
                ->values();

            // Fetch fallback IDs (one per person — most recent active)
            $fallbackIds = collect();
            if ($noIdPersonIds->isNotEmpty()) {
                $fallbackIds = \App\Models\DigitalIdentity::whereIn('person_id', $noIdPersonIds)
                    ->where('status', 'active')
                    ->orderByDesc('issued_at')
                    ->get()
                    ->unique('person_id')   // keep only one per person
                    ->keyBy('person_id');
            }

            $activeMembersMapped = $activeMembers->map(fn($m) => [
                    'id'               => $m->id,
                    'person_id'        => $m->person_id,
                    'name'             => $m->person?->full_name,
                    'photo_url'        => $m->person?->photo_url,
                    'membership_type'  => $m->membership_type,
                    'started_at'       => $m->started_at?->toDateString(),
                    // Use membership-linked ID first, fall back to person-level lookup
                    'digital_id'       => $m->digitalIdentity?->resident_id_number
                        ?? $fallbackIds->get($m->person_id)?->resident_id_number,
                    'digital_id_status'=> $m->digitalIdentity?->status
                        ?? $fallbackIds->get($m->person_id)?->status,
                ]);

            // Pending requests
            $pendingRequests = \App\Models\ResidentRequest::where('property_id', $property->id)
                ->where('status', 'submitted')
                ->orderByDesc('created_at')
                ->get()
                ->map(fn($r) => [
                    'id'              => $r->id,
                    'name'            => trim(($r->request_data['first_name'] ?? '') . ' ' . ($r->request_data['last_name'] ?? '')),
                    'membership_type' => $r->membership_type ?? ltrim($r->request_type ?? '', 'add_'),
                    'submitted_at'    => $r->created_at?->toDateString(),
                    'status'          => $r->status,
                ]);

            // Property ownership records (for residential)
            $ownerships = \App\Models\PropertyOwnership::where('property_id', $property->id)
                ->where('status', 'active')
                ->with('person:id,first_name,middle_name,last_name')
                ->get()
                ->map(fn($o) => [
                    'id'                => $o->id,
                    'owner_name'        => $o->person?->full_name,
                    'ownership_type'    => $o->ownership_type,
                    'ownership_share_pct' => round(($o->ownership_share ?? 0) * 100, 2),
                    'title_deed_number' => $o->title_deed_number,
                    'status'            => $o->status,
                    'started_at'        => $o->started_at instanceof \Carbon\Carbon
                        ? $o->started_at->toDateString()
                        : (string)$o->started_at,
                ]);

            // Digital IDs for all members of this property
            // BUG 6 fix: use union-dedup approach instead of orWhereHas which causes duplicates
            // for residential properties migrated from the old flow (have both residency_record_id
            // AND property_membership_id links).
            // Strategy: prefer property_membership_id (canonical, post-Sprint-5) first;
            // fall back to residency_record_id only for IDs with no membership link.
            $membershipIds = \App\Models\PropertyMembership::where('property_id', $property->id)
                ->pluck('id');

            $digitalIds = \App\Models\DigitalIdentity::where(function ($q) use ($membershipIds, $property) {
                    $q->whereIn('property_membership_id', $membershipIds)
                      ->orWhere(function ($q2) use ($property, $membershipIds) {
                          // Legacy: linked via residency_record but NOT already covered by membership link
                          $q2->whereNull('property_membership_id')
                             ->whereHas('residencyRecord', fn($q3) =>
                                 $q3->where('property_id', $property->id)
                             );
                      });
                })
                ->with('person:id,first_name,middle_name,last_name')
                ->orderByDesc('issued_at')
                ->get()
                ->map(fn($d) => [
                    'id'                 => $d->id,
                    'resident_id_number' => $d->resident_id_number,
                    'person_name'        => $d->person?->full_name,
                    'digital_id_type'    => $d->digital_id_type,
                    'status'             => $d->status,
                    'issued_at'          => $d->issued_at?->toDateString(),
                    'expires_at'         => $d->expires_at?->toDateString(),
                ]);

            return $this->sendResponse(array_merge($context, [
                'active_members'   => $activeMembersMapped,
                'pending_requests' => $pendingRequests,
                'pending_count'    => $pendingRequests->count(),
                'ownerships'       => $ownerships,
                'digital_ids'      => $digitalIds,
                'units_count'      => $property->propertyUnits->count(),
            ]));

        } catch (\Exception $e) {
            \Log::error('Portal /me error: ' . $e->getMessage(), ['property_id' => $property->id]);
            return $this->sendError('Failed to load dashboard: ' . $e->getMessage(), [], 500);
        }
    }

    /**
     * Extract the bearer token from the Authorization header.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return string|null
     */
    private function getBearerToken(Request $request): ?string
    {
        $header = $request->header('Authorization', '');

        if (preg_match('/Bearer\s+(.+)/i', $header, $matches)) {
            return $matches[1];
        }

        return null;
    }

    /**
     * Get a quick summary of the property.
     * Lightweight endpoint for dashboard cards.
     *
     * @param Property $property
     * @return JsonResponse
     */
    public function summary(Property $property): JsonResponse
    {
        // Verify owner authorization
        $this->authorizePropertyOwner($property);

        // Load minimal relationships
        $property->load([
            'propertyTypeDefinition',
        ]);

        $totalUnits = $property->propertyUnits()->count();
        $activeResidents = $property->residencyRecords()->where('status', 'active')->count();
        $pendingRequests = $property->residentRequests()
            ->where('status', 'submitted')
            ->where('request_type', '!=', 'add_owner')
            ->count();

        $termName = $property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null;
        $termCode = $property->jurisdiction_snapshot['jurisdiction_code_at_registration'] ?? null;
        $parentName = $property->jurisdiction_snapshot['parent_name_at_registration'] ?? $termName;

        return $this->sendResponse([
            'property_id' => $property->id,
            'property_code' => $property->full_code,
            'property_type' => $property->propertyTypeDefinition?->name,
            'jurisdiction' => $parentName,
            'terminal_code' => $termCode,
            'block_code' => $termCode,
            'terminal_name' => $termName,
            'property_number' => $property->formatted_property_number,
            'status' => $property->status->value,
            'is_multi_unit' => $property->is_multi_unit,
            'total_units' => $totalUnits,
            'active_residents' => $activeResidents,
            'pending_requests' => $pendingRequests,
            'verified_at' => $property->verified_at,
        ]);
    }

    /**
     * Verify that the authenticated user is the owner of the property.
     * For property portal, auth()->id() returns the property ID.
     * Throws 403 Forbidden if not authorized.
     *
     * @param Property $property
     * @return void
     */
    private function authorizePropertyOwner(Property $property): void
    {
        // For property portal, the authenticated "user" is the Property itself
        // So we just need to verify the property ID matches
        if ($property->id !== auth()->id()) {
            abort(403, 'You are not authorized to access this property.');
        }
    }
}
