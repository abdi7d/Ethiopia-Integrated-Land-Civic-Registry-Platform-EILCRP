<?php

namespace App\Policies;

use App\Models\DigitalIdentity;
use App\Models\User;

class DigitalIdentityPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function view(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $user->jurisdiction_id === $digitalIdentity->person->jurisdiction_id;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function update(User $user, DigitalIdentity $digitalIdentity): bool
    {
        // Digital IDs should not be updatable once issued
        return false;
    }

    public function delete(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return false; // Never delete, only revoke or expire
    }

    public function restore(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['super_admin']);
    }

    public function forceDelete(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return false;
    }

    public function revoke(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $digitalIdentity->person->jurisdiction_id &&
               $digitalIdentity->status === 'active';
    }

    public function verify(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $digitalIdentity->status === 'active';
    }

    public function preview(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $user->jurisdiction_id === $digitalIdentity->person->jurisdiction_id;
    }

    public function printCard(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $user->jurisdiction_id === $digitalIdentity->person->jurisdiction_id &&
               $digitalIdentity->status === 'active';
    }

    public function viewAuditTrail(User $user, DigitalIdentity $digitalIdentity): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $digitalIdentity->person->jurisdiction_id;
    }
}
