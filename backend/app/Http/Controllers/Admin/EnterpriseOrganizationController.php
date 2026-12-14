<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Enterprise;
use App\Models\EnterpriseOrganizationalUnit;
use App\Models\EnterprisePropertyAssociation;
use App\Models\EnterpriseUnitUser;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\Road;
use App\Models\User;
use App\Services\EnterpriseAccess;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class EnterpriseOrganizationController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly EnterpriseAccess $access) {}

    public function assignedUnits(Request $request): JsonResponse
    {
        $units = [];
        foreach (Enterprise::query()->orderBy('name')->get() as $enterprise) {
            if (!$this->canViewUnits($request->user(), $enterprise)) {
                continue;
            }

            foreach ($this->access->unitQuery($request->user(), $enterprise, 'view_units')
                ->with(['parent:id,name,unit_code', 'jurisdiction:id,public_id,name,type,full_path'])
                ->orderBy('unit_code')
                ->get() as $unit) {
                $units[] = [
                    ...$this->serializeUnit($unit, $request->user()),
                    'enterprise_name' => $enterprise->name,
                    'enterprise_number' => $enterprise->enterprise_number,
                ];
            }
        }

        return $this->sendResponse($units);
    }

    public function index(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        abort_unless($this->canViewUnits($request->user(), $record), 403);

        $units = $this->access->unitQuery($request->user(), $record, 'view_units')
            ->with([
                'parent:id,name,unit_code',
                'jurisdiction:id,public_id,name,type,full_path',
                'road:id,name,road_type,code',
                'managerUser:id,name',
                'managerPerson:id,first_name,middle_name,last_name',
                'servedJurisdictions:id,public_id,name,type',
            ])
            ->orderBy('unit_code')
            ->get()
            ->map(fn (EnterpriseOrganizationalUnit $unit): array => $this->serializeUnit($unit, $request->user()));

        return $this->sendResponse($units);
    }

    public function store(Request $request, int $enterprise): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $data = $this->validatedUnit($request);
        $parent = isset($data['parent_id'])
            ? $this->access->unitQuery($request->user(), $record, 'manage_units')->findOrFail($data['parent_id'])
            : null;
        $this->validateParentUnit($parent, $data['unit_type']);

        abort_unless(
            $parent
                ? $this->access->allowsUnit($request->user(), 'manage_units', $parent)
                : $this->access->allows($request->user(), 'manage_units', $record),
            403
        );
        if (empty($data['jurisdiction_public_id']) && in_array($data['unit_type'], ['department', 'division'], true)) {
            $data['jurisdiction_public_id'] = $parent?->jurisdiction_public_id
                ?? $record->jurisdiction_public_id;
        }
        $this->validateLocation($data, $request->user());

        $unit = DB::transaction(function () use ($record, $data): EnterpriseOrganizationalUnit {
            $servedJurisdictions = $data['served_jurisdiction_public_ids'] ?? [];
            unset($data['served_jurisdiction_public_ids']);
            $unit = $record->organizationalUnits()->create($data);
            $this->syncServedJurisdictions($unit, $servedJurisdictions, $unit->jurisdiction_public_id);
            AuditLog::record('enterprise.unit.created', $unit, null, $this->auditValues($unit));

            return $unit;
        });

        return $this->sendResponse(
            $this->serializeUnit($unit->load(['parent', 'jurisdiction', 'road', 'servedJurisdictions']), $request->user()),
            'Organizational unit created',
            201
        );
    }

    public function show(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'view_units');

        return $this->sendResponse($this->serializeUnit(
            $organizationalUnit->load([
                'parent:id,name,unit_code',
                'jurisdiction:id,public_id,name,type,full_path',
                'road:id,name,road_type,code',
                'managerUser:id,name',
                'managerPerson:id,first_name,middle_name,last_name',
                'servedJurisdictions:id,public_id,name,type',
            ]),
            $request->user(),
            true
        ));
    }

    public function update(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_units');
        $data = $this->validatedUnit($request, $organizationalUnit);

        if (array_key_exists('parent_id', $data) && $data['parent_id'] !== null) {
            $parent = $this->access->unitQuery($request->user(), $record, 'manage_units')
                ->whereKey($data['parent_id'])
                ->firstOrFail();
            $this->validateParentUnit($parent, $data['unit_type'] ?? $organizationalUnit->unit_type);
            abort_if(
                (int) $parent->getKey() === (int) $organizationalUnit->getKey()
                    || $this->descendantIds($organizationalUnit)->contains((int) $parent->getKey()),
                422,
                'An organizational unit cannot be moved under itself or one of its descendants.'
            );
        }
        abort_if(
            ($data['unit_type'] ?? $organizationalUnit->unit_type) === 'head_office'
                && (array_key_exists('parent_id', $data) ? $data['parent_id'] !== null : $organizationalUnit->parent_id !== null),
            422,
            'A head office must be a root organizational unit.'
        );

        $locationData = array_replace(
            $organizationalUnit->only(['unit_type', 'parent_id', 'jurisdiction_public_id', 'road_id', 'latitude', 'longitude']),
            $data
        );
        if (
            empty($locationData['jurisdiction_public_id'])
            && in_array($locationData['unit_type'], ['department', 'division'], true)
        ) {
            $parentId = $locationData['parent_id'];
            $parentJurisdiction = $parentId
                ? EnterpriseOrganizationalUnit::query()->whereKey($parentId)->value('jurisdiction_public_id')
                : null;
            $locationData['jurisdiction_public_id'] = $parentJurisdiction ?? $record->jurisdiction_public_id;
            $data['jurisdiction_public_id'] = $locationData['jurisdiction_public_id'];
        }
        $this->validateLocation($locationData, $request->user());
        $oldValues = $this->auditValues($organizationalUnit);
        DB::transaction(function () use ($organizationalUnit, $data): void {
            $servedJurisdictions = $data['served_jurisdiction_public_ids'] ?? null;
            unset($data['served_jurisdiction_public_ids']);
            $organizationalUnit->fill($data);
            $organizationalUnit->save();
            if ($servedJurisdictions !== null || array_key_exists('jurisdiction_public_id', $data)) {
                $this->syncServedJurisdictions(
                    $organizationalUnit,
                    $servedJurisdictions ?? $organizationalUnit->servedJurisdictions()->pluck('jurisdictions.public_id')->all(),
                    $organizationalUnit->jurisdiction_public_id
                );
            }
        });
        AuditLog::record('enterprise.unit.updated', $organizationalUnit, $oldValues, $this->auditValues($organizationalUnit));

        return $this->sendResponse(
            $this->serializeUnit($organizationalUnit->load(['parent', 'jurisdiction', 'road', 'servedJurisdictions']), $request->user()),
            'Organizational unit updated'
        );
    }

    public function close(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_units');
        abort_if(
            $organizationalUnit->children()->where('status', 'active')->exists(),
            422,
            'Close active child units before closing this unit.'
        );

        $organizationalUnit->update([
            'status' => 'closed',
            'effective_to' => $organizationalUnit->effective_to ?? now()->toDateString(),
        ]);
        AuditLog::record('enterprise.unit.closed', $organizationalUnit, null, $this->auditValues($organizationalUnit));

        return $this->sendResponse(null, 'Organizational unit closed');
    }

    public function properties(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'view_units');
        $associations = $organizationalUnit->propertyAssociations()
            ->with(['property:id,full_code,property_number,status,jurisdiction_public_id,road_id,latitude,longitude,verified_at', 'property.jurisdiction:id,public_id,name', 'property.road:id,name,road_type,code'])
            ->latest()
            ->get();

        return $this->sendResponse($associations);
    }

    public function propertySearch(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_properties');
        $search = trim((string) $request->query('search', ''));
        if (mb_strlen($search) < 2) {
            return $this->sendResponse([]);
        }

        $jurisdictions = $this->unitJurisdictionPublicIds($organizationalUnit);
        $properties = Property::query()
            ->whereIn('jurisdiction_public_id', $jurisdictions)
            ->where('full_code', 'like', '%' . addcslashes($search, '\\%_') . '%')
            ->with(['jurisdiction:id,public_id,name', 'road:id,name'])
            ->limit(20)
            ->get(['id', 'full_code', 'property_number', 'status', 'jurisdiction_public_id', 'road_id', 'latitude', 'longitude', 'verified_at'])
            ->map(fn (Property $property): array => [
                'id' => $property->id,
                'full_code' => $property->full_code,
                'property_number' => $property->property_number,
                'status' => $property->status?->value ?? $property->status,
                'jurisdiction' => $property->jurisdiction?->name,
                'road' => $property->road?->name,
                'latitude' => $property->latitude,
                'longitude' => $property->longitude,
            ]);

        return $this->sendResponse($properties);
    }

    public function roads(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'view_units');
        $roads = Road::query()
            ->whereIn('jurisdiction_public_id', $this->unitJurisdictionPublicIds($organizationalUnit))
            ->where('is_active', true)
            ->orderBy('name')
            ->limit(200)
            ->get(['id', 'name', 'code', 'road_type', 'jurisdiction_public_id']);

        return $this->sendResponse($roads);
    }

    public function attachProperty(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_properties');
        $data = $request->validate([
            'property_id' => ['required', 'integer', 'exists:properties,id'],
            'relationship_type' => ['required', Rule::in(['ownership', 'lease', 'occupancy', 'other'])],
            'legal_reference' => ['nullable', 'string', 'max:255'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $property = Property::query()->findOrFail($data['property_id']);
        abort_unless($this->propertyInUnitJurisdictions($property, $organizationalUnit), 422, 'The property must be in a jurisdiction assigned to this unit.');
        abort_unless(
            $this->access->isSuperadmin($request->user())
                || in_array($property->jurisdiction_public_id, $request->user()->accessibleJurisdictionIds() ?? [], true),
            403
        );
        abort_if(
            $organizationalUnit->propertyAssociations()
                ->where('property_id', $property->id)
                ->where('relationship_type', $data['relationship_type'])
                ->where('status', 'active')
                ->exists(),
            422,
            'This active property relationship already exists for the unit.'
        );

        $association = DB::transaction(function () use ($organizationalUnit, $property, $data, $request) {
            $association = $organizationalUnit->propertyAssociations()->create([
                ...$data,
                'enterprise_id' => $organizationalUnit->enterprise_id,
                'recorded_by' => $request->user()->id,
                'status' => 'active',
            ]);
            AuditLog::record('enterprise.unit.property.associated', $organizationalUnit, null, [
                'association_id' => $association->id,
                'property_id' => $property->id,
                'relationship_type' => $data['relationship_type'],
            ]);

            return $association;
        });

        return $this->sendResponse(
            $association->load(['property:id,full_code,property_number,status,jurisdiction_public_id,road_id,latitude,longitude']),
            'Property association added',
            201
        );
    }

    public function endPropertyAssociation(Request $request, int $enterprise, int $unit, int $association): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_properties');
        $propertyAssociation = $organizationalUnit->propertyAssociations()->findOrFail($association);
        abort_if($propertyAssociation->status !== 'active', 422, 'Only active property relationships can be ended.');

        $before = [
            'status' => $propertyAssociation->status,
            'ends_at' => $propertyAssociation->ends_at,
        ];
        $propertyAssociation->update([
            'status' => 'ended',
            'ends_at' => $propertyAssociation->ends_at ?? now()->toDateString(),
        ]);
        AuditLog::record('enterprise.unit.property.ended', $organizationalUnit, $before, [
            'association_id' => $propertyAssociation->id,
            'property_id' => $propertyAssociation->property_id,
            'status' => $propertyAssociation->status,
            'ends_at' => $propertyAssociation->ends_at,
        ]);

        return $this->sendResponse(null, 'Property relationship ended');
    }

    public function users(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'view_units');
        $members = $organizationalUnit->users()
            ->with(['user:id,name,email,is_active', 'assignedBy:id,name'])
            ->orderBy('created_at')
            ->get();
        $userJurisdictions = $this->unitJurisdictionPublicIds($organizationalUnit);
        $jurisdictionFrontier = Jurisdiction::query()
            ->whereIn('public_id', $userJurisdictions)
            ->pluck('id')
            ->map(fn ($id): int => (int) $id)
            ->all();
        $assignableJurisdictionIds = $jurisdictionFrontier;
        while ($jurisdictionFrontier !== []) {
            $parents = Jurisdiction::withoutGlobalScopes()
                ->whereIn('id', $jurisdictionFrontier)
                ->whereNotNull('parent_id')
                ->pluck('parent_id')
                ->map(fn ($id): int => (int) $id)
                ->all();
            $jurisdictionFrontier = array_values(array_diff($parents, $assignableJurisdictionIds));
            $assignableJurisdictionIds = array_merge($assignableJurisdictionIds, $jurisdictionFrontier);
        }
        $assignedUserIds = $organizationalUnit->users()->pluck('user_id');
        $availableUsers = User::query()
            ->where('is_active', true)
            ->whereIn('jurisdiction_id', $assignableJurisdictionIds)
            ->whereNotIn('id', $assignedUserIds)
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        return $this->sendResponse([
            'members' => $members,
            'available_users' => $availableUsers,
            'assignable_roles' => collect(EnterpriseAccess::ROLES)
                ->filter(fn (string $role): bool => $this->access->canAssignRoleAtUnit($request->user(), $role, $organizationalUnit))
                ->values(),
        ]);
    }

    public function assignUser(Request $request, int $enterprise, int $unit): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_users');
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role' => ['required', Rule::in(EnterpriseAccess::ROLES)],
        ]);
        abort_unless($this->access->canAssignRoleAtUnit($request->user(), $data['role'], $organizationalUnit), 403);

        $targetUser = User::query()->whereKey($data['user_id'])->where('is_active', true)->firstOrFail();
        $jurisdictionIds = Jurisdiction::query()
            ->whereIn('public_id', $this->unitJurisdictionPublicIds($organizationalUnit))
            ->pluck('id')
            ->map(fn ($id): int => (int) $id)
            ->all();
        $targetJurisdictions = $targetUser->accessibleJurisdictionIds();
        abort_unless(
            $this->access->isSuperadmin($request->user())
                || ($targetJurisdictions !== null && array_intersect($targetJurisdictions, $jurisdictionIds) !== []),
            403,
            'The user must be assigned to the unit jurisdiction before being added.'
        );

        $membership = EnterpriseUnitUser::updateOrCreate(
            [
                'organizational_unit_id' => $organizationalUnit->id,
                'user_id' => $targetUser->id,
            ],
            [
                'role' => $data['role'],
                'is_active' => true,
                'assigned_by' => $request->user()->id,
            ]
        );
        AuditLog::record('enterprise.unit.user.assigned', $organizationalUnit, null, [
            'membership_id' => $membership->id,
            'user_id' => $targetUser->id,
            'role' => $membership->role,
        ]);

        return $this->sendResponse($membership->load('user:id,name,email'), 'Unit user assigned', 201);
    }

    public function deactivateUser(Request $request, int $enterprise, int $unit, int $membership): JsonResponse
    {
        $record = $this->enterprise($request, $enterprise);
        $organizationalUnit = $this->unit($request, $record, $unit, 'manage_users');
        $member = $organizationalUnit->users()->with('user')->findOrFail($membership);
        abort_if($member->user_id === $request->user()->id, 422, 'You cannot deactivate your own unit access.');

        $member->update(['is_active' => false]);
        AuditLog::record('enterprise.unit.user.deactivated', $organizationalUnit, null, [
            'membership_id' => $member->id,
            'user_id' => $member->user_id,
        ]);

        return $this->sendResponse(null, 'Unit access deactivated');
    }

    private function enterprise(Request $request, int $id): Enterprise
    {
        $enterprise = Enterprise::query()->findOrFail($id);
        $hasUnitAccess = collect(['view_units', 'manage_units', 'view_assets', 'manage_assets'])
            ->contains(fn (string $permission): bool => $this->access->hasPermissionForEnterprise(
                $request->user(),
                $enterprise,
                $permission
            ));

        abort_unless(
            $this->access->allows($request->user(), 'view_records', $enterprise)
                || $hasUnitAccess,
            403
        );

        return $enterprise;
    }

    private function canViewUnits(User $user, Enterprise $enterprise): bool
    {
        return $this->access->allows($user, 'view_units', $enterprise)
            || $this->access->unitQuery($user, $enterprise, 'view_units')->exists();
    }

    private function unit(Request $request, Enterprise $enterprise, int $id, string $permission): EnterpriseOrganizationalUnit
    {
        $unit = $this->access->unitQuery($request->user(), $enterprise, $permission)
            ->whereKey($id)
            ->firstOrFail();
        abort_unless($this->access->allowsUnit($request->user(), $permission, $unit), 403);

        return $unit;
    }

    private function validatedUnit(Request $request, ?EnterpriseOrganizationalUnit $unit = null): array
    {
        $enterpriseId = $unit?->enterprise_id ?? (int) $request->route('enterprise');
        $uniqueCode = Rule::unique('enterprise_organizational_units', 'unit_code')
            ->where('enterprise_id', $enterpriseId);
        if ($unit) {
            $uniqueCode->ignore($unit->id);
        }

        $validated = $request->validate([
            'parent_id' => ['sometimes', 'nullable', 'integer', Rule::exists('enterprise_organizational_units', 'id')->where('enterprise_id', $enterpriseId)],
            'unit_code' => [
                'sometimes',
                'required',
                'string',
                'max:80',
                $uniqueCode,
            ],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'unit_type' => ['sometimes', 'required', Rule::in(EnterpriseOrganizationalUnit::TYPES)],
            'status' => ['sometimes', 'required', Rule::in(EnterpriseOrganizationalUnit::STATUSES)],
            'description' => ['nullable', 'string', 'max:5000'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'manager_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'manager_person_id' => ['nullable', 'integer', 'exists:persons,id'],
            'jurisdiction_public_id' => ['sometimes', 'nullable', 'string', 'exists:jurisdictions,public_id'],
            'road_id' => ['nullable', 'integer', 'exists:roads,id'],
            'specific_address' => ['nullable', 'string', 'max:2000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'effective_from' => ['nullable', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'served_jurisdiction_public_ids' => ['sometimes', 'array', 'max:50'],
            'served_jurisdiction_public_ids.*' => ['string', 'distinct', 'exists:jurisdictions,public_id'],
        ]);

        return $validated;
    }

    private function validateLocation(array $data, User $user): void
    {
        $jurisdictionId = $data['jurisdiction_public_id'] ?? null;
        if (!in_array($data['unit_type'] ?? '', ['department', 'division'], true)) {
            abort_if($jurisdictionId === null, 422, 'Branches and physical facilities require a primary jurisdiction.');
        }
        if (isset($data['jurisdiction_public_id'])) {
            $jurisdiction = Jurisdiction::query()
                ->published()
                ->where('public_id', $data['jurisdiction_public_id'])
                ->firstOrFail();
            abort_unless(
                $this->access->isSuperadmin($user)
                    || in_array($jurisdiction->public_id, $this->access->accessibleJurisdictionPublicIdsFor($user), true),
                403
            );
        }

        if (isset($data['road_id'])) {
            $road = Road::query()->whereKey($data['road_id'])->firstOrFail();
            abort_unless(
                $jurisdictionId !== null && $road->jurisdiction_public_id === $jurisdictionId,
                422,
                'The selected road must belong to the unit jurisdiction.'
            );
        }

        if (isset($data['served_jurisdiction_public_ids'])) {
            $served = Jurisdiction::query()
                ->published()
                ->whereIn('public_id', $data['served_jurisdiction_public_ids'])
                ->pluck('public_id')
                ->all();
            abort_unless(count($served) === count($data['served_jurisdiction_public_ids']), 422, 'Every served jurisdiction must be published.');
            abort_unless(
                $this->access->isSuperadmin($user)
                    || array_diff($served, $this->access->accessibleJurisdictionPublicIdsFor($user)) === [],
                403
            );
        }

        abort_if(
            isset($data['latitude']) xor isset($data['longitude']),
            422,
            'Latitude and longitude must be provided together.'
        );
    }

    private function validateParentUnit(?EnterpriseOrganizationalUnit $parent, string $unitType): void
    {
        abort_if(
            $unitType === 'head_office' && $parent !== null,
            422,
            'A head office must be a root organizational unit.'
        );
        abort_if(
            $parent !== null && $parent->status !== 'active',
            422,
            'A new organizational unit must be placed under an active parent.'
        );
    }

    /**
     * @param array<int, string> $servedJurisdictions
     */
    private function syncServedJurisdictions(
        EnterpriseOrganizationalUnit $unit,
        array $servedJurisdictions,
        ?string $primaryJurisdiction
    ): void {
        $jurisdictions = array_values(array_unique(array_filter([
            ...$servedJurisdictions,
            $primaryJurisdiction,
        ])));
        $pivot = [];
        foreach ($jurisdictions as $jurisdictionPublicId) {
            $pivot[$jurisdictionPublicId] = ['is_primary' => $jurisdictionPublicId === $primaryJurisdiction];
        }
        $unit->servedJurisdictions()->sync($pivot);
    }

    private function propertyInUnitJurisdictions(Property $property, EnterpriseOrganizationalUnit $unit): bool
    {
        return in_array($property->jurisdiction_public_id, $this->unitJurisdictionPublicIds($unit), true);
    }

    /**
     * @return array<int, string>
     */
    private function unitJurisdictionPublicIds(EnterpriseOrganizationalUnit $unit): array
    {
        return $this->access->jurisdictionPublicIdsForUnit($unit);
    }

    private function descendantIds(EnterpriseOrganizationalUnit $unit): \Illuminate\Support\Collection
    {
        $all = collect();
        $frontier = collect([$unit->id]);
        while ($frontier->isNotEmpty()) {
            $children = EnterpriseOrganizationalUnit::query()
                ->where('enterprise_id', $unit->enterprise_id)
                ->whereIn('parent_id', $frontier)
                ->pluck('id');
            $frontier = $children->diff($all);
            $all = $all->merge($frontier);
        }

        return $all;
    }

    private function serializeUnit(
        EnterpriseOrganizationalUnit $unit,
        User $user,
        bool $detailed = false
    ): array {
        $data = [
            'id' => $unit->id,
            'public_id' => $unit->public_id,
            'enterprise_id' => $unit->enterprise_id,
            'parent_id' => $unit->parent_id,
            'unit_code' => $unit->unit_code,
            'name' => $unit->name,
            'unit_type' => $unit->unit_type,
            'status' => $unit->status,
            'description' => $unit->description,
            'email' => $unit->email,
            'phone' => $unit->phone,
            'jurisdiction_public_id' => $unit->jurisdiction_public_id,
            'jurisdiction' => $unit->jurisdiction ? [
                'public_id' => $unit->jurisdiction->public_id,
                'name' => $unit->jurisdiction->name,
                'type' => $unit->jurisdiction->type,
                'full_path' => $unit->jurisdiction->full_path,
            ] : null,
            'road' => $unit->road ? [
                'id' => $unit->road->id,
                'name' => $unit->road->name,
                'road_type' => $unit->road->road_type,
                'code' => $unit->road->code,
            ] : null,
            'specific_address' => $unit->specific_address,
            'latitude' => $unit->latitude,
            'longitude' => $unit->longitude,
            'effective_from' => $unit->effective_from?->toDateString(),
            'effective_to' => $unit->effective_to?->toDateString(),
            'parent' => $unit->parent ? [
                'id' => $unit->parent->id,
                'name' => $unit->parent->name,
                'unit_code' => $unit->parent->unit_code,
            ] : null,
            'served_jurisdictions' => $unit->servedJurisdictions->map(fn (Jurisdiction $jurisdiction): array => [
                'public_id' => $jurisdiction->public_id,
                'name' => $jurisdiction->name,
                'type' => $jurisdiction->type,
                'is_primary' => (bool) $jurisdiction->pivot->is_primary,
            ])->values(),
            'permissions' => [
                'manage_units' => $this->access->allowsUnit($user, 'manage_units', $unit),
                'manage_users' => $this->access->allowsUnit($user, 'manage_users', $unit),
                'manage_properties' => $this->access->allowsUnit($user, 'manage_properties', $unit),
                'view_activity' => $this->access->allowsUnit($user, 'view_activity', $unit),
                'view_assets' => $this->access->allowsUnit($user, 'view_assets', $unit),
                'manage_assets' => $this->access->allowsUnit($user, 'manage_assets', $unit),
                'view_asset_locations' => $this->access->allowsUnit($user, 'view_asset_locations', $unit),
                'manage_asset_locations' => $this->access->allowsUnit($user, 'manage_asset_locations', $unit),
                'verify_assets' => $this->access->allowsUnit($user, 'verify_assets', $unit),
            ],
            'created_at' => $unit->created_at,
            'updated_at' => $unit->updated_at,
        ];

        if ($detailed) {
            $data['manager_user'] = $unit->managerUser ? [
                'id' => $unit->managerUser->id,
                'name' => $unit->managerUser->name,
            ] : null;
            $data['manager_person'] = $unit->managerPerson ? [
                'id' => $unit->managerPerson->id,
                'name' => $unit->managerPerson->full_name,
            ] : null;
            $data['children_count'] = $unit->children()->count();
            $data['properties_count'] = $unit->propertyAssociations()->where('status', 'active')->count();
            $data['assets_count'] = $unit->assets()->count();
        }

        return $data;
    }

    private function auditValues(EnterpriseOrganizationalUnit $unit): array
    {
        return $unit->only([
            'enterprise_id',
            'parent_id',
            'unit_code',
            'name',
            'unit_type',
            'status',
            'jurisdiction_public_id',
            'road_id',
            'specific_address',
            'effective_from',
            'effective_to',
        ]) + [
            'coordinates_recorded' => $unit->latitude !== null && $unit->longitude !== null,
        ];
    }
}
