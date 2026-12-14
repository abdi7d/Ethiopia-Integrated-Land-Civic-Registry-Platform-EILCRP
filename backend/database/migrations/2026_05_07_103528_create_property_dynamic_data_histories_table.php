<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates the `property_dynamic_data_histories` table — an immutable, append-only log
     * of all changes to a property's `dynamic_data` JSON column.
     *
     * Written automatically by PropertyObserver whenever dynamic_data changes.
     * Stores before/after snapshots for complete forensic traceability.
     *
     * Immutability is enforced at the model level via PropertyDynamicDataHistory::booted()
     * which throws a RuntimeException on any update attempt.
     *
     * NO updated_at — append-only log.
     * NO deleted_at — history records are never deleted.
     */
    public function up(): void
    {
        Schema::create('property_dynamic_data_histories', function (Blueprint $table) {
            $table->id();

            // The property whose dynamic_data changed.
            $table->unsignedBigInteger('property_id');

            // The user who triggered the change — NULL for system-initiated changes.
            $table->unsignedBigInteger('changed_by')->nullable();

            // The schema_version of the property type at the time of this change.
            // Allows correlating the data snapshot with the correct field schema.
            $table->unsignedInteger('schema_version_id')->nullable();

            // The dynamic_data value BEFORE the change — NULL on first save (no previous data).
            $table->json('old_data')->nullable();

            // The dynamic_data value AFTER the change — NULL if dynamic_data was cleared.
            $table->json('new_data')->nullable();

            // Append-only — no updated_at needed.
            $table->timestamp('created_at')->useCurrent();

            $table->foreign('property_id')
                  ->references('id')->on('properties')
                  ->cascadeOnDelete(); // History is deleted if the property is hard-deleted

            $table->foreign('changed_by')
                  ->references('id')->on('users')
                  ->nullOnDelete(); // Preserve history even if the user account is deleted

            // History retrieval: WHERE property_id = ? ORDER BY created_at DESC
            $table->index(['property_id', 'created_at'], 'pddh_property_created_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_dynamic_data_histories');
    }
};
