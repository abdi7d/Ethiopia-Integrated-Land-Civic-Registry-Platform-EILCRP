<?php

namespace App\Services\PropertyRegistry;

use App\Models\PropertyJurisdictionSequence;
use Illuminate\Support\Facades\DB;

/**
 * Atomic, race-condition-safe property sequence allocation service.
 *
 * ## Why this service exists
 *
 * The naive `MAX(sequence_number) + 1` pattern is unsafe under concurrent
 * registration requests. Two workers can both read the same MAX, both add 1,
 * and issue the same sequence number — breaking the uniqueness contract.
 *
 * ## How allocation works (SELECT ... FOR UPDATE protocol)
 *
 * 1. Open a database transaction.
 * 2. Acquire an exclusive row-level lock on the sequence row for the target jurisdiction.
 * 3. Read the current `next_sequence_number`.
 * 4. Increment it by 1 in the database atomically within the same transaction.
 * 5. Return the value that was read (the issued number).
 * 6. Commit the transaction, releasing the lock.
 *
 * Any concurrent caller for the same jurisdiction blocks at step 2 until the
 * lock is released, then reads the already-incremented value. This guarantees
 * strict sequential uniqueness per jurisdiction with no application-level locking.
 *
 * ## Isolation
 *
 * Sequence counters are strictly per terminal jurisdiction_public_id.
 * Different jurisdictions can freely allocate sequence 1 independently.
 */
class PropertySequenceService
{
    /**
     * Alias for allocateNext() matching the PropertySequenceAllocator contract.
     */
    public function allocate(string $jurisdictionPublicId): int
    {
        return $this->allocateNext($jurisdictionPublicId);
    }

    /**
     * Allocate the next property sequence number for a given terminal jurisdiction.
     *
     * This method is safe under high-concurrency: it uses SELECT ... FOR UPDATE
     * within a database transaction to guarantee no two calls receive the same number.
     *
     * @param  string $jurisdictionPublicId  The terminal jurisdiction's public UUID
     * @return int                           The allocated sequence number (>= 1)
     * @throws \RuntimeException             If allocation fails due to DB error
     */
    public function allocateNext(string $jurisdictionPublicId): int
    {
        return DB::transaction(function () use ($jurisdictionPublicId) {
            // Acquire an exclusive row lock. Any concurrent caller for the same
            // jurisdiction blocks here until this transaction commits or rolls back.
            $sequence = PropertyJurisdictionSequence::lockForUpdate()
                ->where('jurisdiction_public_id', $jurisdictionPublicId)
                ->first();

            if (!$sequence) {
                // First allocation for this jurisdiction: create the sequence row
                // with next_sequence_number = 2, and return 1 as the issued number.
                // Using firstOrCreate inside a locked transaction avoids a race
                // on the INSERT itself; the UNIQUE constraint on jurisdiction_public_id
                // is the final safety net.
                $sequence = PropertyJurisdictionSequence::create([
                    'jurisdiction_public_id' => $jurisdictionPublicId,
                    'next_sequence_number'   => 2,
                ]);

                return 1;
            }

            $issued = $sequence->next_sequence_number;

            // Increment atomically in the database
            $sequence->increment('next_sequence_number');

            return $issued;
        });
    }

    /**
     * Peek at the current next sequence number without consuming it.
     *
     * WARNING: This is a read-only view and NOT safe for allocation purposes.
     * It should only be used for display/monitoring. The actual next number
     * to be issued may have already advanced by the time this returns.
     *
     * @param  string $jurisdictionPublicId
     * @return int  Returns 1 if no sequence row exists yet (next to be issued)
     */
    public function peekNext(string $jurisdictionPublicId): int
    {
        $sequence = PropertyJurisdictionSequence::where('jurisdiction_public_id', $jurisdictionPublicId)->first();
        return $sequence?->next_sequence_number ?? 1;
    }

    /**
     * Reset the sequence for a jurisdiction to a given value.
     *
     * WARNING: Only for use in data migrations / test resets.
     * Never call in production allocation flows.
     *
     * @param  string $jurisdictionPublicId
     * @param  int    $resetTo  The next sequence number to issue (>= 1)
     */
    public function resetTo(string $jurisdictionPublicId, int $resetTo = 1): void
    {
        PropertyJurisdictionSequence::updateOrCreate(
            ['jurisdiction_public_id' => $jurisdictionPublicId],
            ['next_sequence_number'   => max(1, $resetTo)]
        );
    }
}
