<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Renames `house_id` to `property_id` in the `qr_scans` table.
     * Drops the old FK constraint, renames the column, and re-adds the FK
     * pointing to the renamed `properties` table. All existing scan records
     * are preserved — only the column name and FK reference change.
     */
    public function up(): void
    {
        Schema::table('qr_scans', function (Blueprint $table) {
            // Drop old FK and index on house_id
            $table->dropForeign(['house_id']);
            $table->dropIndex(['house_id']);
            $table->dropIndex(['house_id', 'scanned_at']);

            // Rename the column
            $table->renameColumn('house_id', 'property_id');
        });

        Schema::table('qr_scans', function (Blueprint $table) {
            // Re-add FK pointing to the renamed properties table
            $table->foreign('property_id')
                  ->references('id')->on('properties')
                  ->cascadeOnDelete();

            // Re-add indexes with updated column name
            $table->index('property_id');
            $table->index(['property_id', 'scanned_at']); // "scan history for this property"
        });
    }

    /**
     * Reverse the migrations.
     *
     * Restores `property_id` back to `house_id` pointing to the `houses` table.
     */
    public function down(): void
    {
        Schema::table('qr_scans', function (Blueprint $table) {
            $table->dropForeign(['property_id']);
            $table->dropIndex(['property_id']);
            $table->dropIndex(['property_id', 'scanned_at']);

            $table->renameColumn('property_id', 'house_id');
        });

        Schema::table('qr_scans', function (Blueprint $table) {
            $table->foreign('house_id')
                  ->references('id')->on('houses')
                  ->cascadeOnDelete();

            $table->index('house_id');
            $table->index(['house_id', 'scanned_at']);
        });
    }
};
