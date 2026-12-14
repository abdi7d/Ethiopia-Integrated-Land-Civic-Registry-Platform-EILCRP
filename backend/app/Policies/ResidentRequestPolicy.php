<?php

namespace App\Policies;

use App\Models\ResidentRequest;
use App\Models\User;

class ResidentRequestPolicy
{
    /**
     * Determine whether the user can view the resident request.
     * Only the property owner can view resident requests for their property.
     */
    public function view(User $user, ResidentRequest $residentRequest): bool
    {
        return $residentRequest->property->owner_user_id === $user->id;
    }

    /**
     * Determine whether the user can create a resident request.
     * Only the property owner can create resident requests for their property.
     */
    public function create(User $user): bool
    {
        return true; // Authorization checked in controller via property owner check
    }

    /**
     * Determine whether the user can delete the resident request.
     * Only the property owner can delete their own submitted requests.
     */
    public function delete(User $user, ResidentRequest $residentRequest): bool
    {
        return $residentRequest->property->owner_user_id === $user->id
            && $residentRequest->status === 'submitted';
    }

    /**
     * Determine whether the user can restore the resident request.
     */
    public function restore(User $user, ResidentRequest $residentRequest): bool
    {
        return false; // Resident requests should not be restored
    }

    /**
     * Determine whether the user can permanently delete the resident request.
     */
    public function forceDelete(User $user, ResidentRequest $residentRequest): bool
    {
        return false; // Resident requests should not be force deleted
    }
}
