<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ApplicationStatus;
use App\Exceptions\InvalidStatusTransitionException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Application\AssignApplicationRequest;
use App\Http\Requests\Admin\Application\UpdateApplicationStatusRequest;
use App\Http\Resources\AdminApplicationDetailResource;
use App\Http\Resources\AdminApplicationResource;
use App\Models\Application;
use App\Services\ApplicationStatusTransitionService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApplicationController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ApplicationStatusTransitionService $transitionService
    ) {}

    /**
     * Paginated, filtered list of all applications.
     *
     * Filters:
     *   ?status[]=submitted&status[]=in_progress  — multi-value status filter
     *   ?service_id=1                              — filter by service
     *   ?assigned_to=5                             — filter by officer
     *   ?date_from=2026-01-01&date_to=2026-12-31  — submitted date range
     *   ?overdue=1                                 — only overdue applications
     *   ?unassigned=1                              — only unassigned applications
     *
     * No N+1: eager-loads service + citizen + assignedOfficer.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Application::query()
            ->with(['service', 'citizen', 'assignedOfficer', 'steps.serviceStep']);

        // Search by reference number or citizen name/email
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('reference_no', 'like', '%' . $search . '%')
                  ->orWhereHas('citizen', function ($q2) use ($search) {
                      $q2->where('name', 'like', '%' . $search . '%')
                         ->orWhere('email', 'like', '%' . $search . '%');
                  });
            });
        }

        // Status filter (multi-value)
        if ($statuses = $request->input('status')) {
            $statusValues = is_array($statuses) ? $statuses : [$statuses];
            $query->whereIn('status', $statusValues);
        }

        // Service filter
        if ($serviceId = $request->input('service_id')) {
            $query->where('service_id', $serviceId);
        }

        // Assigned officer filter
        if ($assignedTo = $request->input('assigned_to')) {
            $query->where('assigned_to', $assignedTo);
        }

        // Submitted date range
        if ($dateFrom = $request->input('date_from')) {
            $query->whereDate('submitted_at', '>=', $dateFrom);
        }
        if ($dateTo = $request->input('date_to')) {
            $query->whereDate('submitted_at', '<=', $dateTo);
        }

        // Overdue filter
        if ($request->boolean('overdue')) {
            $terminalStatuses = array_map(
                fn (ApplicationStatus $s) => $s->value,
                array_filter(ApplicationStatus::cases(), fn ($s) => $s->isTerminal())
            );
            $query->whereNotNull('due_at')
                  ->where('due_at', '<', now())
                  ->whereNotIn('status', $terminalStatuses);
        }

        // Unassigned filter
        if ($request->boolean('unassigned')) {
            $query->whereNull('assigned_to');
        }

        $perPage   = min((int) $request->input('per_page', 20), 100);
        $paginator = $query->orderByDesc('created_at')->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            AdminApplicationResource::collection($paginator->items()),
            'Applications retrieved successfully',
            [
                'filters_applied' => [
                    'search'     => $request->input('search'),
                    'status'     => $request->input('status'),
                    'service_id' => $request->input('service_id'),
                    'assigned_to'=> $request->input('assigned_to'),
                    'date_from'  => $request->input('date_from'),
                    'date_to'    => $request->input('date_to'),
                    'overdue'    => $request->boolean('overdue') ?: null,
                    'unassigned' => $request->boolean('unassigned') ?: null,
                ],
            ]
        );
    }

    /**
     * Full application detail for the case management view.
     * No N+1: all relations eager-loaded in one pass.
     */
    public function show(Application $application): JsonResponse
    {
        $this->authorize('view', $application);

        $application->load([
            'service',
            'citizen',
            'assignedOfficer',
            'closedBy',
            'steps.serviceStep.documents', // includes required doc definitions per step
            'steps.documents.document',
            'steps.documents.reviewedBy',
            'steps.completedBy',
            'fieldValues.intakeField',
            'statusLogs.changedBy',
            'notes.createdBy',
        ]);

        return $this->sendResponse(
            new AdminApplicationDetailResource($application),
            'Application retrieved successfully'
        );
    }

    /**
     * Assign an officer to an application.
     * If the application is in 'submitted' status, transitions it to 'in_progress'.
     */
    public function assign(AssignApplicationRequest $request, Application $application): JsonResponse
    {
        $this->authorize('assign', $application);

        $application->update(['assigned_to' => $request->validated('user_id')]);

        // Auto-transition submitted → in_progress on assignment
        if ($application->status === ApplicationStatus::Submitted) {
            try {
                $this->transitionService->transition(
                    $application,
                    ApplicationStatus::InProgress,
                    $request->user(),
                    'Application assigned to officer.',
                    null,
                    $request
                );
            } catch (InvalidStatusTransitionException) {
                // Already transitioned — not an error
            }
        }

        $application->load(['assignedOfficer', 'service', 'citizen']);

        return $this->sendResponse(
            new AdminApplicationResource($application),
            'Application assigned successfully.'
        );
    }

    /**
     * Transition an application to a new status.
     * Delegates entirely to ApplicationStatusTransitionService.
     */
    public function transition(UpdateApplicationStatusRequest $request, Application $application): JsonResponse
    {
        $this->authorize('transition', $application);

        try {
            $newStatus = ApplicationStatus::from($request->validated('status'));

            $application = $this->transitionService->transition(
                $application,
                $newStatus,
                $request->user(),
                $request->validated('note'),
                $request->validated('rejection_reason'),
                $request
            );
        } catch (InvalidStatusTransitionException $e) {
            return $this->sendError($e->getMessage(), [], 422);
        }

        $application->load(['service', 'citizen', 'assignedOfficer']);

        return $this->sendResponse(
            new AdminApplicationResource($application),
            'Application status updated successfully.'
        );
    }
}
