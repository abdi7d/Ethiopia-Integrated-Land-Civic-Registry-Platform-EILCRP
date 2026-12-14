<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates the `property_type_field_sections` table — UI groupings for dynamic forms.
     * Sections allow data entry officers to see a structured form (e.g. "General Information",
     * "Licensing", "Capacity") rather than a flat list of fields.
     *
     * No timestamps — sections are configuration data, not transactional records.
     * Changes are tracked via property_type_histories (schema versioning).
     */
    public function up(): void
    {
        Schema::create('property_type_field_sections', function (Blueprint $table) {
            $table->id();

            // Parent property type — each section belongs to exactly one type.
            $table->unsignedBigInteger('property_type_id');

            // Machine-readable section identifier — used in API responses and frontend rendering.
            // e.g. 'general_information', 'licensing', 'capacity', 'contacts'
            $table->string('section_key', 60);

            // Human-readable label — displayed as a form section header in the UI.
            $table->string('label', 100);

            // Controls display order of sections within a property type form.
            $table->unsignedInteger('sort_order')->default(0);

            // Deactivated sections are hidden from form schema API responses.
            // Fields belonging to a deactivated section are also hidden.
            $table->boolean('is_active')->default(true);

            // Soft delete — sections with existing field data are not hard-deleted.
            $table->softDeletes();

            $table->foreign('property_type_id')
                  ->references('id')->on('property_types')
                  ->cascadeOnDelete();

            // Enforce uniqueness of section_key within a property type
            $table->unique(['property_type_id', 'section_key'], 'ptfs_type_key_unique');

            // Ordered section queries: WHERE property_type_id = ? ORDER BY sort_order
            $table->index(['property_type_id', 'sort_order'], 'ptfs_type_order_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_type_field_sections');
    }
};
