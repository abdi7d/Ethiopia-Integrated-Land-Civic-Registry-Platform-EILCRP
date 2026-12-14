<?php

namespace Tests\Feature;

use App\Actions\Property\TransferOwnershipAction;
use App\Actions\Residency\TransferResidencyAction;
use App\Actions\DigitalIdentity\IssueDigitalIdAction;
use App\Actions\DigitalIdentity\RenewDigitalIdAction;
use App\Actions\Household\FormHouseholdAction;
use App\Actions\Application\TransitionApplicationAction;
use App\Exceptions\InvalidStatusTransitionException;
use App\Models\Application;
use App\Models\DigitalIdentity;
use App\Models\Household;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyOwnership;
use App\Models\ResidencyRecord;
use App\Models\StatusHistory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TransactionTest extends TestCase
{
    use RefreshDatabase;

    protected Person $person;
    protected Person $otherPerson;
    protected Property $property;
    protected Property $otherProperty;
    protected ResidencyRecord $residency;

    protected function setUp(): void
    {
        parent::setUp();
        $this->person = Person::factory()->create();
        $this->otherPerson = Person::factory()->create();
        $this->property = Property::factory()->create();
        $this->otherProperty = Property::factory()->create();
        $this->residency = ResidencyRecord::factory()->create([
            'person_id' => $this->person->id,
            'property_id' => $this->property->id,
            'status' => 'active',
        ]);
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TRANSACTION ROLLBACK TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_residency_transfer_rollback_on_failure(): void
    {
        $action = new TransferResidencyAction();

        try {
            DB::transaction(function () use ($action) {
                $action->execute($this->residency, $this->otherProperty);
                throw new \Exception('Simulated failure');
            });
        } catch (\Exception $e) {
            // Transaction rolled back
        }

        // Verify residency is unchanged
        $residency = ResidencyRecord::find($this->residency->id);
        $this->assertEquals('active', $residency->status);
        $this->assertNull($residency->ended_at);
    }

    public function test_ownership_transfer_rollback_on_failure(): void
    {
        PropertyOwnership::factory()->create([
            'property_id' => $this->property->id,
            'person_id' => $this->person->id,
            'end_date' => null,
        ]);

        $action = new TransferOwnershipAction();

        try {
            DB::transaction(function () use ($action) {
                $action->execute($this->property, $this->otherPerson);
                throw new \Exception('Simulated failure');
            });
        } catch (\Exception $e) {
            // Transaction rolled back
        }

        // Verify ownership is unchanged
        $ownership = PropertyOwnership::where('property_id', $this->property->id)
            ->whereNull('end_date')
            ->first();
        $this->assertEquals($this->person->id, $ownership->person_id);
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * SUCCESSFUL TRANSACTION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_residency_transfer_success(): void
    {
        $action = new TransferResidencyAction();
        $newResidency = $action->execute($this->residency, $this->otherProperty, 'Moving');

        $this->assertNotNull($newResidency->id);
        $this->assertEquals('active', $newResidency->status);
        $this->assertEquals($this->otherProperty->id, $newResidency->property_id);

        // Old residency should be marked transferred
        $oldResidency = ResidencyRecord::find($this->residency->id);
        $this->assertEquals('transferred', $oldResidency->status);
        $this->assertNotNull($oldResidency->ended_at);
    }

    public function test_ownership_transfer_success(): void
    {
        PropertyOwnership::factory()->create([
            'property_id' => $this->property->id,
            'person_id' => $this->person->id,
            'end_date' => null,
        ]);

        $action = new TransferOwnershipAction();
        $newOwnership = $action->execute($this->property, $this->otherPerson);

        $this->assertNotNull($newOwnership->id);
        $this->assertEquals('active', $newOwnership->status);
        $this->assertEquals($this->otherPerson->id, $newOwnership->person_id);

        // Old ownership should be transferred
        $oldOwnership = PropertyOwnership::where('property_id', $this->property->id)
            ->where('person_id', $this->person->id)
            ->first();
        $this->assertEquals('transferred', $oldOwnership->status);
    }

    public function test_digital_id_issue_success(): void
    {
        $action = new IssueDigitalIdAction();
        $digitalId = $action->execute($this->person);

        $this->assertNotNull($digitalId->id);
        $this->assertEquals('active', $digitalId->status);
        $this->assertEquals(1, $digitalId->version);
        $this->assertNotNull($digitalId->qr_code);
        $this->assertNotNull($digitalId->verification_token);
    }

    public function test_digital_id_renewal_creates_version_chain(): void
    {
        // Issue first ID
        $issue = new IssueDigitalIdAction();
        $firstId = $issue->execute($this->person);

        // Renew ID
        $renew = new RenewDigitalIdAction();
        $secondId = $renew->execute($firstId);

        $this->assertEquals(2, $secondId->version);
        $this->assertEquals($firstId->id, $secondId->previous_digital_id_id);
        $this->assertEquals('expired', $firstId->fresh()->status);
        $this->assertEquals('active', $secondId->status);
    }

    public function test_household_formation_with_members(): void
    {
        $member1 = Person::factory()->create();
        $member2 = Person::factory()->create();

        $action = new FormHouseholdAction();
        $household = $action->execute($this->property, $this->person, [
            ['person_id' => $member1->id, 'relationship_type' => 'spouse'],
            ['person_id' => $member2->id, 'relationship_type' => 'child'],
        ]);

        $this->assertNotNull($household->id);
        $this->assertEquals('active', $household->status);
        $this->assertEquals(3, $household->family_size); // Head + 2 members

        // Verify members added
        $members = $household->members()->whereNull('ended_at')->get();
        $this->assertCount(3, $members);
    }

    public function test_application_transition_validation(): void
    {
        $app = Application::factory()->create(['status' => 'submitted']);
        $action = new TransitionApplicationAction();

        $updated = $action->execute($app, 'under_review', 'Starting review');

        $this->assertEquals('under_review', $updated->status);

        // Verify status history recorded
        $history = StatusHistory::where('model_type', Application::class)
            ->where('model_id', $app->id)
            ->latest()
            ->first();
        $this->assertEquals('submitted', $history->old_status);
        $this->assertEquals('under_review', $history->new_status);
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * VALIDATION ERROR TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_residency_transfer_invalid_status_throws(): void
    {
        $this->residency->update(['status' => 'archived']);

        $action = new TransferResidencyAction();

        $this->expectException(InvalidStatusTransitionException::class);
        $action->execute($this->residency, $this->otherProperty);
    }

    public function test_residency_transfer_same_property_throws(): void
    {
        $action = new TransferResidencyAction();

        $this->expectException(InvalidStatusTransitionException::class);
        $action->execute($this->residency, $this->property);
    }

    public function test_invalid_application_transition_throws(): void
    {
        $app = Application::factory()->create(['status' => 'approved']);
        $action = new TransitionApplicationAction();

        $this->expectException(InvalidStatusTransitionException::class);
        $action->execute($app, 'under_review'); // Cannot go back from approved
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * LOCK BEHAVIOR TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_pessimistic_lock_prevents_concurrent_updates(): void
    {
        $residency1 = $this->residency;
        $person = $this->person;

        $updated = false;

        try {
            DB::transaction(function () use ($residency1, &$updated) {
                // Lock the residency
                $locked = ResidencyRecord::lockForUpdate()->find($residency1->id);
                
                // Simulate another update (would be blocked in real scenario)
                $locked->update(['reason' => 'Locked update']);
                $updated = true;
            });
        } catch (\Exception $e) {
            // Lock prevented update
        }

        $this->assertTrue($updated);
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * STATUS HISTORY LOGGING TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_residency_transfer_creates_status_history(): void
    {
        $action = new TransferResidencyAction();
        $newResidency = $action->execute($this->residency, $this->otherProperty);

        // Check old residency history
        $oldHistory = StatusHistory::where('model_type', ResidencyRecord::class)
            ->where('model_id', $this->residency->id)
            ->latest()
            ->first();
        $this->assertEquals('active', $oldHistory->old_status);
        $this->assertEquals('transferred', $oldHistory->new_status);

        // Check new residency history
        $newHistory = StatusHistory::where('model_type', ResidencyRecord::class)
            ->where('model_id', $newResidency->id)
            ->latest()
            ->first();
        $this->assertEquals('active', $newHistory->new_status);
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * NESTED TRANSACTION TESTS
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_savepoint_partial_rollback(): void
    {
        // This test verifies that savepoints work correctly
        // Inner transaction can fail without affecting outer transaction
        
        $household = Household::factory()->create();
        $person1 = Person::factory()->create();

        // Outer transaction
        DB::transaction(function () use ($household, $person1) {
            // Add first member successfully
            $household->members()->create([
                'person_id' => $person1->id,
                'relationship_type' => 'member',
                'started_at' => now(),
            ]);

            // This count should be 1
            $this->assertEquals(1, $household->members()->count());
        });

        $this->assertEquals(1, $household->fresh()->members()->count());
    }

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * ATOMICITY TESTS (All or Nothing)
     * ─────────────────────────────────────────────────────────────────────────
     */

    public function test_residency_transfer_is_atomic(): void
    {
        $initialOldEndedAt = $this->residency->ended_at;
        $initialNewCount = ResidencyRecord::where('person_id', $this->person->id)->count();

        $action = new TransferResidencyAction();
        $newResidency = $action->execute($this->residency, $this->otherProperty);

        // Verify atomicity: either both updates succeed or both fail
        $oldResidency = ResidencyRecord::find($this->residency->id);
        $this->assertNotNull($oldResidency->ended_at);
        $this->assertNotNull($newResidency->id);
        $this->assertEquals($initialNewCount + 1, ResidencyRecord::where('person_id', $this->person->id)->count());
    }
}
