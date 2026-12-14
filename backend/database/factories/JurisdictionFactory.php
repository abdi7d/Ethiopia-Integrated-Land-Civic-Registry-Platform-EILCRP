<?php

namespace Database\Factories;

use App\Models\Jurisdiction;
use Illuminate\Database\Eloquent\Factories\Factory;

class JurisdictionFactory extends Factory
{
    protected $model = Jurisdiction::class;

    public function definition(): array
    {
        return [
            'name'             => $this->faker->city(),
            'code'             => $this->faker->unique()->bothify('JUR-####'),
            'type'             => 'kebele',
            'level'            => 4,
            'is_active'        => true,
            'lifecycle_status' => 'published',
        ];
    }
}
