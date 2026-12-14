<?php

namespace App\Actions\Application;

use App\Exceptions\InvalidStatusTransitionException;
use App\Models\Application;
use App\Models\ApplicationStep;
use App\Models\Event;
use App\Models\StatusHistory;
use App\Services\TransactionalService;
use Illuminate\Support\Facades\Auth;

class TransitionApplicationAction extends TransactionalService
{
    private array $validTransitions = [
        'submitted' => ['under_review', 'reopened'],
        'under_review' => ['pending_documents', 'approved', 'rejected'],
        'pending_documents' => ['under_review', 'rejected'],
        'reopened' => ['under_review', 'rejected'],
        'approved' => [],
        'rejected' => ['reopened'],
        'completed' => [],
    ];

    public function execute(
        Application $application,
        string $newStatus,
        string $reason = null
    ): Application {
        return $this->executeTransaction(function () use ($application, $newStatus, $reason) {
            // Lock application
            $application = Application::lockForUpdate()->find($application->id);

            // Validate transition
            $this->validateTransition($application->status, $newStatus);

            $oldStatus = $application->status;

            // Update application status
            $application->update([
                'status' => $newStatus,
                'last_transitioned_at' => now(),
            ]);

            // Get current step
            $currentStep = $application->currentStep();

            if ($currentStep) {
                // Update step status
                $currentStep->update([
                    'status' => $this->mapStatusToStepStatus($newStatus),
                ]);

                // Log step status change
                StatusHistory::record(
                    ApplicationStep::class,
                    $currentStep->id,
                    null,
                    $this->mapStatusToStepStatus($newStatus),
                    Auth::id(),
                    $reason
                );
            }

            // Log application status change
            StatusHistory::record(
                Application::class,
                $application->id,
                $oldStatus,
                $newStatus,
                Auth::id(),
                $reason
            );

            // Log event
            Event::log(
                strtoupper($newStatus),
                Application::class,
                $application->id,
                Auth::id()
            );

            return $application;
        }, $attempts = 3);
    }

    private function validateTransition(string $currentStatus, string $newStatus): void
    {
        if (!isset($this->validTransitions[$currentStatus])) {
            throw new InvalidStatusTransitionException(
                "Unknown status: {$currentStatus}"
            );
        }

        if (!in_array($newStatus, $this->validTransitions[$currentStatus])) {
            throw new InvalidStatusTransitionException(
                "Cannot transition from {$currentStatus} to {$newStatus}"
            );
        }
    }

    private function mapStatusToStepStatus(string $applicationStatus): string
    {
        $mapping = [
            'submitted' => 'submitted',
            'under_review' => 'under_review',
            'pending_documents' => 'awaiting_citizen',
            'approved' => 'approved',
            'rejected' => 'rejected',
            'completed' => 'completed',
            'reopened' => 'reopened',
        ];

        return $mapping[$applicationStatus] ?? 'submitted';
    }
}
