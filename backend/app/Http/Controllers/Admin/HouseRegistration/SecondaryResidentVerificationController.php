<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\ResidentRequest;
use App\Services\PropertyMembershipApprovalService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SecondaryResidentVerificationController extends Controller
{
    use ApiResponse;

    public function __construct(
        private PropertyMembershipApprovalService $approvalService
    ) {}

    /**
     * List pending secondary resident requests (all categories).
     * GET /api/admin/secondary-residents/pending
     */
    public function index(Request $request): JsonResponse
    {
        $query = ResidentRequest::where(function ($q) {
                // New format: has membership_type set, exclude owner
                $q->where(function ($inner) {
                    $inner->whereNotNull('membership_type')
                          ->where('membership_type', '!=', 'owner');
                })
                // Legacy format: no membership_type but request_type != add_owner
                // BUG 3 fix: also exclude any row where membership_type = 'owner' even in
                // the legacy branch, preventing accidental leak into secondary queue
                ->orWhere(function ($inner) {
                    $inner->whereNull('membership_type')
                          ->where('request_type', '!=', 'add_owner');
                });
            })
            ->where('status', 'submitted')
            ->with([
                'property:id,full_code,property_type_id,jurisdiction_public_id,jurisdiction_snapshot',
                'property.propertyType:id,name,property_category_id',
                'property.propertyType.category:id,code,name',
                'property.propertyTypeDefinition:id,name',
                'requester:id,name',
            ])
            ->orderByDesc('created_at');

        if ($request->filled('property_id')) {
            $query->where('property_id', $request->property_id);
        }
        if ($request->filled('owner_id')) {
            $query->where('requested_by', $request->owner_id);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('category')) {
            $query->whereHas('property.propertyType.category', fn($q) =>
                $q->where('code', $request->category)
            );
        }
        if ($request->filled('search')) {
            $query->whereHas('property', fn($q) =>
                $q->where('full_code', 'like', '%' . $request->search . '%')
            );
        }

        $requests = $query->paginate($request->integer('per_page', 15));

        return $this->sendResponse([
            'data' => $requests->items(),
            'pagination' => [
                'total'        => $requests->total(),
                'per_page'     => $requests->perPage(),
                'current_page' => $requests->currentPage(),
                'last_page'    => $requests->lastPage(),
            ],
        ]);
    }

    /**
     * Show a single secondary resident request with full detail.
     * GET /api/admin/secondary-residents/{id}
     */
    public function show(ResidentRequest $residentRequest): JsonResponse
    {
        if ($residentRequest->request_type === 'add_owner' && ($residentRequest->membership_type === 'owner' || $residentRequest->membership_type === null)) {
            return $this->sendError('Request not found', [], 404);
        }

        $residentRequest->load([
            'property:id,full_code,property_type_id,primary_membership_id,owner_user_id,jurisdiction_snapshot',
            'property.propertyType.category:id,code,name',
            'property.propertyTypeDefinition:id,name',
            'property.primaryMembershipFk.person:id,first_name,middle_name,last_name',
            'property.ownerUser:id,name',
            'requester:id,name',
            'reviewer:id,name',
            'resultedMembership.person:id,first_name,middle_name,last_name',
            'resultedMembership.digitalIdentity:id,resident_id_number,status,digital_id_type',
        ]);

        $data     = $residentRequest->request_data ?? [];
        $effType  = $residentRequest->effective_membership_type;
        $catCode  = $residentRequest->property?->propertyType?->category?->code ?? 'residential';

        // Resolve requester — portal requests use property's owner_user or primary_member as fallback
        $requester = $residentRequest->requester;
        if (!$requester && $residentRequest->property?->ownerUser) {
            $requester = $residentRequest->property->ownerUser;
        }
        // Final fallback: primary member's person name
        $primaryPerson = $residentRequest->property?->primaryMembershipFk?->person;
        $requesterName = $requester?->name
            ?? ($primaryPerson ? trim("{$primaryPerson->first_name} {$primaryPerson->last_name}") : null)
            ?? 'Property Owner';

        return $this->sendResponse([
            'request'  => array_merge($residentRequest->toArray(), [
                'requester' => $requester ? ['id' => $requester->id, 'name' => $requesterName] : ['id' => null, 'name' => $requesterName],
            ]),
            'member'   => [
                'name'             => trim("{$data['first_name']} {$data['last_name']}"),
                'membership_type'  => $effType,
                'category'         => $catCode,
                'is_primary'       => $residentRequest->isPrimaryRequest(),
                'data'             => $data,
                'photo_path'       => $data['photo_path'] ?? null,
            ],
        ]);
    }

    /**
     * Approve a secondary (or non-primary) resident request.
     * POST /api/admin/secondary-residents/{id}/approve
     */
    public function approve(Request $request, ResidentRequest $residentRequest): JsonResponse
    {
        // Guard: block owner requests regardless of how they arrive here
        if ($residentRequest->request_type === 'add_owner'
            || $residentRequest->membership_type === 'owner'
            || $residentRequest->isPrimaryRequest()) {
            return $this->sendError('Cannot approve primary/owner requests through this endpoint.', [], 422);
        }

        if ($residentRequest->status !== 'submitted') {
            return $this->sendError(
                "Only submitted requests can be approved. Current status: {$residentRequest->status}.",
                [],
                422
            );
        }

        $request->validate(['review_notes' => 'nullable|string|max:500']);

        try {
            $result = $this->approvalService->approve($residentRequest);

            $residentRequest->refresh();
            $residentRequest->load(['property:id,full_code', 'requester:id,name', 'resultedMembership']);

            $digitalId = $result['digital_identity'];

            return $this->sendResponse([
                'message'          => 'Member approved successfully.',
                'request'          => $residentRequest,
                'membership_id'    => $result['membership']->id,
                'membership_type'  => $result['membership']->membership_type,
                'digital_id'       => $digitalId ? [
                    'id'                  => $digitalId->id,
                    'resident_id_number'  => $digitalId->resident_id_number,
                    'digital_id_type'     => $digitalId->digital_id_type,
                    'status'              => $digitalId->status,
                ] : null,
            ]);
        } catch (\App\Exceptions\BusinessRuleException $e) {
            return $this->sendError($e->getMessage(), [], 422);
        } catch (\Exception $e) {
            return $this->sendError('Approval failed: ' . $e->getMessage(), [], 500);
        }
    }

    /**
     * Reject a secondary resident request.
     * POST /api/admin/secondary-residents/{id}/reject
     */
    public function reject(Request $request, ResidentRequest $residentRequest): JsonResponse
    {
        if ($residentRequest->request_type === 'add_owner') {
            return $this->sendError('Cannot reject owner requests through this endpoint.', [], 422);
        }

        if ($residentRequest->status !== 'submitted') {
            return $this->sendError(
                "Only submitted requests can be rejected. Current status: {$residentRequest->status}.",
                [],
                422
            );
        }

        $request->validate(['review_notes' => 'required|string|max:500']);

        try {
            $this->approvalService->reject($residentRequest, $request->review_notes);

            $residentRequest->refresh();
            $residentRequest->load(['property:id,full_code', 'requester:id,name']);

            return $this->sendResponse([
                'message' => 'Request rejected.',
                'request' => $residentRequest,
            ]);
        } catch (\Exception $e) {
            return $this->sendError('Rejection failed: ' . $e->getMessage(), [], 500);
        }
    }
}
