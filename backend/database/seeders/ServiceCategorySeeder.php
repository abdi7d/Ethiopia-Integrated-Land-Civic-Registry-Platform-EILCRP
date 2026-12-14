<?php

namespace Database\Seeders;

use App\Models\ServiceCategory;
use Illuminate\Database\Seeder;

class ServiceCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name'       => 'Business & Economy',
                'icon'       => null,
                'sort_order' => 1,
                'is_active'  => true,
            ],
            [
                'name'       => 'Civil Registry',
                'icon'       => null,
                'sort_order' => 2,
                'is_active'  => true,
            ],
            [
                'name'       => 'Land & Construction',
                'icon'       => null,
                'sort_order' => 3,
                'is_active'  => true,
            ],
            [
                'name'       => 'Utilities & Billing',
                'icon'       => null,
                'sort_order' => 4,
                'is_active'  => true,
            ],
            [
                'name'       => 'Transport',
                'icon'       => null,
                'sort_order' => 5,
                'is_active'  => true,
            ],
            [
                'name'       => 'Employment',
                'icon'       => null,
                'sort_order' => 6,
                'is_active'  => true,
            ],
            [
                'name'       => 'Land Management',
                'icon'       => null,
                'sort_order' => 7,
                'is_active'  => true,
            ],
        ];

        foreach ($categories as $category) {
            $existing = ServiceCategory::withTrashed()->where('name', $category['name'])->first();

            if ($existing) {
                $existing->restore();
                $existing->update($category);
            } else {
                ServiceCategory::create($category);
            }
        }
    }
}
