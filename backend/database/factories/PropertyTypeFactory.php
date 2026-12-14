<?php

namespace Database\Factories;

use App\Models\PropertyType;
use Illuminate\Database\Eloquent\Factories\Factory;

class PropertyTypeFactory extends Factory
{
    protected $model = PropertyType::class;

    public function definition(): array
    {
        return [
            'property_category_id' => \App\Models\PropertyCategory::factory(),
            'name'                 => $this->faker->word(),
            'code'                 => $this->faker->unique()->word(),
            'description'          => $this->faker->sentence(),
            'is_active'            => true,
        ];
    }
}
