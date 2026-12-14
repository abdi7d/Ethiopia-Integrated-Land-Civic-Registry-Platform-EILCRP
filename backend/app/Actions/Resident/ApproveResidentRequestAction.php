<?php

namespace App\Actions\Resident;

use App\Events\ResidentApproved;
use App\Models\ResidentRequest;
use App\Services\PropertyMembershipApprovalService;
use Illuminate\Support\Facades\DB;

/**
 * ApproveResidentRequestAction
 *
 * Thin action wrapper that delegates to PropertyMembershipApprovalService
 * and dispatches the ResidentApproved domain event afterward.
 *
 * Uses the canonical service — old ResidentRequestApprovalService is no longer called here.
 */
class ApproveResidentRequestAction
{
    public function __construct(
        private PropertyMembershipApprovalService $approvalService
    ) {}

    /**
     * Execute the approval and dispatch domain event.
     */
    public function execute(ResidentRequest $request): array
    {
        return DB::transaction(function () use ($request) {
            $result = $this->approvalService->approve($request);
            event(new ResidentApproved($request));
            return $result;
        });
    }
}
