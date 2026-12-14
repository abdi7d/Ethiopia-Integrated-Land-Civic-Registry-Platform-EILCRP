<?php

namespace App\Policies;

use App\Models\ResidencyRecord;
use App\Models\User;

class ResidencyPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function view(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $user->jurisdiction_id === $residency->property->jurisdiction_id;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function update(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['super_admin']) ||
               ($user->hasRole(['admin', 'officer']) && 
                $user->jurisdiction_id === $residency->property->jurisdiction_id &&
                in_array($residency->status, ['active', 'pending']));
    }

    public function delete(User $user, ResidencyRecord $residency): bool
    {
        return false; // Never delete, only mark ended_at
    }

    public function restore(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['super_admin']);
    }

    public function forceDelete(User $user, ResidencyRecord $residency): bool
    {
        return false;
    }

    public function approve(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $residency->property->jurisdiction_id &&
               $residency->status === 'pending';
    }

    public function reject(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $residency->property->jurisdiction_id &&
               $residency->status === 'pending';
    }

    public function transfer(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $residency->property->jurisdiction_id &&
               $residency->status === 'active';
    }

    public function viewAuditTrail(User $user, ResidencyRecord $residency): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $residency->property->jurisdiction_id;
    }
}
