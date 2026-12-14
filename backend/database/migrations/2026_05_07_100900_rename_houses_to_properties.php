<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Renames the `houses` table to `properties` and renames the `house_number` column
     * to `property_number`. All indexes, constraints, and foreign keys are preserved.
     */
    public function up(): void
    {
        // Rename the table
        Schema::rename('houses', 'properties');

        // Rename the house_number column to property_number
        Schema::table('properties', function (Blueprint $table) {
            $table->renameColumn('house_number', 'property_number');
        });

        // Rename indexes to use 'properties' prefix
        // Note: Laravel automatically renames indexes when renaming tables in most cases,
        // but we explicitly handle the composite unique constraint
        Schema::table('properties', function (Blueprint $table) {
            // Drop old composite unique constraint
            $table->dropUnique('houses_block_number_unique');
            
            // Re-add with new name
            $table->unique(['block_id', 'property_number'], 'properties_block_number_unique');
        });
    }

    /**
     * Reverse the migrations.
     *
     * Restores the original `houses` table name and `house_number` column name.
     */
    public function down(): void
    {
        // Rename indexes back
        Schema::table('properties', function (Blueprint $table) {
            $table->dropUnique('properties_block_number_unique');
            $table->unique(['block_id', 'property_number'], 'houses_block_number_unique');
        });

        // Rename the property_number column back to house_number
        Schema::table('properties', function (Blueprint $table) {
            $table->renameColumn('property_number', 'house_number');
        });

        // Rename the table back
        Schema::rename('properties', 'houses');
    }
};
