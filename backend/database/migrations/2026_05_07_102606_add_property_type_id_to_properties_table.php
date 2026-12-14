<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Adds `property_type_id` FK to the `properties` table.
     * Nullable initially — the data migration (Task 11) will populate it from the old
     * `house_type` enum column before making it required.
     *
     * Also adds composite indexes for common dashboard filter queries.
     */
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            // Nullable during migration — will be populated by the data migration seeder
            // and then made NOT NULL after all rows are updated.
            $table->unsignedBigInteger('property_type_id')
                  ->nullable()
                  ->after('full_code');

            $table->foreign('property_type_id')
                  ->references('id')->on('property_types')
                  ->restrictOnDelete(); // Prevent deleting a type that has properties

            // Dashboard filter: WHERE property_type_id = ? AND status = ?
            $table->index(['property_type_id', 'status'], 'properties_type_status_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropForeign(['property_type_id']);
            $table->dropIndex('properties_type_status_index');
            $table->dropColumn('property_type_id');
        });
    }
};
