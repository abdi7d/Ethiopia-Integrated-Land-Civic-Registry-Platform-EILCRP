<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\ResidentRequestResource;
use App\Models\ResidentRequest;
use App\Services\PropertyMembershipApprovalService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ResidentRequestController extends Controller
{
    use ApiResponse;

    public function __construct(
        private PropertyMembershipApprovalService $approvalService
    ) {}

    public function index(): JsonResponse
    {
        $requests = ResidentRequest::with(['property.jurisdiction', 'property.propertyType', 'requestedBy', 'targetPerson'])
            ->orderByDesc('created_at')
            ->paginate(15);

        return $this->sendPaginated($requests, ResidentRequestResource::collection($requests->items()));
    }

    public function show(ResidentRequest $request): JsonResponse
    {
        $request->load([
            'property.jurisdiction', 
            'property.propertyType', 
            'propertyUnit', 
            'requestedBy', 
            'targetPerson', 
            'documents'
        ]);
        return $this->sendResponse(new ResidentRequestResource($request), 'Resident request retrieved successfully');
    }

    /**
     * Approve a resident request — canonical path via PropertyMembershipApprovalService.
     */
    public function approve(ResidentRequest $request): JsonResponse
    {
        if ($request->status === 'approved') {
            return $this->sendError('Request is already approved.', [], 422);
        }

        try {
            $result = $this->approvalService->approve($request);
            return $this->sendResponse([
                'request'      => $request->fresh(),
                'membership_id'=> $result['membership']->id,
            ], 'Resident request approved successfully.');
        } catch (\App\Exceptions\BusinessRuleException $e) {
            return $this->sendError($e->getMessage(), [], 422);
        } catch (\Exception $e) {
            return $this->sendError('Approval failed: ' . $e->getMessage(), [], 500);
        }
    }

    /**
     * Reject a resident request.
     */
    public function reject(Request $request, ResidentRequest $residentRequest): JsonResponse
    {
        $validated = $request->validate([
            'review_notes' => 'required|string',
        ]);

        $action = new \App\Actions\Resident\RejectResidentRequestAction();
        $action->execute($residentRequest, $validated['review_notes']);

        return $this->sendResponse($residentRequest->fresh(), 'Resident request rejected successfully.');
    }
}
