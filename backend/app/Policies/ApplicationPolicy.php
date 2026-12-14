<?php

namespace App\Policies;

use App\Models\Application;
use App\Models\User;

class ApplicationPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(['admin', 'super_admin', 'officer', 'citizen']);
    }

    public function view(User $user, Application $application): bool
    {
        // Citizens can only view their own applications
        if ($user->hasRole('citizen')) {
            return $application->user_id === $user->id;
        }

        // Admin staff can view all applications in their jurisdiction
        return $user->hasRole(['admin', 'super_admin', 'officer']) &&
               $user->jurisdiction_id === $application->jurisdiction_id;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(['citizen']);
    }

    public function update(User $user, Application $application): bool
    {
        // Citizen can only update their own applications if awaiting_citizen
        if ($user->hasRole('citizen')) {
            return $application->user_id === $user->id &&
                   $application->current_step_status === 'awaiting_citizen';
        }

        // Officers cannot update applications, only transition them
        return false;
    }

    public function delete(User $user, Application $application): bool
    {
        return false; // Never delete applications
    }

    public function restore(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin']);
    }

    public function forceDelete(User $user, Application $application): bool
    {
        return false;
    }

    public function assign(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $application->jurisdiction_id &&
               in_array($application->status, ['submitted', 'reopened']);
    }

    public function transition(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin', 'officer']) &&
               $user->jurisdiction_id === $application->jurisdiction_id &&
               !in_array($application->status, ['approved', 'rejected']);
    }

    public function reviewDocument(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin', 'officer']) &&
               $user->jurisdiction_id === $application->jurisdiction_id &&
               in_array($application->status, ['under_review', 'pending_documents']);
    }

    public function addNote(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin', 'officer']) &&
               $user->jurisdiction_id === $application->jurisdiction_id;
    }

    public function approve(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $application->jurisdiction_id &&
               $application->status === 'under_review';
    }

    public function reject(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $application->jurisdiction_id &&
               !in_array($application->status, ['approved', 'rejected', 'completed']);
    }

    public function requestMoreInfo(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin', 'officer']) &&
               $user->jurisdiction_id === $application->jurisdiction_id &&
               in_array($application->status, ['under_review', 'pending_documents']);
    }

    public function viewAuditTrail(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin', 'admin']) &&
               $user->jurisdiction_id === $application->jurisdiction_id;
    }

    public function viewSensitiveData(User $user, Application $application): bool
    {
        return $user->hasRole(['super_admin']) ||
               ($user->hasRole(['admin', 'officer']) &&
                $user->jurisdiction_id === $application->jurisdiction_id);
    }
}
