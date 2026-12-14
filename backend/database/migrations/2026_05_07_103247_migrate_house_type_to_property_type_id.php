<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Data migration: maps the old `house_type` enum column values on the `properties` table
     * to the new `property_type_id` FK column, then drops the old enum column and makes
     * `property_type_id` NOT NULL.
     *
     * Must run AFTER:
     *   - rename_houses_to_properties migration
     *   - add_property_type_id_to_properties_table migration
     *   - PropertyCategorySeeder
     *   - PropertyTypeSeeder
     *
     * The mapping is 1:1 — every old HouseType enum value has a matching `code` in property_types.
     */
    public function up(): void
    {
        // Map old house_type enum values to property_type codes (1:1 match)
        $typeMapping = [
            'residential' => 'residential',
            'commercial'  => 'commercial',
            'office'      => 'office',
            'industrial'  => 'industrial',
            'religious'   => 'religious',
            'educational' => 'educational',
            'government'  => 'government',
            'mixed_use'   => 'mixed_use',
        ];

        // Only run the data migration if the properties table has the house_type column
        // (it won't exist on a fresh database that never had the old schema)
        if (! Schema::hasColumn('properties', 'house_type')) {
            // Fresh database — no old data to migrate, just drop the column if it exists
            // and ensure property_type_id is NOT NULL (it's already set up correctly)
            return;
        }

        // Check if there are any properties to migrate
        $hasProperties = DB::table('properties')->exists();

        if ($hasProperties) {
            // Load property_type IDs by code — only if types have been seeded
            $propertyTypeIds = DB::table('property_types')
                ->whereIn('code', array_values($typeMapping))
                ->pluck('id', 'code');

            if ($propertyTypeIds->isEmpty()) {
                throw new \RuntimeException(
                    "Cannot migrate: property_type with code 'residential' not found in property_types table. " .
                    "Run PropertyCategorySeeder and PropertyTypeSeeder before this migration."
                );
            }

            // Update each property row — set property_type_id from the old house_type value
            foreach ($typeMapping as $oldEnumValue => $typeCode) {
                $typeId = $propertyTypeIds[$typeCode] ?? null;

                if (! $typeId) {
                    throw new \RuntimeException(
                        "Cannot migrate: property_type with code '{$typeCode}' not found in property_types table. " .
                        "Run PropertyCategorySeeder and PropertyTypeSeeder before this migration."
                    );
                }

                DB::table('properties')
                    ->where('house_type', $oldEnumValue)
                    ->update(['property_type_id' => $typeId]);
            }

            // Handle any rows with NULL or unexpected house_type values — assign to 'residential' as fallback
            $residentialId = $propertyTypeIds['residential'] ?? null;
            if ($residentialId) {
                DB::table('properties')
                    ->whereNull('property_type_id')
                    ->update(['property_type_id' => $residentialId]);
            }
        }

        // Now that all rows have property_type_id populated (or table is empty),
        // make it NOT NULL
        Schema::table('properties', function (Blueprint $table) {
            $table->unsignedBigInteger('property_type_id')->nullable(false)->change();
        });

        // Drop the old house_type enum column — no longer needed
        Schema::table('properties', function (Blueprint $table) {
            // Drop indexes using their actual names from the original houses table migration
            $table->dropIndex('houses_house_type_index');
            $table->dropIndex('houses_status_house_type_index');
            $table->dropColumn('house_type');
        });
    }

    /**
     * Reverse the migrations.
     *
     * Re-adds the `house_type` enum column and maps property_type_id back to enum values.
     * Makes property_type_id nullable again.
     */
    public function down(): void
    {
        // Only reverse if house_type doesn't already exist
        if (Schema::hasColumn('properties', 'house_type')) {
            return;
        }

        // Re-add the house_type enum column
        Schema::table('properties', function (Blueprint $table) {
            $table->enum('house_type', [
                'residential',
                'commercial',
                'office',
                'industrial',
                'religious',
                'educational',
                'government',
                'mixed_use',
            ])->default('residential')->nullable()->after('full_code');
        });

        // Reverse mapping: property_type code → house_type enum value
        $typeMapping = [
            'residential' => 'residential',
            'commercial'  => 'commercial',
            'office'      => 'office',
            'industrial'  => 'industrial',
            'religious'   => 'religious',
            'educational' => 'educational',
            'government'  => 'government',
            'mixed_use'   => 'mixed_use',
        ];

        $propertyTypeIds = DB::table('property_types')
            ->whereIn('code', array_keys($typeMapping))
            ->pluck('code', 'id');

        foreach ($propertyTypeIds as $typeId => $typeCode) {
            $enumValue = $typeMapping[$typeCode] ?? 'residential';
            DB::table('properties')
                ->where('property_type_id', $typeId)
                ->update(['house_type' => $enumValue]);
        }

        // Restore indexes
        Schema::table('properties', function (Blueprint $table) {
            $table->index('house_type', 'houses_house_type_index');
            $table->index(['status', 'house_type'], 'houses_status_house_type_index');
        });

        // Make property_type_id nullable again
        Schema::table('properties', function (Blueprint $table) {
            $table->unsignedBigInteger('property_type_id')->nullable()->change();
        });
    }
};
