<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Enterprise;
use App\Models\EnterpriseAsset;
use App\Models\EnterpriseDocument;
use App\Models\EnterpriseNotification;
use App\Models\EnterpriseOrganizationalUnit;
use App\Models\EnterprisePropertyAssociation;
use App\Models\EnterpriseRepresentative;
use App\Models\EnterpriseUser;
use App\Models\EnterpriseVerification;
use App\Models\Jurisdiction;
use App\Models\Person;
use App\Models\Property;
use App\Models\User;
use App\Services\EnterpriseAccess;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EnterpriseController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly EnterpriseAccess $access) {}

    public function permissions(Request $request): JsonResponse
    {
        return $this->sendResponse($this->access->permissionsFor($request->user()));
    }

    public function jurisdictions(Request $request): JsonResponse
    {
        abort_unless(
            $this->access->allows($request->user(), 'register')
                || $this->access->allows($request->user(), 'edit')
                || $this->access->hasUnitPermission($request->user(), 'view_units'),
            403
        );

        $jurisdictions = Jurisdiction::query()
            ->published()
            ->whereIn('public_id', $this->access->accessibleJurisdictionPublicIdsFor($request->user()))
            ->orderBy('full_path')
            ->get(['id', 'public_id', 'name', 'type', 'full_path']);

        return $this->sendResponse($jurisdictions);
    }

    public function notifications(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($this->access->allows($user, 'view_records'), 403);

        $query = EnterpriseNotification::query()
            ->where('user_id', $user->id)
            ->whereIn('enterprise_id', $this->access->query($user, 'view_records')->select('enterprises.id'))
            ->with('enterprise:id,name,enterprise_number');
        $paginator = $query->latest()->paginate(30);

        return $this->sendPaginated(
            $paginator,
            collect($paginator->items())->map(fn (EnterpriseNotification $notification) => [
                'id' => $notification->id,
                'enterprise_id' => $notification->enterprise_id,
                'enterprise_name' => $notification->enterprise?->name,
                'enterprise_number' => $notification->enterprise?->enterprise_number,
                'event_type' => $notification->event_type,
                'message' => $notification->message,
                'read_at' => $notification->read_at,
                'created_at' => $notification->created_at,
            ]),
            'Enterprise notifications retrieved successfully'
        );
    }

    public function markNotificationRead(Request $request, int $notification): JsonResponse
    {
        $user = $request->user();
        $record = EnterpriseNotification::query()
            ->where('user_id', $user->id)
            ->whereIn('enterprise_id', $this->access->query($user, 'view_records')->select('enterprises.id'))
            ->findOrFail($notification);

        $record->update(['read_at' => $record->read_at ?? now()]);

        return $this->sendResponse(null, 'Enterprise notification marked as read');
    }

    public function index(Request $request): JsonResponse
    {
        abort_unless($this->access->allows($request->user(), 'view_records'), 403);

        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(Enterprise::STATUSES)],
            'business_category' => ['nullable', 'string', 'max:120'],
            'jurisdiction_public_id' => ['nullable', 'string', 'max:36'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'sort' => ['nullable', Rule::in(['name', 'enterprise_number', 'status', 'created_at'])],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = $this->filteredQuery($this->access->query($request->user(), 'view_records'), $validated);
        $paginator = $query
            ->with(['jurisdiction:id,public_id,name', 'registeredBy:id,name'])
            ->orderBy($validated['sort'] ?? 'created_at', $validated['direction'] ?? 'desc')
            ->paginate(min((int) ($validated['per_page'] ?? 20), 100));

        return $this->sendPaginated(
            $paginator,
            collect($paginator->items())->map(fn (Enterprise $enterprise) => [
                ...$this->serialize($enterprise),
                'permissions' => [
                    'manage_units' => $this->access->hasPermissionForEnterprise($request->user(), $enterprise, 'manage_units'),
                    'manage_assets' => $this->access->hasPermissionForEnterprise($request->user(), $enterprise, 'manage_assets'),
                ],
            ]),
            'Enterprises retrieved successfully'
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedData($request);
        $jurisdiction = Jurisdiction::query()
            ->published()
            ->where('public_id', $data['jurisdiction_public_id'])
            ->firstOrFail();
        $registrationRole = $this->access->registrationRoleAt($request->user(), $jurisdiction->public_id);

        abort_unless($this->access->isSuperadmin($request->user()) || $registrationRole !== null, 403);

        $this->assertUniqueRegistrationReference($data);
        $enterprise = DB::transaction(function () use ($data, $request, $registrationRole) {
            $enterprise = Enterprise::create([
                ...$data,
                'status' => 'draft',
                'registered_by' => $request->user()->id,
            ]);

            if ($registrationRole !== null) {
                EnterpriseUser::create([
                    'enterprise_id' => $enterprise->id,
                    'user_id' => $request->user()->id,
                    'role' => $registrationRole,
                    'is_active' => true,
                    'assigned_by' => $request->user()->id,
                ]);
            }

            AuditLog::record('enterprise.created', $enterprise, null, $this->auditSnapshot($enterprise));
            $this->notifyEnterpriseUsers(
                $enterprise,
                'draft_created',
                "A draft was created for enterprise {$enterprise->enterprise_number}."
            );

            return $enterprise;
        });

        return $this->sendResponse($this->serialize($enterprise->load('jurisdiction:id,public_id,name')), 'Enterprise draft created', 201);
    }

    public function show(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'view_records');

        $record->load([
            'jurisdiction:id,public_id,name,type,code',
            'registeredBy:id,name',
            'verifiedBy:id,name',
            'representatives.person:id,first_name,middle_name,last_name',
            'documents.uploadedBy:id,name',
            'documents.reviewedBy:id,name',
            'verifications.submittedBy:id,name',
            'verifications.assignedTo:id,name',
            'verifications.decidedBy:id,name',
            'propertyAssociations.property:id,full_code,property_number,status,jurisdiction_public_id,latitude,longitude,verified_at',
            'propertyAssociations.property.jurisdiction',
            'users.user:id,name,email,is_active',
            'auditLogs.user:id,name',
        ]);

        return $this->sendResponse($this->serialize($record, true, $request->user()));
    }

    public function update(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'edit');
        abort_if($record->status === 'pending_verification', 422, 'This enterprise cannot be edited while verification is in progress.');
        abort_if($record->status === 'archived', 422, 'Archived enterprises cannot be edited.');

        $data = $this->validatedData($request, $record);
        Jurisdiction::query()->published()->where('public_id', $data['jurisdiction_public_id'])->firstOrFail();
        $this->assertUniqueRegistrationReference($data, $record);

        $record = DB::transaction(function () use ($record, $data, $request) {
            $oldValues = $this->auditSnapshot($record);
            $record->fill($data);

            if ($record->isDirty() && in_array($record->status, ['verified', 'active', 'suspended'], true)) {
                $record->status = 'pending_verification';
                $record->verified_at = null;
                $record->verified_by = null;
                $record->submitted_at = now();
            }

            $record->save();
            AuditLog::record('enterprise.updated', $record, $oldValues, $this->auditSnapshot($record));

            if ($record->status === 'pending_verification' && $record->wasChanged('status')) {
                $record->verifications()->create([
                    'submitted_by' => $request->user()->id,
                    'status' => 'pending',
                    'checklist' => [
                        'documents' => false,
                        'legal_information' => false,
                        'representatives' => false,
                    ],
                    'submitted_at' => now(),
                ]);
            }

            return $record;
        });

        return $this->sendResponse($this->serialize($record->load('jurisdiction:id,public_id,name')), 'Enterprise updated successfully');
    }

    public function dashboard(Request $request): JsonResponse
    {
        abort_unless($this->access->allows($request->user(), 'view_dashboard'), 403);

        $query = $this->access->query($request->user(), 'view_records');
        $accessibleJurisdictions = $this->access->accessibleJurisdictionPublicIdsFor($request->user());
        $unitCount = 0;
        $assetCount = 0;
        foreach ((clone $query)->get(['enterprises.id', 'enterprises.jurisdiction_public_id']) as $enterprise) {
            $unitCount += $this->access->unitQuery($request->user(), $enterprise, 'view_units')->count();
            $assetUnitIds = $this->access->unitQuery($request->user(), $enterprise, 'view_assets')->select('id');
            $visibleAssets = EnterpriseAsset::query()
                ->where('enterprise_id', $enterprise->id)
                ->whereIn('jurisdiction_public_id', $accessibleJurisdictions)
                ->where(function (Builder $scope) use ($assetUnitIds, $request, $enterprise): void {
                    $scope->whereIn('organizational_unit_id', $assetUnitIds);
                    if ($this->access->allows($request->user(), 'view_assets', $enterprise)) {
                        $scope->orWhereNull('organizational_unit_id');
                    }
                });
            $assetCount += $visibleAssets->count();
        }
        $counts = (clone $query)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $categories = (clone $query)
            ->selectRaw("COALESCE(business_category, 'Unspecified') as label, COUNT(*) as total")
            ->groupBy('business_category')
            ->orderByDesc('total')
            ->get();

        $jurisdictions = (clone $query)
            ->join('jurisdictions', 'jurisdictions.public_id', '=', 'enterprises.jurisdiction_public_id')
            ->selectRaw('jurisdictions.name as label, COUNT(enterprises.id) as total')
            ->groupBy('jurisdictions.name')
            ->orderByDesc('total')
            ->limit(10)
            ->get();

        $monthlyRegistrations = [];
        $monthlyVerifications = [];
        for ($offset = 5; $offset >= 0; $offset--) {
            $month = now()->startOfMonth()->subMonths($offset);
            $start = $month->copy();
            $end = $month->copy()->endOfMonth();
            $monthlyRegistrations[] = [
                'month' => $month->format('Y-m'),
                'total' => (clone $query)->whereBetween('created_at', [$start, $end])->count(),
            ];
            $monthlyVerifications[] = [
                'month' => $month->format('Y-m'),
                'total' => EnterpriseVerification::query()
                    ->whereIn('enterprise_id', (clone $query)->select('enterprises.id'))
                    ->whereBetween('decided_at', [$start, $end])
                    ->count(),
            ];
        }

        $recent = (clone $query)
            ->with('jurisdiction:id,public_id,name')
            ->latest()
            ->limit(6)
            ->get()
            ->map(fn (Enterprise $enterprise) => $this->serialize($enterprise));

        $activity = AuditLog::query()
            ->with('user:id,name')
            ->where('model_type', Enterprise::class)
            ->whereIn('model_id', (clone $query)->select('enterprises.id'))
            ->latest('created_at')
            ->limit(8)
            ->get()
            ->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'enterprise_id' => $log->model_id,
                'actor' => $log->user?->name ?? 'System',
                'created_at' => $log->created_at,
                'details' => $log->new_values ?? $log->old_values,
            ]);

        $total = (clone $query)->count();

        return $this->sendResponse([
            'totals' => [
                'registered' => $total,
                'active' => (int) ($counts['active'] ?? 0),
                'pending' => (int) ($counts['pending_verification'] ?? 0),
                'verified' => (int) ($counts['verified'] ?? 0),
                'suspended' => (int) ($counts['suspended'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
                'organizational_units' => $unitCount,
                'assets' => $assetCount,
            ],
            'by_category' => $categories,
            'by_jurisdiction' => $jurisdictions,
            'registration_trend' => $monthlyRegistrations,
            'verification_trend' => $monthlyVerifications,
            'recent_enterprises' => $recent,
            'recent_activity' => $activity,
        ]);
    }

    public function submit(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'submit');
        abort_unless(in_array($record->status, ['draft', 'rejected'], true), 422, 'Only draft or rejected enterprises can be submitted.');
        abort_if(!$record->representatives()->where('is_active', true)->exists(), 422, 'Add an active representative before submitting.');

        DB::transaction(function () use ($record, $request) {
            $oldValues = $this->auditSnapshot($record);
            $record->update([
                'status' => 'pending_verification',
                'submitted_at' => now(),
                'verified_at' => null,
                'verified_by' => null,
            ]);
            $record->verifications()->create([
                'submitted_by' => $request->user()->id,
                'status' => 'pending',
                'checklist' => [
                    'documents' => false,
                    'legal_information' => false,
                    'representatives' => false,
                ],
                'submitted_at' => now(),
            ]);
            AuditLog::record('enterprise.submitted', $record, $oldValues, $this->auditSnapshot($record));
            $this->notifyEnterpriseUsers(
                $record,
                'submitted',
                "Enterprise {$record->enterprise_number} was submitted for verification."
            );
        });

        return $this->sendResponse($this->serialize($record->refresh()), 'Enterprise submitted for verification');
    }

    public function status(Request $request, int $enterprise): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['active', 'suspended', 'archived'])],
        ]);
        $permission = $data['status'] === 'archived' ? 'archive' : 'manage_status';
        $record = $this->authorizedEnterprise($request, $enterprise, $permission);

        $next = $data['status'];
        $allowed = match ($record->status) {
            'verified' => ['active', 'archived'],
            'active' => ['suspended', 'archived'],
            'suspended' => ['active', 'archived'],
            default => [],
        };
        abort_unless(in_array($next, $allowed, true), 422, "Enterprise status cannot transition from {$record->status} to {$next}.");

        $oldValues = $this->auditSnapshot($record);
        $record->update([
            'status' => $next,
            'archived_at' => $next === 'archived' ? now() : null,
        ]);
        AuditLog::record('enterprise.status_changed', $record, $oldValues, $this->auditSnapshot($record));
        $this->notifyEnterpriseUsers(
            $record,
            'status_changed',
            "The status of enterprise {$record->enterprise_number} changed to {$next}."
        );

        return $this->sendResponse($this->serialize($record->refresh()), 'Enterprise status updated');
    }

    public function verificationQueue(Request $request): JsonResponse
    {
        abort_unless($this->access->allows($request->user(), 'verify'), 403);

        $query = $this->access->query($request->user(), 'verify')
            ->where('status', 'pending_verification')
            ->with(['jurisdiction:id,public_id,name', 'verifications' => fn ($q) => $q->latest()->limit(1)]);

        $paginator = $query->latest('submitted_at')
            ->paginate(min(max($request->integer('per_page', 20), 1), 100));

        return $this->sendPaginated(
            $paginator,
            collect($paginator->items())->map(fn (Enterprise $enterprise) => $this->serialize($enterprise, true)),
            'Verification queue retrieved successfully'
        );
    }

    public function decide(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'verify');
        abort_unless($record->status === 'pending_verification', 422, 'Only enterprises pending verification can be reviewed.');

        $data = $request->validate([
            'decision' => ['required', Rule::in(['approve', 'reject'])],
            'remarks' => ['nullable', 'string', 'max:4000'],
            'rejection_reason' => ['required_if:decision,reject', 'nullable', 'string', 'max:2000'],
            'checklist' => ['required_if:decision,approve', 'array'],
            'checklist.documents' => ['required_if:decision,approve', 'boolean'],
            'checklist.legal_information' => ['required_if:decision,approve', 'boolean'],
            'checklist.representatives' => ['required_if:decision,approve', 'boolean'],
        ]);

        if ($data['decision'] === 'approve') {
            abort_unless(
                collect($data['checklist'])->only(['documents', 'legal_information', 'representatives'])->every(fn ($value) => $value === true),
                422,
                'Complete all verification checks before approving.'
            );

            $requiredDocumentTypes = ['registration_certificate'];
            if ($record->business_license_number) {
                $requiredDocumentTypes[] = 'business_license';
            }
            if ($record->tax_identification_number) {
                $requiredDocumentTypes[] = 'tin_certificate';
            }

            $latestDocuments = $record->documents()
                ->orderByDesc('id')
                ->get(['document_type', 'status'])
                ->unique('document_type')
                ->keyBy('document_type');

            abort_unless(
                collect($requiredDocumentTypes)->every(fn (string $type) => $latestDocuments->get($type)?->status === 'accepted')
                    && $latestDocuments->every(fn (EnterpriseDocument $document) => $document->status === 'accepted'),
                422,
                'Review and accept all current supporting documents before approval.'
            );
            abort_unless(
                $record->registration_number || $record->business_license_number || $record->tax_identification_number,
                422,
                'Verify at least one official registration, license, or tax identifier before approval.'
            );
            abort_unless(
                $record->representatives()->where('is_active', true)->exists(),
                422,
                'An active enterprise representative is required before approval.'
            );
        }

        $verification = $record->verifications()->whereIn('status', ['pending', 'in_review'])->latest()->firstOrFail();
        $oldValues = $this->auditSnapshot($record);
        DB::transaction(function () use ($data, $record, $verification, $request, $oldValues) {
            $approved = $data['decision'] === 'approve';
            $verification->update([
                'status' => $approved ? 'approved' : 'rejected',
                'checklist' => $data['checklist'] ?? $verification->checklist,
                'remarks' => $data['remarks'] ?? null,
                'rejection_reason' => $data['rejection_reason'] ?? null,
                'decided_by' => $request->user()->id,
                'decided_at' => now(),
            ]);
            $record->update([
                'status' => $approved ? 'verified' : 'rejected',
                'verified_by' => $approved ? $request->user()->id : null,
                'verified_at' => $approved ? now() : null,
            ]);
            AuditLog::record(
                $approved ? 'enterprise.verification.approved' : 'enterprise.verification.rejected',
                $record,
                $oldValues,
                [
                    ...$this->auditSnapshot($record),
                    'remarks' => $data['remarks'] ?? null,
                    'rejection_reason' => $data['rejection_reason'] ?? null,
                    'checklist' => $data['checklist'] ?? $verification->checklist,
                ]
            );
            $this->notifyEnterpriseUsers(
                $record,
                $approved ? 'verification_approved' : 'verification_rejected',
                $approved
                    ? "Enterprise {$record->enterprise_number} passed verification."
                    : "Enterprise {$record->enterprise_number} was not approved. Review the rejection reason in its profile."
            );
        });

        return $this->sendResponse($this->serialize($record->refresh()), 'Verification decision recorded');
    }

    public function representatives(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'view_records');
        return $this->sendResponse($record->representatives()->with('person:id,first_name,middle_name,last_name')->orderByDesc('is_primary')->get());
    }

    public function storeRepresentative(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_representatives');
        $data = $request->validate([
            'person_id' => ['nullable', 'integer', 'exists:persons,id'],
            'name' => ['required', 'string', 'max:255'],
            'representative_type' => ['required', 'string', 'max:40'],
            'position' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'ownership_share' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'is_primary' => ['sometimes', 'boolean'],
        ]);
        $this->assertPersonVisibleToEnterprise($request, $record, $data['person_id'] ?? null);

        $representative = DB::transaction(function () use ($data, $record, $request) {
            if (!empty($data['is_primary'])) {
                $record->representatives()->update(['is_primary' => false]);
            }
            $representative = $record->representatives()->create($data);
            AuditLog::record('enterprise.representative.created', $record, null, [
                'representative_id' => $representative->id,
                'representative_type' => $representative->representative_type,
            ]);
            return $representative;
        });

        return $this->sendResponse($representative, 'Representative added', 201);
    }

    public function updateRepresentative(Request $request, int $enterprise, int $representative): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_representatives');
        $representativeRecord = $record->representatives()->findOrFail($representative);
        $data = $request->validate([
            'person_id' => ['nullable', 'integer', 'exists:persons,id'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'representative_type' => ['sometimes', 'required', 'string', 'max:40'],
            'position' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'ownership_share' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'is_primary' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $this->assertPersonVisibleToEnterprise($request, $record, $data['person_id'] ?? null);

        DB::transaction(function () use ($data, $record, $representativeRecord) {
            if (!empty($data['is_primary'])) {
                $record->representatives()->whereKeyNot($representativeRecord->id)->update(['is_primary' => false]);
            }
            $representativeRecord->update($data);
            AuditLog::record('enterprise.representative.updated', $record, null, [
                'representative_id' => $representativeRecord->id,
                'changed_fields' => array_keys($data),
            ]);
        });

        return $this->sendResponse($representativeRecord->refresh(), 'Representative updated');
    }

    public function deleteRepresentative(Request $request, int $enterprise, int $representative): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_representatives');
        $representativeRecord = $record->representatives()->findOrFail($representative);
        abort_if($representativeRecord->is_primary, 422, 'Choose another primary representative before deactivating this one.');

        $representativeRecord->update(['is_active' => false]);
        AuditLog::record('enterprise.representative.deactivated', $record, null, [
            'representative_id' => $representativeRecord->id,
        ]);

        return $this->sendResponse(null, 'Representative deactivated');
    }

    public function users(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_users');
        $jurisdictionId = $record->jurisdiction?->id;
        $availableUsers = User::query()
            ->where('is_active', true)
            ->when(!$this->access->isSuperadmin($request->user()), fn ($q) => $q->where('jurisdiction_id', $jurisdictionId))
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        $members = $record->users()
            ->with('user:id,name,email,is_active')
            ->orderBy('role')
            ->get()
            ->map(fn (EnterpriseUser $membership) => [
                'id' => $membership->id,
                'user' => $membership->user,
                'role' => $membership->role,
                'is_active' => $membership->is_active,
                'created_at' => $membership->created_at,
            ]);

        return $this->sendResponse([
            'members' => $members,
            'available_users' => $availableUsers,
            'assignable_roles' => collect(EnterpriseAccess::ROLES)
                ->filter(fn (string $role) => $this->access->canAssignRole($request->user(), $role))
                ->values(),
        ]);
    }

    public function assignUser(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_users');
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role' => ['required', Rule::in(EnterpriseAccess::ROLES)],
        ]);
        abort_unless($this->access->canAssignRole($request->user(), $data['role']), 403);

        $targetUser = User::query()->whereKey($data['user_id'])->where('is_active', true)->firstOrFail();
        if (!$this->access->isSuperadmin($request->user())) {
            abort_unless($targetUser->jurisdiction_id === $record->jurisdiction?->id, 403);
        }

        $membership = EnterpriseUser::updateOrCreate(
            ['enterprise_id' => $record->id, 'user_id' => $targetUser->id],
            ['role' => $data['role'], 'is_active' => true, 'assigned_by' => $request->user()->id]
        );
        AuditLog::record('enterprise.user.assigned', $record, null, [
            'user_id' => $targetUser->id,
            'role' => $data['role'],
        ]);
        EnterpriseNotification::create([
            'enterprise_id' => $record->id,
            'user_id' => $targetUser->id,
            'event_type' => 'user_assigned',
            'message' => "You were assigned the {$data['role']} role for enterprise {$record->enterprise_number}.",
        ]);

        return $this->sendResponse($membership->load('user:id,name,email'), 'Enterprise user assigned', 201);
    }

    public function deactivateUser(Request $request, int $enterprise, int $membership): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_users');
        $member = $record->users()->with('user')->findOrFail($membership);
        abort_if($member->user_id === $request->user()->id, 422, 'You cannot deactivate your own enterprise access.');

        $member->update(['is_active' => false]);
        AuditLog::record('enterprise.user.deactivated', $record, null, [
            'user_id' => $member->user_id,
            'membership_id' => $member->id,
        ]);

        return $this->sendResponse(null, 'Enterprise access deactivated');
    }

    public function propertySearch(Request $request): JsonResponse
    {
        abort_unless($this->access->allows($request->user(), 'manage_properties'), 403);
        $search = trim((string) $request->query('search', ''));
        if (mb_strlen($search) < 2) {
            return $this->sendResponse([]);
        }

        $jurisdictionIds = $request->user()->accessibleJurisdictionIds();
        $propertyQuery = Property::query();
        if (!$this->access->isSuperadmin($request->user())) {
            $publicIds = $jurisdictionIds === null
                ? collect()
                : Jurisdiction::withoutGlobalScopes()->whereIn('id', $jurisdictionIds)->pluck('public_id');
            $propertyQuery->whereIn('jurisdiction_public_id', $publicIds);
        }

        $properties = $propertyQuery
            ->where('full_code', 'like', '%' . addcslashes($search, '\\%_') . '%')
            ->with('jurisdiction:id,public_id,name')
            ->limit(20)
            ->get(['id', 'full_code', 'property_number', 'status', 'jurisdiction_public_id', 'latitude', 'longitude', 'verified_at'])
            ->map(fn (Property $property) => [
                'id' => $property->id,
                'full_code' => $property->full_code,
                'property_number' => $property->property_number,
                'status' => $property->status?->value ?? $property->status,
                'jurisdiction' => $property->jurisdiction?->name,
                'latitude' => $property->latitude,
                'longitude' => $property->longitude,
                'verified_at' => $property->verified_at,
                'verification_status' => $property->verified_at ? 'verified' : 'not_verified',
            ]);

        return $this->sendResponse($properties);
    }

    public function peopleSearch(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_representatives');
        $search = trim((string) $request->query('search', ''));
        if (mb_strlen($search) < 2) {
            return $this->sendResponse([]);
        }

        $people = Person::query()
            ->where(function (Builder $query) use ($search) {
                $query->where('first_name', 'like', '%' . addcslashes($search, '\\%_') . '%')
                    ->orWhere('middle_name', 'like', '%' . addcslashes($search, '\\%_') . '%')
                    ->orWhere('last_name', 'like', '%' . addcslashes($search, '\\%_') . '%');
            })
            ->when(!$this->access->isSuperadmin($request->user()), function (Builder $query) use ($record) {
                $query->where(function (Builder $scope) use ($record) {
                    $scope->whereHas('propertyMemberships.property', fn (Builder $property) => $property
                        ->where('jurisdiction_public_id', $record->jurisdiction_public_id))
                        ->orWhereHas('ownerships.property', fn (Builder $property) => $property
                            ->where('jurisdiction_public_id', $record->jurisdiction_public_id));
                });
            })
            ->limit(20)
            ->get(['id', 'first_name', 'middle_name', 'last_name', 'email', 'phone'])
            ->map(fn (Person $person) => [
                'id' => $person->id,
                'name' => $person->full_name,
                'email' => $person->email,
                'phone' => $person->phone,
            ]);

        return $this->sendResponse($people);
    }

    public function propertyAssociations(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'view_records');
        $associations = $record->propertyAssociations()
            ->with(['property:id,full_code,property_number,status,jurisdiction_public_id,latitude,longitude,verified_at', 'property.jurisdiction:id,public_id,name'])
            ->latest()
            ->get();

        return $this->sendResponse($associations->map(static function (EnterprisePropertyAssociation $association): array {
            $property = $association->property;

            return [
                'id' => $association->id,
                'organizational_unit_id' => $association->organizational_unit_id,
                'property_id' => $association->property_id,
                'relationship_type' => $association->relationship_type,
                'legal_reference' => $association->legal_reference,
                'starts_at' => $association->starts_at?->toDateString(),
                'ends_at' => $association->ends_at?->toDateString(),
                'status' => $association->status,
                'notes' => $association->notes,
                'property' => $property ? [
                    'id' => $property->id,
                    'full_code' => $property->full_code,
                    'property_number' => $property->property_number,
                    'status' => $property->status?->value ?? $property->status,
                    'jurisdiction' => $property->jurisdiction?->name,
                    'latitude' => $property->latitude,
                    'longitude' => $property->longitude,
                    'verified_at' => $property->verified_at,
                    'verification_status' => $property->verified_at ? 'verified' : 'not_verified',
                ] : null,
            ];
        }));
    }

    public function attachProperty(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_properties');
        $data = $request->validate([
            'property_id' => ['required', 'integer', 'exists:properties,id'],
            'relationship_type' => ['required', Rule::in(['ownership', 'lease', 'occupancy', 'other'])],
            'legal_reference' => ['nullable', 'string', 'max:255'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $property = Property::query()->findOrFail($data['property_id']);
        abort_unless($property->jurisdiction_public_id === $record->jurisdiction_public_id, 422, 'The property must belong to the enterprise jurisdiction.');
        abort_if(
            $record->propertyAssociations()
                ->where('property_id', $property->id)
                ->where('relationship_type', $data['relationship_type'])
                ->where('status', 'active')
                ->exists(),
            422,
            'This active property relationship already exists.'
        );

        $association = $record->propertyAssociations()->create([
            ...$data,
            'recorded_by' => $request->user()->id,
            'status' => 'active',
        ]);
        AuditLog::record('enterprise.property.associated', $record, null, [
            'association_id' => $association->id,
            'property_id' => $property->id,
            'relationship_type' => $data['relationship_type'],
        ]);

        return $this->sendResponse($association->load('property:id,full_code,property_number,status,jurisdiction_public_id'), 'Property association added', 201);
    }

    public function detachProperty(Request $request, int $enterprise, int $association): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_properties');
        $link = $record->propertyAssociations()->findOrFail($association);
        $link->update(['status' => 'ended', 'ends_at' => $link->ends_at ?? now()->toDateString()]);
        AuditLog::record('enterprise.property.association_ended', $record, null, [
            'association_id' => $link->id,
            'property_id' => $link->property_id,
        ]);

        return $this->sendResponse(null, 'Property association ended');
    }

    public function uploadDocument(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'manage_documents');
        $data = $request->validate([
            'document_type' => ['required', Rule::in(['registration_certificate', 'business_license', 'tin_certificate', 'ownership_authorization', 'other'])],
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
        ]);

        $file = $data['file'];
        $path = $file->storeAs(
            'enterprise-documents/' . $record->public_id,
            (string) \Illuminate\Support\Str::uuid() . '.' . $file->extension(),
            'local'
        );

        $document = $record->documents()->create([
            'document_type' => $data['document_type'],
            'original_name' => basename($file->getClientOriginalName()),
            'storage_path' => $path,
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'size_bytes' => $file->getSize(),
            'uploaded_by' => $request->user()->id,
        ]);
        AuditLog::record('enterprise.document.uploaded', $record, null, [
            'document_id' => $document->id,
            'document_type' => $document->document_type,
        ]);
        $this->notifyEnterpriseUsers(
            $record,
            'document_uploaded',
            "A supporting document was uploaded for enterprise {$record->enterprise_number}.",
            ['verification_officer', 'enterprise_administrator']
        );

        return $this->sendResponse($document, 'Document uploaded securely', 201);
    }

    public function downloadDocument(Request $request, int $enterprise, int $document)
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'view_records');
        $documentRecord = $record->documents()->findOrFail($document);
        abort_unless(\Illuminate\Support\Facades\Storage::disk('local')->exists($documentRecord->storage_path), 404);

        return \Illuminate\Support\Facades\Storage::disk('local')->download(
            $documentRecord->storage_path,
            basename($documentRecord->original_name)
        );
    }

    public function reviewDocument(Request $request, int $enterprise, int $document): JsonResponse
    {
        $record = $this->authorizedEnterprise($request, $enterprise, 'verify');
        $documentRecord = $record->documents()->findOrFail($document);
        $data = $request->validate([
            'status' => ['required', Rule::in(['accepted', 'rejected'])],
            'remarks' => ['nullable', 'string', 'max:2000'],
        ]);
        abort_if($data['status'] === 'rejected' && empty($data['remarks']), 422, 'A reason is required when rejecting a document.');

        $oldValues = ['status' => $documentRecord->status, 'review_remarks' => $documentRecord->review_remarks];
        $documentRecord->update([
            'status' => $data['status'],
            'review_remarks' => $data['remarks'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);
        AuditLog::record('enterprise.document.reviewed', $record, $oldValues, [
            'document_id' => $documentRecord->id,
            'status' => $documentRecord->status,
            'review_remarks' => $documentRecord->review_remarks,
        ]);
        $this->notifyEnterpriseUsers(
            $record,
            'document_reviewed',
            "A supporting document for enterprise {$record->enterprise_number} was {$data['status']}."
        );

        return $this->sendResponse($documentRecord, 'Document review recorded');
    }

    public function reports(Request $request): JsonResponse
    {
        abort_unless($this->access->allows($request->user(), 'view_reports'), 403);
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(Enterprise::STATUSES)],
            'business_category' => ['nullable', 'string', 'max:120'],
            'jurisdiction_public_id' => ['nullable', 'string', 'max:36'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = $this->filteredQuery($this->access->query($request->user(), 'view_records'), $data);
        $paginator = $query->with('jurisdiction:id,public_id,name')->latest()->paginate($data['per_page'] ?? 25);

        return $this->sendPaginated(
            $paginator,
            collect($paginator->items())->map(fn (Enterprise $enterprise) => $this->serialize($enterprise)),
            'Enterprise report retrieved successfully'
        );
    }

    public function exportReports(Request $request): StreamedResponse
    {
        abort_unless($this->access->allows($request->user(), 'view_reports'), 403);
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(Enterprise::STATUSES)],
            'business_category' => ['nullable', 'string', 'max:120'],
            'jurisdiction_public_id' => ['nullable', 'string', 'max:36'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
        ]);
        $query = $this->filteredQuery($this->access->query($request->user(), 'view_records'), $data)
            ->with('jurisdiction:id,public_id,name')
            ->latest();

        return response()->streamDownload(function () use ($query): void {
            $output = fopen('php://output', 'w');
            fputcsv($output, ['Enterprise ID', 'Enterprise number', 'Name', 'Registration number', 'Category', 'Status', 'Jurisdiction', 'Registered']);
            foreach ($query->cursor() as $enterprise) {
                fputcsv($output, array_map([$this, 'spreadsheetSafe'], [
                    $enterprise->public_id,
                    $enterprise->enterprise_number,
                    $enterprise->name,
                    $enterprise->registration_number,
                    $enterprise->business_category,
                    $enterprise->status,
                    $enterprise->jurisdiction?->name,
                    $enterprise->created_at?->toDateString(),
                ]));
            }
            fclose($output);
        }, 'enterprise-report.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function activity(Request $request, int $enterprise): JsonResponse
    {
        $record = Enterprise::query()->findOrFail($enterprise);
        $user = $request->user();
        $canViewEnterpriseActivity = $this->access->allows($user, 'view_activity', $record);
        $activityUnitIds = $this->access->unitQuery($user, $record, 'view_activity')->select('id');
        $canViewUnitActivity = $activityUnitIds->exists();
        abort_unless($canViewEnterpriseActivity || $canViewUnitActivity, 403);

        $logs = AuditLog::query()
            ->with('user:id,name')
            ->where(function (Builder $scope) use ($record, $canViewEnterpriseActivity, $canViewUnitActivity, $activityUnitIds, $user): void {
                if ($canViewEnterpriseActivity) {
                    $scope->where(fn (Builder $enterpriseLogs) => $enterpriseLogs
                        ->where('model_type', Enterprise::class)
                        ->where('model_id', $record->id));
                }

                if ($canViewUnitActivity) {
                    $scope->orWhere(fn (Builder $unitLogs) => $unitLogs
                        ->where('model_type', EnterpriseOrganizationalUnit::class)
                        ->whereIn('model_id', $activityUnitIds));
                }

                $assetUnitIds = $this->access->unitQuery($user, $record, 'view_assets')->select('id');
                $canViewEnterpriseAssets = $this->access->allows($user, 'view_assets', $record);
                if ($assetUnitIds->exists() || $canViewEnterpriseAssets) {
                    $accessibleJurisdictions = $this->access->accessibleJurisdictionPublicIdsFor($user);
                    $visibleAssets = EnterpriseAsset::query()
                        ->where('enterprise_id', $record->id)
                        ->whereIn('jurisdiction_public_id', $accessibleJurisdictions)
                        ->where(function (Builder $assetScope) use ($assetUnitIds, $canViewEnterpriseAssets): void {
                            $assetScope->whereIn('organizational_unit_id', $assetUnitIds);
                            if ($canViewEnterpriseAssets) {
                                $assetScope->orWhereNull('organizational_unit_id');
                            }
                        })
                        ->select('id');
                    $scope->orWhere(fn (Builder $assetLogs) => $assetLogs
                        ->where('model_type', EnterpriseAsset::class)
                        ->whereIn('model_id', $visibleAssets));
                }
            })
            ->latest('created_at')
            ->paginate(30);

        return $this->sendPaginated($logs, $logs->items(), 'Enterprise activity retrieved successfully');
    }

    private function validatedData(Request $request, ?Enterprise $enterprise = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'trade_name' => ['nullable', 'string', 'max:255'],
            'registration_number' => ['nullable', 'string', 'max:100'],
            'enterprise_type' => ['nullable', 'string', 'max:100'],
            'business_category' => ['nullable', 'string', 'max:120'],
            'industry' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:5000'],
            'business_activities' => ['nullable', 'string', 'max:5000'],
            'established_at' => ['nullable', 'date', 'before_or_equal:today'],
            'registration_date' => ['nullable', 'date', 'before_or_equal:today'],
            'legal_entity_type' => ['nullable', 'string', 'max:100'],
            'business_license_number' => ['nullable', 'string', 'max:100'],
            'tax_identification_number' => ['nullable', 'string', 'max:100'],
            'registration_authority' => ['nullable', 'string', 'max:160'],
            'legal_status' => ['nullable', 'string', 'max:100'],
            'official_email' => ['nullable', 'email', 'max:255'],
            'phone_number' => ['nullable', 'string', 'max:40'],
            'alternative_phone' => ['nullable', 'string', 'max:40'],
            'website' => ['nullable', 'url', 'max:255'],
            'jurisdiction_public_id' => ['required', 'string', 'max:36', 'exists:jurisdictions,public_id'],
            'specific_address' => ['nullable', 'string', 'max:1000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        if ($enterprise && $data['jurisdiction_public_id'] !== $enterprise->jurisdiction_public_id) {
            $user = $request->user();
            abort_unless($this->access->isSuperadmin($user), 403, 'Only a system administrator may move an enterprise to another jurisdiction.');
        }

        return $data;
    }

    private function assertUniqueRegistrationReference(array $data, ?Enterprise $enterprise = null): void
    {
        if (empty($data['registration_number']) || empty($data['registration_authority'] ?? null)) {
            return;
        }

        $exists = Enterprise::query()
            ->where('jurisdiction_public_id', $data['jurisdiction_public_id'])
            ->where('registration_authority', $data['registration_authority'])
            ->where('registration_number', $data['registration_number'])
            ->when($enterprise, fn (Builder $query) => $query->whereKeyNot($enterprise->id))
            ->exists();

        abort_unless(!$exists, 422, 'An enterprise with this registration reference already exists in this jurisdiction.');
    }

    private function assertPersonVisibleToEnterprise(Request $request, Enterprise $enterprise, ?int $personId): void
    {
        if (!$personId || $this->access->isSuperadmin($request->user())) {
            return;
        }

        $visible = Person::query()
            ->whereKey($personId)
            ->where(function (Builder $query) use ($enterprise) {
                $query->whereHas('propertyMemberships.property', fn (Builder $property) => $property
                    ->where('jurisdiction_public_id', $enterprise->jurisdiction_public_id))
                    ->orWhereHas('ownerships.property', fn (Builder $property) => $property
                        ->where('jurisdiction_public_id', $enterprise->jurisdiction_public_id));
            })
            ->exists();
        abort_unless($visible, 403, 'The selected person is outside the enterprise jurisdiction.');
    }

    private function filteredQuery(Builder $query, array $filters): Builder
    {
        if (!empty($filters['search'])) {
            $search = addcslashes(trim($filters['search']), '\\%_');
            $query->where(function (Builder $searchQuery) use ($search) {
                $searchQuery->where('name', 'like', "%{$search}%")
                    ->orWhere('trade_name', 'like', "%{$search}%")
                    ->orWhere('enterprise_number', 'like', "%{$search}%")
                    ->orWhere('registration_number', 'like', "%{$search}%")
                    ->orWhere('business_license_number', 'like', "%{$search}%")
                    ->orWhere('tax_identification_number', 'like', "%{$search}%");
            });
        }

        foreach (['status', 'business_category', 'jurisdiction_public_id'] as $field) {
            if (!empty($filters[$field])) {
                $query->where($field, $filters[$field]);
            }
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        return $query;
    }

    private function authorizedEnterprise(Request $request, int $id, string $permission): Enterprise
    {
        $enterprise = $this->access->query($request->user(), 'view_records')->whereKey($id)->firstOrFail();
        abort_unless($this->access->allows($request->user(), $permission, $enterprise), 403);

        return $enterprise;
    }

    private function serialize(Enterprise $enterprise, bool $detailed = false, ?User $user = null): array
    {
        $enterprise->loadMissing(['jurisdiction:id,public_id,name', 'registeredBy:id,name']);
        $data = [
            'id' => $enterprise->id,
            'public_id' => $enterprise->public_id,
            'enterprise_number' => $enterprise->enterprise_number,
            'name' => $enterprise->name,
            'trade_name' => $enterprise->trade_name,
            'registration_number' => $enterprise->registration_number,
            'enterprise_type' => $enterprise->enterprise_type,
            'business_category' => $enterprise->business_category,
            'industry' => $enterprise->industry,
            'description' => $enterprise->description,
            'business_activities' => $enterprise->business_activities,
            'established_at' => $enterprise->established_at?->toDateString(),
            'registration_date' => $enterprise->registration_date?->toDateString(),
            'legal_entity_type' => $enterprise->legal_entity_type,
            'business_license_number' => $enterprise->business_license_number,
            'tax_identification_number' => $enterprise->tax_identification_number,
            'registration_authority' => $enterprise->registration_authority,
            'legal_status' => $enterprise->legal_status,
            'official_email' => $enterprise->official_email,
            'phone_number' => $enterprise->phone_number,
            'alternative_phone' => $enterprise->alternative_phone,
            'website' => $enterprise->website,
            'jurisdiction_public_id' => $enterprise->jurisdiction_public_id,
            'jurisdiction' => $enterprise->jurisdiction ? [
                'id' => $enterprise->jurisdiction->id,
                'public_id' => $enterprise->jurisdiction->public_id,
                'name' => $enterprise->jurisdiction->name,
            ] : null,
            'specific_address' => $enterprise->specific_address,
            'latitude' => $enterprise->latitude,
            'longitude' => $enterprise->longitude,
            'status' => $enterprise->status,
            'registered_by' => $enterprise->registeredBy?->only(['id', 'name']),
            'verified_by' => $enterprise->verifiedBy?->only(['id', 'name']),
            'submitted_at' => $enterprise->submitted_at,
            'verified_at' => $enterprise->verified_at,
            'created_at' => $enterprise->created_at,
            'updated_at' => $enterprise->updated_at,
        ];

        if ($detailed) {
            if ($user) {
                $data['permissions'] = $this->access->permissionsForEnterprise($user, $enterprise);
            }
            $data['representatives'] = $enterprise->representatives->map(fn (EnterpriseRepresentative $representative) => [
                'id' => $representative->id,
                'person_id' => $representative->person_id,
                'name' => $representative->name,
                'representative_type' => $representative->representative_type,
                'position' => $representative->position,
                'email' => $representative->email,
                'phone' => $representative->phone,
                'ownership_share' => $representative->ownership_share,
                'is_primary' => $representative->is_primary,
                'is_active' => $representative->is_active,
                'linked_person' => $representative->person ? [
                    'id' => $representative->person->id,
                    'name' => $representative->person->full_name,
                ] : null,
            ]);
            $data['documents'] = $enterprise->documents->map(fn (EnterpriseDocument $document) => [
                'id' => $document->id,
                'document_type' => $document->document_type,
                'original_name' => $document->original_name,
                'mime_type' => $document->mime_type,
                'size_bytes' => $document->size_bytes,
                'status' => $document->status,
                'review_remarks' => $document->review_remarks,
                'uploaded_by' => $document->uploadedBy?->only(['id', 'name']),
                'reviewed_by' => $document->reviewedBy?->only(['id', 'name']),
                'reviewed_at' => $document->reviewed_at,
                'created_at' => $document->created_at,
            ]);
            $data['verifications'] = $enterprise->verifications->map(fn (EnterpriseVerification $verification) => [
                'id' => $verification->id,
                'status' => $verification->status,
                'checklist' => $verification->checklist,
                'remarks' => $verification->remarks,
                'rejection_reason' => $verification->rejection_reason,
                'submitted_by' => $verification->submittedBy?->only(['id', 'name']),
                'assigned_to' => $verification->assignedTo?->only(['id', 'name']),
                'decided_by' => $verification->decidedBy?->only(['id', 'name']),
                'submitted_at' => $verification->submitted_at,
                'decided_at' => $verification->decided_at,
            ]);
            $data['property_associations'] = $enterprise->propertyAssociations->map(fn (EnterprisePropertyAssociation $association) => [
                'id' => $association->id,
                'property_id' => $association->property_id,
                'relationship_type' => $association->relationship_type,
                'legal_reference' => $association->legal_reference,
                'starts_at' => $association->starts_at?->toDateString(),
                'ends_at' => $association->ends_at?->toDateString(),
                'status' => $association->status,
                'notes' => $association->notes,
                'property' => $association->property ? [
                    'id' => $association->property->id,
                    'full_code' => $association->property->full_code,
                    'property_number' => $association->property->property_number,
                    'status' => $association->property->status?->value ?? $association->property->status,
                    'jurisdiction' => $association->property->jurisdiction?->name,
                    'latitude' => $association->property->latitude,
                    'longitude' => $association->property->longitude,
                    'verified_at' => $association->property->verified_at,
                    'verification_status' => $association->property->verified_at ? 'verified' : 'not_verified',
                ] : null,
            ]);
            $data['users'] = $enterprise->users->map(fn (EnterpriseUser $membership) => [
                'id' => $membership->id,
                'user' => $membership->user?->only(['id', 'name', 'email', 'is_active']),
                'role' => $membership->role,
                'is_active' => $membership->is_active,
            ]);
            $data['activity'] = $enterprise->auditLogs->take(25)->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'actor' => $log->user?->name ?? 'System',
                'created_at' => $log->created_at,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
            ]);
        }

        return $data;
    }

    private function auditSnapshot(Enterprise $enterprise): array
    {
        return $enterprise->only([
            'enterprise_number',
            'name',
            'trade_name',
            'registration_number',
            'business_category',
            'industry',
            'legal_status',
            'status',
            'jurisdiction_public_id',
            'official_email',
            'phone_number',
        ]);
    }

    private function notifyEnterpriseUsers(
        Enterprise $enterprise,
        string $eventType,
        string $message,
        array $roles = [],
    ): void {
        $userIds = $enterprise->users()
            ->where('is_active', true)
            ->when($roles !== [], fn ($query) => $query->whereIn('role', $roles))
            ->pluck('user_id')
            ->unique();

        foreach ($userIds as $userId) {
            EnterpriseNotification::create([
                'enterprise_id' => $enterprise->id,
                'user_id' => $userId,
                'event_type' => $eventType,
                'message' => $message,
            ]);
        }
    }

    private function spreadsheetSafe(?string $value): string
    {
        $value = (string) $value;
        return preg_match('/^[\s]*[=+\-@]/u', $value) ? "'" . $value : $value;
    }
}
