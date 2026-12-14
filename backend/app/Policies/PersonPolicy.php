<?php

namespace App\Policies;

use App\Models\Person;
use App\Models\User;

class PersonPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function view(User $user, Person $person): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']) || 
               $user->id === $person->user_id;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer']);
    }

    public function update(User $user, Person $person): bool
    {
        return $user->hasRole(['super_admin']) || 
               ($user->hasRole(['admin', 'officer']) && $user->jurisdiction_id === $person->jurisdiction_id);
    }

    public function delete(User $user, Person $person): bool
    {
        return false;
    }

    public function restore(User $user, Person $person): bool
    {
        return $user->hasRole(['super_admin']);
    }

    public function forceDelete(User $user, Person $person): bool
    {
        return false;
    }

    public function viewAuditTrail(User $user, Person $person): bool
    {
        return $user->hasRole(['super_admin', 'admin']) && 
               $user->jurisdiction_id === $person->jurisdiction_id;
    }
}
