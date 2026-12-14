<?php

namespace App\Services;

use App\Models\Enterprise;
use App\Models\EnterpriseOrganizationalUnit;
use App\Models\EnterpriseUnitUser;
use App\Models\EnterpriseUser;
use App\Models\Jurisdiction;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class EnterpriseAccess
{
    public const ROLES = [
        'enterprise_administrator',
        'registration_officer',
        'verification_officer',
        'data_entry_officer',
        'report_officer',
        'auditor',
    ];

    private const PERMISSIONS = [
        'enterprise_administrator' => [
            'view_dashboard', 'view_records', 'register', 'edit', 'submit', 'manage_users',
            'manage_representatives', 'manage_documents', 'manage_properties',
            'view_reports', 'view_activity', 'manage_status', 'archive',
            'view_units', 'manage_units', 'view_assets', 'manage_assets',
            'view_asset_locations', 'manage_asset_locations', 'verify_assets',
        ],
        'registration_officer' => [
            'view_dashboard', 'view_records', 'register', 'edit', 'submit',
            'manage_representatives', 'manage_documents', 'manage_properties', 'view_activity',
            'view_units', 'view_assets',
        ],
        'verification_officer' => [
            'view_dashboard', 'view_records', 'verify', 'manage_documents',
            'view_reports', 'view_activity', 'view_units', 'view_assets',
            'view_asset_locations', 'verify_assets',
        ],
        'data_entry_officer' => [
            'view_dashboard', 'view_records', 'register', 'edit',
            'manage_representatives', 'manage_documents', 'manage_properties',
            'view_units', 'view_assets', 'manage_assets',
        ],
        'report_officer' => ['view_dashboard', 'view_records', 'view_reports', 'view_units', 'view_assets'],
        'auditor' => ['view_dashboard', 'view_records', 'view_reports', 'view_activity', 'view_units', 'view_assets'],
    ];

    public function isSuperadmin(User $user): bool
    {
        return $user->hasRole('superadmin');
    }

    public function query(User $user, string $permission): Builder
    {
        $query = Enterprise::query();

        if ($this->isSuperadmin($user)) {
            return $query;
        }

        $jurisdictionPublicIds = $this->accessibleJurisdictionPublicIds($user);
        $roles = $this->rolesFor($permission);

        if ($jurisdictionPublicIds === [] || $roles === []) {
            return $query->whereRaw('1 = 0');
        }

        return $query
            ->whereIn('jurisdiction_public_id', $jurisdictionPublicIds)
            ->whereHas('users', fn (Builder $membership) => $membership
                ->where('user_id', $user->id)
                ->where('is_active', true)
                ->whereIn('role', $roles));
    }

    public function allows(User $user, string $permission, ?Enterprise $enterprise = null): bool
    {
        if ($this->isSuperadmin($user)) {
            return true;
        }

        $roles = $this->rolesFor($permission);
        if ($roles === []) {
            return false;
        }

        if ($enterprise === null) {
            return $this->query($user, $permission)->exists();
        }

        return in_array($enterprise->jurisdiction_public_id, $this->accessibleJurisdictionPublicIds($user), true)
            && EnterpriseUser::query()
                ->where('enterprise_id', $enterprise->id)
                ->where('user_id', $user->id)
                ->where('is_active', true)
                ->whereIn('role', $roles)
                ->exists();
    }

    public function permissionsFor(User $user): array
    {
        $permissions = array_unique(array_merge(...array_values(self::PERMISSIONS)));
        $result = [];

        foreach ($permissions as $permission) {
            $result[$permission] = $this->allows($user, $permission);
        }

        foreach ([
            'view_units', 'manage_units', 'view_assets', 'manage_assets',
            'view_asset_locations', 'manage_asset_locations', 'verify_assets',
        ] as $permission) {
            $result[$permission] = $result[$permission] || $this->hasUnitPermission($user, $permission);
        }

        if ($this->isSuperadmin($user)) {
            $result['view_dashboard'] = true;
            $result['view_records'] = true;
            $result['register'] = true;
            $result['edit'] = true;
            $result['submit'] = true;
            $result['verify'] = true;
            $result['manage_users'] = true;
            $result['manage_representatives'] = true;
            $result['manage_documents'] = true;
            $result['manage_properties'] = true;
            $result['view_reports'] = true;
            $result['view_activity'] = true;
            $result['manage_status'] = true;
            $result['archive'] = true;
            $result['view_units'] = true;
            $result['manage_units'] = true;
            $result['view_assets'] = true;
            $result['manage_assets'] = true;
            $result['view_asset_locations'] = true;
            $result['manage_asset_locations'] = true;
            $result['verify_assets'] = true;
        }

        return $result;
    }

    public function permissionsForEnterprise(User $user, Enterprise $enterprise): array
    {
        $permissions = array_unique(array_merge(...array_values(self::PERMISSIONS)));
        $result = [];

        foreach ($permissions as $permission) {
            $result[$permission] = $this->allows($user, $permission, $enterprise);
        }

        foreach ([
            'view_units', 'manage_units', 'view_assets', 'manage_assets',
            'view_asset_locations', 'manage_asset_locations', 'verify_assets',
        ] as $permission) {
            $result[$permission] = $result[$permission]
                || $this->unitQuery($user, $enterprise, $permission)->exists();
        }

        return $result;
    }

    public function canRegisterAt(User $user, string $jurisdictionPublicId): bool
    {
        if ($this->isSuperadmin($user)) {
            return true;
        }

        return $this->registrationRoleAt($user, $jurisdictionPublicId) !== null;
    }

    public function registrationRoleAt(User $user, string $jurisdictionPublicId): ?string
    {
        if ($this->isSuperadmin($user)
            || !in_array($jurisdictionPublicId, $this->accessibleJurisdictionPublicIds($user), true)) {
            return null;
        }

        return EnterpriseUser::query()
                ->where('user_id', $user->id)
                ->where('is_active', true)
                ->whereIn('role', $this->rolesFor('register'))
                ->whereHas('enterprise', fn (Builder $enterprise) => $enterprise
                    ->where('jurisdiction_public_id', $jurisdictionPublicId))
                ->value('role');
    }

    public function accessibleJurisdictionPublicIdsFor(User $user): array
    {
        if ($this->isSuperadmin($user)) {
            return Jurisdiction::query()->published()->pluck('public_id')->all();
        }

        return $this->accessibleJurisdictionPublicIds($user);
    }

    public function canAssignRole(User $user, string $role): bool
    {
        if ($this->isSuperadmin($user)) {
            return in_array($role, self::ROLES, true);
        }

        if (!$this->allows($user, 'manage_users')) {
            return false;
        }

        return in_array($role, [
            'registration_officer',
            'data_entry_officer',
            'report_officer',
            'auditor',
        ], true);
    }

    public function canAssignRoleAtUnit(
        User $user,
        string $role,
        EnterpriseOrganizationalUnit $unit
    ): bool {
        if ($this->isSuperadmin($user)) {
            return in_array($role, self::ROLES, true);
        }

        if (!$this->allowsUnit($user, 'manage_users', $unit)) {
            return false;
        }

        return in_array($role, [
            'registration_officer',
            'data_entry_officer',
            'report_officer',
            'auditor',
        ], true);
    }

    public function unitQuery(User $user, Enterprise $enterprise, string $permission): Builder
    {
        $query = EnterpriseOrganizationalUnit::query()
            ->where('enterprise_id', $enterprise->id);

        if ($this->isSuperadmin($user)) {
            return $query;
        }

        $accessibleJurisdictions = $this->accessibleJurisdictionPublicIds($user);
        if ($accessibleJurisdictions === []) {
            return $query->whereRaw('1 = 0');
        }

        if ($this->allows($user, $permission, $enterprise)) {
            $visibleIds = (clone $query)->get()
                ->filter(fn (EnterpriseOrganizationalUnit $unit): bool => array_intersect(
                    $accessibleJurisdictions,
                    $this->jurisdictionPublicIdsForUnit($unit)
                ) !== [])
                ->modelKeys();

            return $query->whereIn('id', $visibleIds);
        }

        $roles = $this->rolesFor($permission);
        if ($roles === []) {
            return $query->whereRaw('1 = 0');
        }

        $assignedUnitIds = EnterpriseUnitUser::query()
            ->where('is_active', true)
            ->where('user_id', $user->id)
            ->whereIn('role', $roles)
            ->whereHas('organizationalUnit', fn (Builder $unit) => $unit
                ->where('enterprise_id', $enterprise->id))
            ->pluck('organizational_unit_id')
            ->all();

        $unitIds = $this->descendantUnitIds($enterprise, $assignedUnitIds);
        $visibleIds = EnterpriseOrganizationalUnit::query()
            ->where('enterprise_id', $enterprise->id)
            ->whereIn('id', $unitIds)
            ->get()
            ->filter(fn (EnterpriseOrganizationalUnit $unit): bool => array_intersect(
                $accessibleJurisdictions,
                $this->jurisdictionPublicIdsForUnit($unit)
            ) !== [])
            ->modelKeys();

        return $query->whereIn('id', $visibleIds);
    }

    public function allowsUnit(User $user, string $permission, EnterpriseOrganizationalUnit $unit): bool
    {
        if ($this->isSuperadmin($user)) {
            return true;
        }

        $enterprise = $unit->enterprise;
        if (!$enterprise) {
            return false;
        }

        if (array_intersect(
            $this->accessibleJurisdictionPublicIds($user),
            $this->jurisdictionPublicIdsForUnit($unit)
        ) === []) {
            return false;
        }

        if ($this->allows($user, $permission, $enterprise)) {
            return true;
        }

        return $this->unitQuery($user, $enterprise, $permission)
            ->whereKey($unit->getKey())
            ->exists();
    }

    public function hasPermissionForEnterprise(User $user, Enterprise $enterprise, string $permission): bool
    {
        return $this->allows($user, $permission, $enterprise)
            || $this->unitQuery($user, $enterprise, $permission)->exists();
    }

    /**
     * @param array<int, int|string> $unitIds
     * @return array<int, int>
     */
    private function descendantUnitIds(Enterprise $enterprise, array $unitIds): array
    {
        $allIds = array_values(array_unique(array_map('intval', $unitIds)));
        $frontier = $allIds;

        while ($frontier !== []) {
            $children = EnterpriseOrganizationalUnit::query()
                ->where('enterprise_id', $enterprise->id)
                ->whereIn('parent_id', $frontier)
                ->pluck('id')
                ->map(fn ($id): int => (int) $id)
                ->all();
            $frontier = array_values(array_diff($children, $allIds));
            $allIds = array_merge($allIds, $frontier);
        }

        return $allIds;
    }

    /**
     * @return array<int, string>
     */
    public function jurisdictionPublicIdsForUnit(EnterpriseOrganizationalUnit $unit): array
    {
        $jurisdictions = [];
        $cursor = $unit;

        while ($cursor) {
            if ($cursor->jurisdiction_public_id) {
                $jurisdictions[] = (string) $cursor->jurisdiction_public_id;
            }
            $jurisdictions = array_merge(
                $jurisdictions,
                $cursor->servedJurisdictions()->pluck('jurisdictions.public_id')->all()
            );
            $cursor = $cursor->parent;
        }

        return array_values(array_unique($jurisdictions));
    }

    public function hasUnitPermission(User $user, string $permission): bool
    {
        if ($this->isSuperadmin($user)) {
            return true;
        }

        return EnterpriseUnitUser::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->with('organizationalUnit.enterprise')
            ->get()
            ->contains(function (EnterpriseUnitUser $membership) use ($user, $permission): bool {
                $unit = $membership->organizationalUnit;
                $enterprise = $unit?->enterprise;

                return $unit !== null
                    && $enterprise !== null
                    && $this->unitQuery($user, $enterprise, $permission)
                        ->whereKey($unit->getKey())
                        ->exists();
            });
    }

    private function rolesFor(string $permission): array
    {
        return array_keys(array_filter(
            self::PERMISSIONS,
            fn (array $permissions) => in_array($permission, $permissions, true)
        ));
    }

    private function accessibleJurisdictionPublicIds(User $user): array
    {
        $ids = $user->accessibleJurisdictionIds();

        if ($ids === null || $ids === []) {
            return [];
        }

        return Jurisdiction::withoutGlobalScopes()
            ->whereIn('id', $ids)
            ->pluck('public_id')
            ->all();
    }
}
