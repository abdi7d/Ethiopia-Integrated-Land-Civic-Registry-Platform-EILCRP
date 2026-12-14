<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PropertyCategorySeeder extends Seeder
{
    /**
     * Seed the `property_categories` table with the 9 national property classifications.
     *
     * These are system-managed categories — they should not be created or deleted
     * through the admin UI. New categories require a seeder update and deployment.
     *
     * Uses updateOrCreate keyed on `code` for idempotency — safe to run multiple times.
     */
    public function run(): void
    {
        $categories = [
            [
                'code'       => 'residential',
                'name'       => 'Residential',
                'sort_order' => 1,
                'is_active'  => true,
            ],
            [
                'code'       => 'commercial',
                'name'       => 'Commercial',
                'sort_order' => 2,
                'is_active'  => true,
            ],
            [
                'code'       => 'educational',
                'name'       => 'Educational',
                'sort_order' => 3,
                'is_active'  => true,
            ],
            [
                'code'       => 'healthcare',
                'name'       => 'Healthcare',
                'sort_order' => 4,
                'is_active'  => true,
            ],
            [
                'code'       => 'religious',
                'name'       => 'Religious',
                'sort_order' => 5,
                'is_active'  => true,
            ],
            [
                'code'       => 'government',
                'name'       => 'Government',
                'sort_order' => 6,
                'is_active'  => true,
            ],
            [
                'code'       => 'industrial',
                'name'       => 'Industrial',
                'sort_order' => 7,
                'is_active'  => true,
            ],
            [
                'code'       => 'infrastructure',
                'name'       => 'Infrastructure',
                'sort_order' => 8,
                'is_active'  => true,
            ],
            [
                'code'       => 'agricultural',
                'name'       => 'Agricultural',
                'sort_order' => 9,
                'is_active'  => true,
            ],
        ];

        foreach ($categories as $category) {
            DB::table('property_categories')->updateOrInsert(
                ['code' => $category['code']],
                array_merge($category, ['created_at' => now()])
            );
        }

        $this->command->info('✅ Property categories seeded: ' . count($categories) . ' categories.');
    }
}
