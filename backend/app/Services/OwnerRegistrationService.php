<?php

namespace App\Services;

use App\Models\Household;
use App\Models\HouseholdMember;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyOwnership;
use Illuminate\Support\Facades\DB;

class OwnerRegistrationService
{
    protected ResidencyService $residencyService;

    public function __construct(ResidencyService $residencyService)
    {
        $this->residencyService = $residencyService;
    }

    /**
     * Register a new property owner.
     * This creates the person, ownership, household, and residency in one transaction.
     */
    public function register(Property $property, array $personData, array $ownershipData): array
    {
        return DB::transaction(function() use ($property, $personData, $ownershipData) {
            // 1. Create person
            $person = Person::create($personData);

            // 2. Create ownership record
            $ownership = PropertyOwnership::create([
                'property_id'    => $property->id,
                'person_id'      => $person->id,
                'ownership_type' => $ownershipData['type'] ?? 'sole',
                'ownership_share'=> $ownershipData['share'] ?? 1.0,
                'title_deed_number' => $ownershipData['title_deed'] ?? null,
                'started_at'     => now(),
                'status'         => 'active',
            ]);

            // 3. Get or create household at Main unit
            $unit = $property->units()->where('unit_number', 'Main')->first()
                  ?? $property->units()->first();

            $household = Household::create([
                'property_id'      => $property->id,
                'property_unit_id' => $unit?->id,
                'status'           => 'active',
            ]);

            // 4. Add as household head
            HouseholdMember::create([
                'household_id' => $household->id,
                'person_id'    => $person->id,
                'role'         => 'head',
                'is_head'      => true,
                'joined_at'    => now()->toDateString(),
                'is_active'    => true,
            ]);

            // 5. Create residency record
            $residency = $this->residencyService->createResidency([
                'person_id'        => $person->id,
                'property_id'      => $property->id,
                'property_unit_id' => $unit?->id,
                'household_id'     => $household->id,
                'residency_type'   => 'owner_occupant',
                'started_at'       => now()->toDateString(),
                'status'           => 'active',
            ]);

            return compact('person', 'ownership', 'household', 'residency');
        });
    }
}
