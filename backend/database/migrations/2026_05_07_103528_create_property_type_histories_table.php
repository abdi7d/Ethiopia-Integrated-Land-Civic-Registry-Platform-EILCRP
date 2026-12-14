<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates the `property_type_histories` table — an immutable, append-only audit log
     * of all changes to property type definitions (field additions, removals, updates).
     *
     * Each record stores a full JSON snapshot of the property type and its fields at the
     * time of the change, allowing complete schema reconstruction at any point in time.
     *
     * Immutability is enforced at the model level via PropertyTypeHistory::booted()
     * which throws a RuntimeException on any update attempt.
     *
     * NO updated_at — append-only log.
     * NO deleted_at — history records are never deleted.
     */
    public function up(): void
    {
        Schema::create('property_type_histories', function (Blueprint $table) {
            $table->id();

            // The property type whose schema changed.
            $table->unsignedBigInteger('property_type_id');

            // The user who made the change — NULL for system-initiated changes (e.g. seeders).
            $table->unsignedBigInteger('changed_by')->nullable();

            // What kind of change occurred.
            // created:          A new property type was created
            // updated:          The property type's own fields (name, description, etc.) changed
            // field_added:      A new field was added to this type
            // field_removed:    A field was soft-deleted from this type
            // field_updated:    An existing field's definition was changed
            // section_added:    A new section was added to this type
            // section_removed:  A section was soft-deleted from this type
            $table->string('change_type', 50);

            // The schema_version value at the time of this change.
            // Matches property_types.schema_version after the change was applied.
            $table->unsignedInteger('schema_version');

            // Full snapshot of the property type + all its sections + all its fields
            // at the time of this change. Allows complete schema reconstruction.
            // Format: {"type": {...}, "sections": [...], "fields": [...]}
            $table->json('snapshot');

            // Append-only — no updated_at needed.
            $table->timestamp('created_at')->useCurrent();

            $table->foreign('property_type_id')
                  ->references('id')->on('property_types')
                  ->cascadeOnDelete(); // History is deleted if the type is hard-deleted (rare)

            $table->foreign('changed_by')
                  ->references('id')->on('users')
                  ->nullOnDelete(); // Preserve history even if the user account is deleted

            // History retrieval: WHERE property_type_id = ? ORDER BY created_at DESC
            $table->index(['property_type_id', 'created_at'], 'pth_type_created_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_type_histories');
    }
};
