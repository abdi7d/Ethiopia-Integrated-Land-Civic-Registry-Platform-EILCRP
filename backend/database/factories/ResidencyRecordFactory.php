<?php

namespace Database\Factories;

use App\Models\ResidencyRecord;
use App\Models\Property;
use App\Models\Person;
use Illuminate\Database\Eloquent\Factories\Factory;

class ResidencyRecordFactory extends Factory
{
    protected $model = ResidencyRecord::class;

    public function definition(): array
    {
        return [
            'person_id' => Person::factory(),
            'property_id' => Property::factory(),
            'residency_type' => $this->faker->randomElement(['owner_occupant', 'family_member', 'tenant', 'domestic_worker']),
            'started_at' => $this->faker->dateTime(),
            'status' => 'active',
            'verification_level' => 'self_declared',
        ];
    }
}
