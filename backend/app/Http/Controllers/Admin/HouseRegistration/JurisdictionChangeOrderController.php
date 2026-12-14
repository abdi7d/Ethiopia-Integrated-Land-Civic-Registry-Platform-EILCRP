<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Jurisdiction;
use App\Models\JurisdictionChangeOrder;
use App\Models\JurisdictionType;
use App\Services\Jurisdiction\JurisdictionChangeOrderService;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class JurisdictionChangeOrderController extends Controller
{
    use ApiResponse;

    public function __construct(
        protected JurisdictionChangeOrderService $changeOrderService
    ) {}

    /**
     * List change orders with search, filter, and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $query = JurisdictionChangeOrder::with(['creator', 'approver'])
            ->withCount(['hierarchyVersions', 'boundaryVersions', 'lineageRecords']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                  ->orWhere('title', 'like', "%{$search}%")
                  ->orWhere('legal_reference_number', 'like', "%{$search}%")
                  ->orWhere('reason', 'like', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($changeType = $request->input('change_type')) {
            $query->where('change_type', $changeType);
        }

        $perPage = min((int) $request->input('per_page', 15), 100);
        $paginator = $query->orderByDesc('created_at')->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            $paginator->items(),
            'Change orders retrieved successfully'
        );
    }

    /**
     * Create a new draft or proposed change order.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            // NOTE: 'activation' is intentionally excluded — the Activation workflow is
            //       not yet implemented. Attempting to create an activation change order
            //       would result in a non-functional publish operation. See JSRP_PHASE3B_FINAL_GATE.md.
            'change_type'             => 'required|string|in:rename,reclassify,reparent,boundary_revision,merge,split,partial_transfer,dissolution',
            'title'                   => 'required|string|max:255',
            'legal_reference_number'  => 'nullable|string|max:100',
            'legal_document_url'      => 'nullable|url|max:500',
            'proposed_effective_date' => 'required|date',
            'effective_date'          => 'nullable|date',
            'reason'                  => 'nullable|string',
            'metadata'                => 'nullable|array',
            'jurisdiction_id'         => 'nullable|exists:jurisdictions,id',
            // Action payloads for rename / reclassify / reparent
            'new_name'                => 'nullable|string|max:255',
            'new_code'                => 'nullable|string|max:50',
            'new_jurisdiction_type_id'=> 'nullable|exists:jurisdiction_types,id',
            'new_parent_id'           => 'nullable|exists:jurisdictions,id',
            // Action payloads for merge / split
            'predecessor_ids'         => 'nullable|array',
            'predecessor_ids.*'       => 'exists:jurisdictions,id',
            'successor_id'            => 'nullable|exists:jurisdictions,id',
            'successor_ids'           => 'nullable|array',
            'successor_ids.*'         => 'exists:jurisdictions,id',
            'auto_execute'            => 'nullable|boolean',
        ]);

        $order = $this->changeOrderService->createChangeOrder([
            'change_type'             => $validated['change_type'],
            'title'                   => $validated['title'],
            'legal_reference_number'  => $validated['legal_reference_number'] ?? null,
            'legal_document_url'      => $validated['legal_document_url'] ?? null,
            'proposed_effective_date' => $validated['proposed_effective_date'],
            'effective_date'          => $validated['effective_date'] ?? null,
            'reason'                  => $validated['reason'] ?? null,
            'metadata'                => array_merge($validated['metadata'] ?? [], [
                'jurisdiction_id'          => $validated['jurisdiction_id'] ?? null,
                'new_name'                 => $validated['new_name'] ?? null,
                'new_code'                 => $validated['new_code'] ?? null,
                'new_jurisdiction_type_id' => $validated['new_jurisdiction_type_id'] ?? null,
                'new_parent_id'            => $validated['new_parent_id'] ?? null,
                'predecessor_ids'          => $validated['predecessor_ids'] ?? null,
                'successor_id'             => $validated['successor_id'] ?? null,
                'successor_ids'            => $validated['successor_ids'] ?? null,
            ]),
            'created_by'              => auth()->id(),
            'status'                  => 'draft',
        ]);

        // Auto-execute if requested by authorized admin
        if (!empty($validated['auto_execute']) && !empty($validated['jurisdiction_id'])) {
            $this->executeOrderDirectly($order, $validated);
        }

        return $this->sendResponse(
            $order->load(['creator', 'hierarchyVersions', 'lineageRecords']),
            'Change order created successfully',
            201
        );
    }

    /**
     * Show detailed change order with linked records.
     */
    public function show(int $id): JsonResponse
    {
        $order = JurisdictionChangeOrder::with([
            'creator',
            'approver',
            'hierarchyVersions.child',
            'hierarchyVersions.parent',
            'hierarchyVersions.jurisdictionType',
            'boundaryVersions.jurisdiction',
            'lineageRecords.predecessor',
            'lineageRecords.successor',
        ])->findOrFail($id);

        return $this->sendResponse($order, 'Change order retrieved successfully');
    }

    /**
     * Submit change order for formal review & approval.
     */
    public function submit(int $id): JsonResponse
    {
        $order = JurisdictionChangeOrder::findOrFail($id);

        if (!$order->submitForApproval()) {
            return $this->sendError('Change order cannot be submitted from status: ' . $order->status, [], 422);
        }

        return $this->sendResponse($order->fresh(['creator', 'approver']), 'Change order submitted for approval');
    }

    /**
     * Approve change order.
     */
    public function approve(int $id): JsonResponse
    {
        $order = JurisdictionChangeOrder::findOrFail($id);

        if (!$order->approve(auth()->id())) {
            return $this->sendError('Change order cannot be approved from status: ' . $order->status, [], 422);
        }

        return $this->sendResponse($order->fresh(['creator', 'approver']), 'Change order approved successfully');
    }

    /**
     * Publish and execute change order against live registry.
     */
    public function publish(Request $request, int $id): JsonResponse
    {
        $order = JurisdictionChangeOrder::findOrFail($id);

        if (!in_array($order->status, ['draft', 'approved', 'pending_approval'], true)) {
            return $this->sendError('Change order cannot be published from status: ' . $order->status, [], 422);
        }

        $meta = $order->metadata ?? [];
        $jurisdictionId = $request->input('jurisdiction_id') ?? ($meta['jurisdiction_id'] ?? null);
        $effectiveDate = $request->input('effective_date') ? Carbon::parse($request->input('effective_date')) : null;

        try {
            switch ($order->change_type) {
                case 'rename':
                    $jurisdiction = Jurisdiction::withoutGlobalScopes()->findOrFail($jurisdictionId);
                    $newName = $request->input('new_name') ?? ($meta['new_name'] ?? $jurisdiction->name);
                    $newCode = $request->input('new_code') ?? ($meta['new_code'] ?? null);
                    $this->changeOrderService->executeRename($order, $jurisdiction, $newName, $newCode, $effectiveDate);
                    break;

                case 'reclassify':
                    $jurisdiction = Jurisdiction::withoutGlobalScopes()->findOrFail($jurisdictionId);
                    $newTypeId = $request->input('new_jurisdiction_type_id') ?? ($meta['new_jurisdiction_type_id'] ?? null);
                    $newType = JurisdictionType::findOrFail($newTypeId);
                    $this->changeOrderService->executeReclassify($order, $jurisdiction, $newType, $effectiveDate);
                    break;

                case 'reparent':
                    $jurisdiction = Jurisdiction::withoutGlobalScopes()->findOrFail($jurisdictionId);
                    $newParentId = $request->input('new_parent_id') ?? ($meta['new_parent_id'] ?? null);
                    $newParent = $newParentId ? Jurisdiction::withoutGlobalScopes()->find($newParentId) : null;
                    $this->changeOrderService->executeReparent($order, $jurisdiction, $newParent, $effectiveDate);
                    break;

                case 'merge':
                    $predIds = $request->input('predecessor_ids') ?? ($meta['predecessor_ids'] ?? []);
                    $successorId = $request->input('successor_id') ?? ($meta['successor_id'] ?? null);
                    $successor = Jurisdiction::withoutGlobalScopes()->findOrFail($successorId);
                    $this->changeOrderService->executeMerge($order, $predIds, $successor, 100.0, $order->reason, $effectiveDate);
                    break;

                case 'split':
                    $predId = $jurisdictionId ?? ($meta['predecessor_id'] ?? null);
                    $pred = Jurisdiction::withoutGlobalScopes()->findOrFail($predId);
                    $succIds = $request->input('successor_ids') ?? ($meta['successor_ids'] ?? []);
                    $this->changeOrderService->executeSplit($order, $pred, $succIds, [], $order->reason, $effectiveDate);
                    break;

                case 'boundary_revision':
                    $jurisdiction = Jurisdiction::withoutGlobalScopes()->findOrFail($jurisdictionId);
                    $geojson = $request->input('boundary_geojson') ?? ($meta['boundary_geojson'] ?? null);
                    if (!$geojson) {
                        return $this->sendError('Boundary GeoJSON is required for boundary revision change orders', [], 422);
                    }
                    $this->changeOrderService->executeBoundaryRevision($order, $jurisdiction, $geojson, $order->reason, $effectiveDate);
                    break;

                case 'partial_transfer':
                    $sourceId = $jurisdictionId ?? ($meta['source_jurisdiction_id'] ?? null);
                    $destId = $request->input('destination_jurisdiction_id') ?? ($meta['destination_jurisdiction_id'] ?? null);
                    $source = Jurisdiction::withoutGlobalScopes()->findOrFail($sourceId);
                    $dest = Jurisdiction::withoutGlobalScopes()->findOrFail($destId);
                    $transferGeojson = $request->input('transfer_geojson') ?? ($meta['transfer_geojson'] ?? null);
                    $this->changeOrderService->executePartialTransfer($order, $source, $dest, $transferGeojson, null, $order->reason, $effectiveDate);
                    break;

                case 'dissolution':
                    $jurisdiction = Jurisdiction::withoutGlobalScopes()->findOrFail($jurisdictionId);
                    $this->changeOrderService->executeDissolution($order, $jurisdiction, $order->reason, $effectiveDate);
                    break;

                case 'activation':
                    // Activation workflow is not yet implemented.
                    // executeActivation() — atomic hierarchy-version promotion + outbox event — is pending.
                    // Until then, publishing an Activation change order is rejected at the API level.
                    return $this->sendError(
                        'The Activation workflow is not yet available. ' .
                        'This change order type is reserved for a future implementation that will atomically ' .
                        'promote a jurisdiction hierarchy version and emit a JurisdictionActivated outbox event. ' .
                        'Please contact the system administrator.',
                        ['change_type' => 'activation'],
                        422
                    );

                default:
                    $order->publish(auth()->id());
                    break;
            }

            return $this->sendResponse(
                $order->fresh(['creator', 'approver', 'hierarchyVersions.child', 'lineageRecords']),
                'Change order executed and published successfully'
            );
        } catch (\Throwable $e) {
            Log::error('Failed to execute change order: ' . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
            return $this->sendError('Failed to execute change order: ' . $e->getMessage(), [], 422);
        }
    }

    /**
     * Compute pre-execution impact analysis for a change order wizard.
     */
    public function previewImpact(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'change_type'                 => 'required|string',
            'jurisdiction_id'             => 'nullable|integer',
            'new_name'                    => 'nullable|string',
            'new_code'                    => 'nullable|string',
            'new_parent_id'               => 'nullable|integer',
            'new_jurisdiction_type_id'    => 'nullable|integer',
            'predecessor_ids'             => 'nullable|array',
            'successor_id'                => 'nullable|integer',
            'successor_names'             => 'nullable|array',
            'destination_jurisdiction_id' => 'nullable|integer',
            'boundary_geojson'            => 'nullable',
        ]);

        $impact = $this->changeOrderService->previewImpact($validated);

        return $this->sendResponse($impact, 'Impact preview computed successfully');
    }

    /**
     * Reject change order with explanation reason.
     */
    public function reject(Request $request, int $id): JsonResponse
    {
        $request->validate(['reason' => 'required|string']);
        $order = JurisdictionChangeOrder::findOrFail($id);

        $order->reject($request->input('reason'));

        return $this->sendResponse($order->fresh(), 'Change order rejected');
    }

    /**
     * Helper to execute order immediately upon creation if requested.
     */
    private function executeOrderDirectly(JurisdictionChangeOrder $order, array $validated): void
    {
        $jurisdictionId = $validated['jurisdiction_id'] ?? null;
        $jurisdiction = $jurisdictionId ? Jurisdiction::withoutGlobalScopes()->find($jurisdictionId) : null;
        $effectiveDate = !empty($validated['effective_date']) ? Carbon::parse($validated['effective_date']) : null;

        if ($order->change_type === 'rename' && $jurisdiction && !empty($validated['new_name'])) {
            $this->changeOrderService->executeRename($order, $jurisdiction, $validated['new_name'], $validated['new_code'] ?? null, $effectiveDate);
        } elseif ($order->change_type === 'reclassify' && $jurisdiction && !empty($validated['new_jurisdiction_type_id'])) {
            $newType = JurisdictionType::find($validated['new_jurisdiction_type_id']);
            if ($newType) {
                $this->changeOrderService->executeReclassify($order, $jurisdiction, $newType, $effectiveDate);
            }
        } elseif ($order->change_type === 'reparent' && $jurisdiction) {
            $newParent = !empty($validated['new_parent_id']) ? Jurisdiction::withoutGlobalScopes()->find($validated['new_parent_id']) : null;
            $this->changeOrderService->executeReparent($order, $jurisdiction, $newParent, $effectiveDate);
        } elseif ($order->change_type === 'boundary_revision' && $jurisdiction && !empty($validated['metadata']['boundary_geojson'])) {
            $this->changeOrderService->executeBoundaryRevision($order, $jurisdiction, $validated['metadata']['boundary_geojson'], $order->reason, $effectiveDate);
        } elseif ($order->change_type === 'partial_transfer' && $jurisdiction && !empty($validated['metadata']['destination_jurisdiction_id'])) {
            $dest = Jurisdiction::withoutGlobalScopes()->find($validated['metadata']['destination_jurisdiction_id']);
            if ($dest) {
                $this->changeOrderService->executePartialTransfer($order, $jurisdiction, $dest, $validated['metadata']['transfer_geojson'] ?? null, null, $order->reason, $effectiveDate);
            }
        } elseif ($order->change_type === 'dissolution' && $jurisdiction) {
            $this->changeOrderService->executeDissolution($order, $jurisdiction, $order->reason, $effectiveDate);
        } elseif ($order->change_type === 'merge' && !empty($validated['predecessor_ids']) && !empty($validated['successor_id'])) {
            $successor = Jurisdiction::withoutGlobalScopes()->find($validated['successor_id']);
            if ($successor) {
                $this->changeOrderService->executeMerge($order, $validated['predecessor_ids'], $successor, 100.0, $order->reason, $effectiveDate);
            }
        } elseif ($order->change_type === 'split' && $jurisdiction && !empty($validated['successor_ids'])) {
            $this->changeOrderService->executeSplit($order, $jurisdiction, $validated['successor_ids'], [], $order->reason, $effectiveDate);
        }
    }
}
