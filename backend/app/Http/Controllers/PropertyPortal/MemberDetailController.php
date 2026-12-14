<?php

namespace App\Http\Controllers\PropertyPortal;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\ResidentRequest;
use App\Models\WorkflowHistory;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * MemberDetailController — Sprint 6.8
 *
 * Provides member-level detail for the portal management screens.
 * All endpoints are scoped to the authenticated property.
 */
class MemberDetailController extends Controller
{
    use ApiResponse;

    /**
     * GET /api/property-portal/properties/{property}/members/{membership}
     *
     * Full detail view for a single membership:
     * - Person identity
     * - Membership info
     * - Digital IDs
     * - Workflow history
     */
    public function show(Property $property, PropertyMembership $membership): JsonResponse
    {
        $this->authorizePropertyOwner($property);

        if ($membership->property_id !== $property->id) {
            return $this->sendError('Member not found for this property.', [], 404);
        }

        $membership->load([
            'person',
            'digitalIdentity',
            'approvedBy:id,name',
            'workflowHistories.changedBy:id,name',
        ]);

        $person = $membership->person;

        return $this->sendResponse([
            'membership' => [
                'id'              => $membership->id,
                'membership_type' => $membership->membership_type,
                'is_primary'      => (bool) $membership->is_primary,
                'status'          => $membership->status,
                'started_at'      => $membership->started_at?->toDateString(),
                'ended_at'        => $membership->ended_at?->toDateString(),
                'approved_by'     => $membership->approvedBy?->name,
                'remarks'         => $membership->remarks,
            ],
            'person' => [
                'id'               => $person?->id,
                'full_name'        => $person?->full_name,
                'first_name'       => $person?->first_name,
                'middle_name'      => $person?->middle_name,
                'last_name'        => $person?->last_name,
                'gender'           => $person?->gender,
                'date_of_birth'    => $person?->date_of_birth?->toDateString(),
                'phone'            => $person?->phone,
                'email'            => $person?->email,
                'nationality'      => $person?->nationality,
                'occupation'       => $person?->occupation,
                'marital_status'   => $person?->marital_status,
                'photo_url'        => $person?->photo_url,
                'fayda_fin'        => $person?->fayda_fin,
                'verification_level' => $person?->verification_level,
            ],
            'digital_id' => $membership->digitalIdentity ? [
                'id'                 => $membership->digitalIdentity->id,
                'resident_id_number' => $membership->digitalIdentity->resident_id_number,
                'digital_id_type'    => $membership->digitalIdentity->digital_id_type,
                'status'             => $membership->digitalIdentity->status,
                'issued_at'          => $membership->digitalIdentity->issued_at?->toDateString(),
                'expires_at'         => $membership->digitalIdentity->expires_at?->toDateString(),
            ] : null,
            'workflow_history' => WorkflowHistory::where('model_type', PropertyMembership::class)
                ->where('model_id', $membership->id)
                ->with('changedBy:id,name')
                ->orderByDesc('created_at')
                ->get()
                ->map(fn($h) => [
                    'action'      => $h->action,
                    'from_status' => $h->from_status,
                    'to_status'   => $h->to_status,
                    'changed_by'  => $h->changedBy?->name,
                    'remarks'     => $h->remarks,
                    'created_at'  => $h->created_at?->toIso8601String(),
                ]),
        ]);
    }

    /**
     * GET /api/property-portal/properties/{property}/requests
     *
     * All requests (all statuses) for the portal request tracking table.
     * Query params: ?status=submitted|approved|rejected
     */
    public function requests(Property $property, Request $request): JsonResponse
    {
        $this->authorizePropertyOwner($property);

        $query = ResidentRequest::where('property_id', $property->id)
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Exclude primary owner requests from portal view
        $query->where(function ($q) {
            $q->where('membership_type', '!=', 'owner')
              ->orWhereNull('membership_type');
        });

        $items = $query->get()->map(fn($r) => [
            'id'              => $r->id,
            'name'            => trim(($r->request_data['first_name'] ?? '') . ' ' . ($r->request_data['last_name'] ?? '')),
            'membership_type' => $r->membership_type ?? ltrim($r->request_type ?? '', 'add_'),
            'status'          => $r->status,
            'submitted_at'    => $r->created_at?->toDateString(),
            'reviewed_at'     => $r->reviewed_at?->toDateString(),
            'review_notes'    => $r->review_notes,
            'digital_id'      => $r->resulted_in['digital_identity_id'] ?? null,
        ]);

        return $this->sendResponse([
            'requests' => $items,
            'total'    => $items->count(),
        ]);
    }

    private function authorizePropertyOwner(Property $property): void
    {
        if ($property->id !== auth()->id()) {
            abort(403, 'Not authorized to manage this property.');
        }
    }
}
