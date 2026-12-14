<?php

namespace App\Actions\Household;

use App\Models\Event;
use App\Models\Household;
use App\Models\HouseholdMember;
use App\Models\Person;
use App\Models\Property;
use App\Models\StatusHistory;
use App\Services\TransactionalService;
use Illuminate\Support\Facades\Auth;

class FormHouseholdAction extends TransactionalService
{
    public function execute(
        Property $property,
        Person $headOfHousehold,
        array $members = []
    ): Household {
        return $this->executeTransaction(function () use ($property, $headOfHousehold, $members) {
            // Lock property and head of household
            $property = Property::lockForUpdate()->find($property->id);
            $headOfHousehold = Person::lockForUpdate()->find($headOfHousehold->id);

            // Create household
            $household = Household::create([
                'property_id' => $property->id,
                'head_of_household_id' => $headOfHousehold->id,
                'family_size' => count($members) + 1,
                'status' => 'active',
            ]);

            // Add head of household as member
            HouseholdMember::create([
                'household_id' => $household->id,
                'person_id' => $headOfHousehold->id,
                'relationship_type' => 'head',
                'started_at' => now(),
            ]);

            // Add other members using savepoints
            foreach ($members as $memberData) {
                $this->executeSavepoint("add_member_{$memberData['person_id']}", function () use ($household, $memberData) {
                    $member = Person::lockForUpdate()->find($memberData['person_id']);

                    HouseholdMember::create([
                        'household_id' => $household->id,
                        'person_id' => $member->id,
                        'relationship_type' => $memberData['relationship_type'] ?? 'member',
                        'started_at' => now(),
                    ]);
                });
            }

            // Log event
            Event::log(
                'CREATED',
                Household::class,
                $household->id,
                Auth::id()
            );

            // Create status history
            StatusHistory::record(
                Household::class,
                $household->id,
                null,
                'active',
                Auth::id(),
                'Household formed with ' . $household->family_size . ' members'
            );

            return $household;
        }, $attempts = 3);
    }
}
