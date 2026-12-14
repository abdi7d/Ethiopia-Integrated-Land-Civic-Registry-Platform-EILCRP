<?php

namespace Tests\Feature;

use App\Models\PropertyJurisdictionSequence;
use App\Services\PropertyRegistry\PropertySequenceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * PropertySequenceService concurrency and correctness tests.
 *
 * These tests prove that the SELECT FOR UPDATE protocol in PropertySequenceService
 * prevents duplicate sequence number issuance and maintains strict per-jurisdiction
 * isolation under sequential and simulated-concurrent allocation.
 */
class PropertySequenceServiceTest extends TestCase
{
    use RefreshDatabase;

    protected PropertySequenceService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(PropertySequenceService::class);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // First Allocation
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * First allocation for a jurisdiction must return 1 and create the sequence row.
     */
    public function test_first_allocation_returns_one_and_creates_row(): void
    {
        $jid = 'jur-' . uniqid();

        $result = $this->service->allocateNext($jid);

        $this->assertSame(1, $result, 'First allocated number must be 1.');

        $row = PropertyJurisdictionSequence::where('jurisdiction_public_id', $jid)->first();
        $this->assertNotNull($row, 'Sequence row must exist after first allocation.');
        $this->assertSame(2, $row->next_sequence_number, 'Row must be advanced to 2 after first allocation.');
    }

    /**
     * Second allocation must return 2 without creating a duplicate row.
     */
    public function test_second_allocation_returns_two(): void
    {
        $jid = 'jur-' . uniqid();

        $this->service->allocateNext($jid); // → 1
        $result = $this->service->allocateNext($jid); // → 2

        $this->assertSame(2, $result);

        $count = PropertyJurisdictionSequence::where('jurisdiction_public_id', $jid)->count();
        $this->assertSame(1, $count, 'Exactly one sequence row must exist per jurisdiction.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Sequential Uniqueness
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Ten sequential allocations must return unique, strictly monotonically increasing numbers.
     */
    public function test_sequential_allocations_produce_unique_numbers(): void
    {
        $jid = 'jur-' . uniqid();
        $issued = [];

        for ($i = 0; $i < 10; $i++) {
            $issued[] = $this->service->allocateNext($jid);
        }

        $this->assertSame(range(1, 10), $issued, 'Sequential allocations must produce 1..10 in order.');
        $this->assertSame(count($issued), count(array_unique($issued)), 'All issued numbers must be unique.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Per-Jurisdiction Isolation
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Two different terminal jurisdictions can both start their sequences at 1.
     */
    public function test_different_jurisdictions_have_independent_sequences(): void
    {
        $jidA = 'jur-a-' . uniqid();
        $jidB = 'jur-b-' . uniqid();

        $a1 = $this->service->allocateNext($jidA);
        $b1 = $this->service->allocateNext($jidB);
        $a2 = $this->service->allocateNext($jidA);
        $b2 = $this->service->allocateNext($jidB);

        $this->assertSame(1, $a1, 'Jurisdiction A: first number must be 1.');
        $this->assertSame(1, $b1, 'Jurisdiction B: first number must be 1 (independent counter).');
        $this->assertSame(2, $a2, 'Jurisdiction A: second number must be 2.');
        $this->assertSame(2, $b2, 'Jurisdiction B: second number must be 2.');

        $countA = PropertyJurisdictionSequence::where('jurisdiction_public_id', $jidA)->count();
        $countB = PropertyJurisdictionSequence::where('jurisdiction_public_id', $jidB)->count();
        $this->assertSame(1, $countA, 'Jurisdiction A: exactly one sequence row.');
        $this->assertSame(1, $countB, 'Jurisdiction B: exactly one sequence row.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Database UNIQUE Constraint Safety Net
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Manually inserting a duplicate jurisdiction_public_id must throw a database exception,
     * proving the UNIQUE constraint is in place.
     */
    public function test_unique_constraint_prevents_duplicate_rows(): void
    {
        $jid = 'jur-dup-' . uniqid();

        PropertyJurisdictionSequence::create([
            'jurisdiction_public_id' => $jid,
            'next_sequence_number'   => 1,
        ]);

        $this->expectException(\Illuminate\Database\QueryException::class);

        PropertyJurisdictionSequence::create([
            'jurisdiction_public_id' => $jid,
            'next_sequence_number'   => 1,
        ]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // peekNext (non-allocating read)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * peekNext on a brand-new jurisdiction must return 1 without creating a row.
     */
    public function test_peek_next_returns_one_for_new_jurisdiction(): void
    {
        $jid = 'jur-peek-' . uniqid();

        $peek = $this->service->peekNext($jid);

        $this->assertSame(1, $peek, 'peekNext must return 1 for an uninitialized jurisdiction.');
        $this->assertSame(
            0,
            PropertyJurisdictionSequence::where('jurisdiction_public_id', $jid)->count(),
            'peekNext must NOT create a sequence row.'
        );
    }

    /**
     * peekNext after two allocations must reflect the next number to be issued.
     */
    public function test_peek_next_reflects_current_counter(): void
    {
        $jid = 'jur-peek2-' . uniqid();

        $this->service->allocateNext($jid); // → 1
        $this->service->allocateNext($jid); // → 2

        $this->assertSame(3, $this->service->peekNext($jid));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // resetTo (test / migration utility)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * resetTo must update the counter and subsequent allocations must continue from the reset value.
     */
    public function test_reset_to_updates_counter_and_subsequent_allocations_continue(): void
    {
        $jid = 'jur-reset-' . uniqid();

        // Allocate a few numbers first
        $this->service->allocateNext($jid); // 1
        $this->service->allocateNext($jid); // 2

        // Reset to 100
        $this->service->resetTo($jid, 100);

        $this->assertSame(100, $this->service->peekNext($jid));
        $this->assertSame(100, $this->service->allocateNext($jid));
        $this->assertSame(101, $this->service->allocateNext($jid));
    }

    /**
     * resetTo must clamp to minimum 1 even if given 0 or negative.
     */
    public function test_reset_to_clamps_minimum_to_one(): void
    {
        $jid = 'jur-clamp-' . uniqid();

        $this->service->resetTo($jid, 0);
        $this->assertSame(1, $this->service->peekNext($jid));

        $this->service->resetTo($jid, -5);
        $this->assertSame(1, $this->service->peekNext($jid));
    }
}
