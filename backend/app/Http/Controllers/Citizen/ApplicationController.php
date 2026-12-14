<?php

/*
 * Codebase patterns confirmed:
 * - Pure JSON API (no Inertia). All responses via ApiResponse trait.
 * - Admin routes: ['auth:sanctum', 'role:superadmin']
 * - Citizen routes: ['auth:sanctum']
 * - Thin controllers: Form Request → Service → JsonResource → ApiResponse
 * - Resources use whenLoaded() to prevent N+1
 * - sendPaginated() for lists, sendResponse() for single items
 * - service_intake_fields did NOT exist — created as part of this feature
 */

namespace App\Http\Controllers\Citizen;

use App\Enums\ApplicationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Citizen\SubmitApplicationRequest;
use App\Http\Resources\ApplicationDetailResource;
use App\Http\Resources\ApplicationResource;
use App\Models\Application;
use App\Models\Service;
use App\Services\ApplicationSubmissionService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApplicationController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ApplicationSubmissionService $submissionService
    ) {}

    /**
     * Dashboard summary — returns pre-computed counts for the citizen dashboard stat cards.
     * Uses 3 fast indexed COUNT queries instead of fetching all applications client-side.
     * This avoids scalability issues for citizens with many applications.
     */
    public function dashboardSummary(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $activeStatuses = [
            ApplicationStatus::Submitted->value,
            ApplicationStatus::InProgress->value,
            ApplicationStatus::AwaitingCitizen->value,
            ApplicationStatus::UnderReview->value,
        ];

        $activeCount = Application::where('user_id', $userId)
            ->whereIn('status', $activeStatuses)
            ->count();

        $pendingActionsCount = Application::where('user_id', $userId)
            ->where('status', ApplicationStatus::AwaitingCitizen->value)
            ->count();

        $approvedTodayCount = Application::where('user_id', $userId)
            ->where('status', ApplicationStatus::Approved->value)
            ->whereDate('decided_at', today())
            ->count();

        return $this->sendResponse([
            'active_count'          => $activeCount,
            'pending_actions_count' => $pendingActionsCount,
            'approved_today_count'  => $approvedTodayCount,
        ], 'Dashboard summary retrieved successfully');
    }

    /**
     * Return the apply page data: intake fields + step-1 documents.
     * No N+1: eager-loads steps with documents in one query.
     */
    public function create(Service $service): JsonResponse
    {
        if (! $service->is_active) {
            return $this->sendError('This service is not currently accepting applications.', [], 422);
        }

        $service->load([
            'intakeFields',
            'steps' => fn ($q) => $q->orderBy('step_order'),
            'steps.documents',
        ]);

        $firstStep = $service->steps->first();

        return $this->sendResponse([
            'service'       => [
                'id'          => $service->id,
                'name'        => $service->name,
                'slug'        => $service->slug,
                'description' => $service->description,
                'fee'         => $service->fee,
                'days_max'    => $service->days_max,
            ],
            'intake_fields' => $service->intakeFields->map(fn ($f) => [
                'id'                 => $f->id,
                'field_key'          => $f->field_key,
                'label'              => $f->label,
                'field_type'         => $f->field_type,
                'placeholder'        => $f->placeholder,
                'help_text'          => $f->help_text,
                'is_required'        => $f->is_required,
                'sort_order'         => $f->sort_order,
                'options'            => $f->options,
                'allowed_file_types' => $f->allowed_file_types,
                'max_file_size_kb'   => $f->max_file_size_kb,
            ]),
            'step_1_documents' => $firstStep
                ? $firstStep->documents->map(fn ($d) => [
                    'document_id'        => $d->id,
                    'name'               => $d->name,
                    'code'               => $d->code,
                    'help_text'          => null, // documents table has no help_text
                    'is_required'        => $d->pivot->is_required,
                    'allowed_file_types' => $d->pivot->allowed_file_types ?? $d->allowed_file_types,
                    'max_file_size_kb'   => $d->pivot->max_file_size_kb ?? $d->max_file_size_kb,
                ])
                : [],
        ], 'Application form data retrieved successfully');
    }

    /**
     * Submit a new application.
     * Delegates entirely to ApplicationSubmissionService (atomic transaction).
     */
    public function store(SubmitApplicationRequest $request, Service $service): JsonResponse
    {
        if (! $service->is_active) {
            return $this->sendError('This service is not currently accepting applications.', [], 422);
        }

        $application = $this->submissionService->submit(
            $service,
            $request->user(),
            $request->validated(),
            $request
        );

        $application->load('service');

        return $this->sendResponse(
            new ApplicationResource($application),
            'Application submitted successfully.',
            201
        );
    }

    /**
     * List the authenticated citizen's own applications.
     * Supports filtering by status, date_from, date_to.
     * No N+1: eager-loads service in one query.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min((int) $request->input('per_page', 15), 100);

        $query = Application::query()
            ->where('user_id', $request->user()->id)
            ->with(['service', 'steps'])
            ->orderByDesc('created_at');

        // Status filter — single value (matches one of the tab options)
        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        // Date range filter on submitted_at
        if ($dateFrom = $request->input('date_from')) {
            $query->whereDate('submitted_at', '>=', $dateFrom);
        }
        if ($dateTo = $request->input('date_to')) {
            $query->whereDate('submitted_at', '<=', $dateTo);
        }

        $paginator = $query->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            ApplicationResource::collection($paginator->items()),
            'Applications retrieved successfully'
        );
    }

    /**
     * Show a single application with full tracking data.
     * Authorizes that the citizen owns this application.
     * No N+1: all relations eager-loaded.
     */
    public function show(Request $request, Application $application): JsonResponse
    {
        $this->authorize('view', $application);

        $application->load([
            'service',
            'steps.serviceStep.documents', // includes required doc definitions per step
            'steps.documents.document',
            'fieldValues.intakeField',
            'statusLogs.changedBy',
            'notes' => fn ($q) => $q->where('is_visible_to_citizen', true)
                                    ->with('createdBy')
                                    ->orderByDesc('created_at'),
        ]);

        return $this->sendResponse(
            new ApplicationDetailResource($application),
            'Application retrieved successfully'
        );
    }
}
