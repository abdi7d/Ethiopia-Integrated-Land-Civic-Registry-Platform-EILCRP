<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates the `property_type_fields` table — dynamic field definitions for each property type.
     * This is the core of the dynamic property classification engine. Fields defined here
     * drive automatic form generation, dynamic validation, and JSONB data storage.
     *
     * Supported field_types: text, textarea, number, boolean, select, multiselect,
     *                        radio, checkbox, date, phone, email, gps, file, image
     *
     * options JSON:          [{"value": "public", "label": "Public"}, ...]
     * validation_rules JSON: {"min": 0, "max": 5000, "pattern": "^[0-9]+$"}
     * conditional_logic JSON: {"show_when": {"field": "school_type", "operator": "equals", "value": "private"}}
     */
    public function up(): void
    {
        Schema::create('property_type_fields', function (Blueprint $table) {
            $table->id();

            // Parent property type — each field belongs to exactly one type.
            $table->unsignedBigInteger('property_type_id');

            // Optional section grouping — NULL means the field appears outside any section.
            $table->unsignedBigInteger('section_id')->nullable();

            // Machine-readable field identifier — used as the key in dynamic_data JSON.
            // e.g. 'student_capacity', 'director_name', 'license_number'
            $table->string('field_code', 60);

            // Human-readable label — displayed as the form field label in the UI.
            $table->string('label', 100);

            // Determines the input widget rendered in the frontend and validation applied.
            $table->enum('field_type', [
                'text',        // Single-line text input
                'textarea',    // Multi-line text input
                'number',      // Numeric input — supports min/max validation
                'boolean',     // Toggle / checkbox (true/false)
                'select',      // Single-select dropdown — requires options JSON
                'multiselect', // Multi-select dropdown — requires options JSON
                'radio',       // Radio button group — requires options JSON
                'checkbox',    // Checkbox group — requires options JSON
                'date',        // Date picker
                'phone',       // Phone number input with format validation
                'email',       // Email input with format validation
                'gps',         // GPS coordinate picker — stores {lat, lng}
                'file',        // File upload — supports allowed_extensions, max_file_size_kb
                'image',       // Image upload — subset of file with image-specific validation
            ]);

            // Placeholder text shown inside the input before the user types.
            $table->string('placeholder', 255)->nullable();

            // Help text shown below the input — explains what to enter.
            $table->text('help_text')->nullable();

            // If true, the field must be present in dynamic_data when saving a property.
            // Conditional fields (conditional_logic) are exempt from required validation
            // when their condition is not met.
            $table->boolean('is_required')->default(false);

            // If true, a generated column + index is created on the properties table
            // to allow efficient querying of this field's value across all properties.
            $table->boolean('is_searchable')->default(false);

            // If true, this field's value is included in public-facing API responses.
            $table->boolean('is_public')->default(true);

            // For select, multiselect, radio, checkbox — defines the available options.
            // Format: [{"value": "public", "label": "Public"}, {"value": "private", "label": "Private"}]
            $table->json('options')->nullable();

            // Validation constraints applied to the field value.
            // Supported keys: min, max, min_length, max_length, pattern,
            //                 allowed_extensions, max_file_size_kb
            $table->json('validation_rules')->nullable();

            // Conditional display logic — field is only shown (and validated) when condition is met.
            // Format: {"show_when": {"field": "school_type", "operator": "equals", "value": "private"}}
            // Supported operators: equals, not_equals, in, not_in, greater_than, less_than
            $table->json('conditional_logic')->nullable();

            // Controls display order within a section (or within the type if no section).
            $table->unsignedInteger('sort_order')->default(0);

            // Deactivated fields are excluded from form schema API responses and dynamic validation.
            $table->boolean('is_active')->default(true);

            // No updated_at — field changes are tracked via property_type_histories.
            $table->timestamp('created_at')->useCurrent();

            // Soft delete — fields with existing data in properties.dynamic_data are not hard-deleted.
            $table->softDeletes();

            $table->foreign('property_type_id')
                  ->references('id')->on('property_types')
                  ->cascadeOnDelete();

            $table->foreign('section_id')
                  ->references('id')->on('property_type_field_sections')
                  ->nullOnDelete(); // Field remains if section is deleted, just loses grouping

            // Enforce uniqueness of field_code within a property type
            $table->unique(['property_type_id', 'field_code'], 'ptf_type_code_unique');

            // Form schema queries: WHERE property_type_id = ? AND is_active = 1 ORDER BY sort_order
            $table->index(['property_type_id', 'is_active', 'sort_order'], 'ptf_type_active_order_index');

            // Section-scoped queries
            $table->index('section_id', 'ptf_section_index');

            // Identify fields that need generated columns on the properties table
            $table->index('is_searchable', 'ptf_searchable_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_type_fields');
    }
};
