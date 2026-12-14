<?php

namespace App\Observers;

use App\Models\Application;

class ApplicationObserver
{
    /**
     * Generate a unique reference number before the application is persisted.
     *
     * Format: GS-YYYYMMDD-NNNNN
     * The 5-digit sequence resets daily and is zero-padded.
     * Retries up to 5 times to handle race conditions on high-traffic days.
     *
     * @throws \RuntimeException if a unique reference cannot be generated after 5 attempts
     */
    public function creating(Application $application): void
    {
        if ($application->reference_no) {
            // Already set (e.g. in tests) — do not overwrite
            return;
        }

        $maxAttempts = 5;

        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            $date      = now()->format('Ymd');
            $todayCount = Application::whereDate('created_at', today())->count() + $attempt;
            $candidate  = 'GS-' . $date . '-' . str_pad((string) $todayCount, 5, '0', STR_PAD_LEFT);

            if (! Application::where('reference_no', $candidate)->exists()) {
                $application->reference_no = $candidate;
                return;
            }
        }

        throw new \RuntimeException(
            'Could not generate a unique application reference number after ' . $maxAttempts . ' attempts. ' .
            'Please try again.'
        );
    }
}
