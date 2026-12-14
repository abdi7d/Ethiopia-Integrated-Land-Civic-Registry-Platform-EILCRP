<?php

namespace Database\Factories;

use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Jurisdiction;
use Illuminate\Database\Eloquent\Factories\Factory;

class PropertyFactory extends Factory
{
    protected $model = Property::class;

    public function definition(): array
    {
        $jurisdiction = Jurisdiction::factory()->create();

        return [
            'property_type_id'        => PropertyType::factory(),
            'jurisdiction_public_id'  => $jurisdiction->public_id,
            'jurisdiction_snapshot'   => [
                'jurisdiction_public_id'            => $jurisdiction->public_id,
                'jurisdiction_name_at_registration' => $jurisdiction->name,
                'captured_at'                       => now()->toIso8601String(),
            ],
            'full_code'               => $this->faker->unique()->bothify('PROP-####-????'),
            'status'                  => 'active',
        ];
    }
}
