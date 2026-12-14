<?php

namespace Database\Factories;

use App\Models\PropertyCategory;
use Illuminate\Database\Eloquent\Factories\Factory;

class PropertyCategoryFactory extends Factory
{
    protected $model = PropertyCategory::class;

    public function definition(): array
    {
        return [
            'name'       => $this->faker->words(2, true),
            'code'       => $this->faker->unique()->slug(2),
            'sort_order' => $this->faker->numberBetween(1, 10),
            'is_active'  => true,
        ];
    }
}
