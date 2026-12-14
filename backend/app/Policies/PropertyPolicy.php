<?php

namespace App\Policies;

use App\Models\Property;
use App\Models\User;

class PropertyPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function view(User $user, Property $property): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $user->jurisdiction_id === $property->jurisdiction_id;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function update(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin']) ||
               ($user->hasRole(['admin', 'officer']) &&
                $user->jurisdiction_id === $property->jurisdiction_id &&
                in_array($property->status, ['active', 'pending']));
    }

    public function delete(User $user, Property $property): bool
    {
        return false; // Never delete, only mark archived
    }

    public function restore(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin']);
    }

    public function forceDelete(User $user, Property $property): bool
    {
        return false;
    }

    public function manageOwners(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $property->jurisdiction_id;
    }

    public function manageResidents(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $property->jurisdiction_id;
    }

    public function viewAuditTrail(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $property->jurisdiction_id;
    }

    public function generateQrCode(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $property->jurisdiction_id;
    }

    public function transferOwnership(User $user, Property $property): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $property->jurisdiction_id &&
               $property->status === 'active';
    }
}
