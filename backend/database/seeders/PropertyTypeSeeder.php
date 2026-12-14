<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PropertyTypeSeeder extends Seeder
{
    /**
     * Seed the `property_types` table with all initial property types.
     *
     * Covers all 8 values from the old HouseType enum (for backward compatibility
     * during data migration) plus new types introduced by the National Property Registry.
     *
     * Uses updateOrInsert keyed on `code` for idempotency — safe to run multiple times.
     * Must run AFTER PropertyCategorySeeder.
     */
    public function run(): void
    {
        // Load category IDs by code for FK references
        $categories = DB::table('property_categories')
            ->pluck('id', 'code');

        $types = [
            // ── Residential ──────────────────────────────────────────────────
            [
                'category'       => 'residential',
                'code'           => 'condominium',
                'name'           => 'Condominium Building',
                'description'    => 'Government-subsidized multi-unit housing complex.',
                'sort_order'     => 1,
                'supports_units' => true,
            ],
            [
                'category'       => 'residential',
                'code'           => 'villa',
                'name'           => 'Villa',
                'description'    => 'Detached private single-family residence.',
                'sort_order'     => 2,
                'supports_units' => false,
            ],
            [
                'category'       => 'residential',
                'code'           => 'kebele_house',
                'name'           => 'Kebele House',
                'description'    => 'Government-owned rental housing unit.',
                'sort_order'     => 3,
                'supports_units' => false,
            ],
            [
                'category'       => 'residential',
                'code'           => 'apartment',
                'name'           => 'Private Apartment',
                'description'    => 'Privately owned multi-unit residential building.',
                'sort_order'     => 4,
                'supports_units' => true,
            ],
            [
                'category'       => 'residential',
                'code'           => 'compound_house',
                'name'           => 'Compound House',
                'description'    => 'Traditional housing with multiple rooms in a shared compound.',
                'sort_order'     => 5,
                'supports_units' => true,
            ],
            [
                'category'       => 'residential',
                'code'           => 'private_house',
                'name'           => 'Private House',
                'description'    => 'Standard private residential house.',
                'sort_order'     => 6,
                'supports_units' => false,
            ],

            // ── Commercial ───────────────────────────────────────────────────
            [
                'category' => 'commercial',
                'code'     => 'commercial',
                'name'     => 'Commercial Building',
                'description' => 'General commercial property — shops, markets, retail.',
                'sort_order' => 1,
            ],
            [
                'category' => 'commercial',
                'code'     => 'office',
                'name'     => 'Office Building',
                'description' => 'Office space for businesses and organizations.',
                'sort_order' => 2,
            ],
            [
                'category'       => 'commercial',
                'code'           => 'mixed_use',
                'name'           => 'Mixed Use',
                'description'    => 'Building combining residential and commercial use.',
                'sort_order'     => 3,
                'supports_units' => true,
            ],

            // ── Educational ──────────────────────────────────────────────────
            [
                'category' => 'educational',
                'code'     => 'educational',
                'name'     => 'Educational Facility',
                'description' => 'General educational institution.',
                'sort_order' => 1,
            ],
            [
                'category'       => 'educational',
                'code'           => 'primary_school',
                'name'           => 'Primary School',
                'description'    => 'Primary school (Grades 1–8).',
                'sort_order'     => 2,
                'supports_units' => true,
            ],
            [
                'category' => 'educational',
                'code'     => 'secondary_school',
                'name'     => 'Secondary School',
                'description' => 'Secondary school (Grades 9–12).',
                'sort_order' => 3,
            ],

            // ── Healthcare ───────────────────────────────────────────────────
            [
                'category' => 'healthcare',
                'code'     => 'hospital',
                'name'     => 'Hospital',
                'description' => 'Full-service hospital with inpatient and outpatient care.',
                'sort_order' => 1,
            ],
            [
                'category' => 'healthcare',
                'code'     => 'clinic',
                'name'     => 'Clinic / Health Center',
                'description' => 'Outpatient clinic or community health center.',
                'sort_order' => 2,
            ],

            // ── Religious ────────────────────────────────────────────────────
            [
                'category' => 'religious',
                'code'     => 'religious',
                'name'     => 'Religious Building',
                'description' => 'General religious facility.',
                'sort_order' => 1,
            ],
            [
                'category' => 'religious',
                'code'     => 'mosque',
                'name'     => 'Mosque',
                'description' => 'Islamic place of worship.',
                'sort_order' => 2,
            ],
            [
                'category' => 'religious',
                'code'     => 'church',
                'name'     => 'Church',
                'description' => 'Christian place of worship.',
                'sort_order' => 3,
            ],

            // ── Government ───────────────────────────────────────────────────
            [
                'category' => 'government',
                'code'     => 'government',
                'name'     => 'Government Building',
                'description' => 'General government office or facility.',
                'sort_order' => 1,
            ],
            [
                'category' => 'government',
                'code'     => 'police_station',
                'name'     => 'Police Station',
                'description' => 'Law enforcement facility.',
                'sort_order' => 2,
            ],

            // ── Industrial ───────────────────────────────────────────────────
            [
                'category' => 'industrial',
                'code'     => 'industrial',
                'name'     => 'Industrial Facility',
                'description' => 'General industrial or manufacturing facility.',
                'sort_order' => 1,
            ],
            [
                'category' => 'industrial',
                'code'     => 'warehouse',
                'name'     => 'Warehouse',
                'description' => 'Storage and logistics facility.',
                'sort_order' => 2,
            ],
            [
                'category' => 'industrial',
                'code'     => 'factory',
                'name'     => 'Factory',
                'description' => 'Manufacturing plant.',
                'sort_order' => 3,
            ],

            // ── Infrastructure ───────────────────────────────────────────────
            [
                'category' => 'infrastructure',
                'code'     => 'telecom_tower',
                'name'     => 'Telecom Tower',
                'description' => 'Telecommunications tower or mast.',
                'sort_order' => 1,
            ],

            // ── Agricultural ─────────────────────────────────────────────────
            [
                'category' => 'agricultural',
                'code'     => 'farm',
                'name'     => 'Farm',
                'description' => 'Agricultural land or farming facility.',
                'sort_order' => 1,
            ],
        ];

        $now = now();
        $seeded = 0;

        foreach ($types as $type) {
            $categoryId = $categories[$type['category']] ?? null;

            if (! $categoryId) {
                $this->command->warn("⚠️  Category '{$type['category']}' not found — skipping type '{$type['code']}'.");
                continue;
            }

            DB::table('property_types')->updateOrInsert(
                ['code' => $type['code']],
                [
                    'property_category_id' => $categoryId,
                    'code'                 => $type['code'],
                    'name'                 => $type['name'],
                    'description'          => $type['description'],
                    'is_active'            => true,
                    'supports_units'       => $type['supports_units'] ?? false,
                    'sort_order'           => $type['sort_order'],
                    'schema_version'       => 1,
                    'created_at'           => $now,
                    'updated_at'           => $now,
                ]
            );

            $seeded++;
        }

        $this->command->info("✅ Property types seeded: {$seeded} types.");
    }
}
