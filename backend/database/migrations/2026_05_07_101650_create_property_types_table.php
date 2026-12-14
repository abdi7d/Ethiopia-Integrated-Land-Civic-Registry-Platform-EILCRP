<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates the `property_types` table — specific property classifications under a category.
     * Replaces the static `HouseType` PHP enum with a database-driven, extensible system.
     * New types can be added without code deployments or schema changes.
     *
     * schema_version increments whenever the field schema for this type changes,
     * allowing properties to track which schema version their dynamic_data was saved against.
     */
    public function up(): void
    {
        Schema::create('property_types', function (Blueprint $table) {
            $table->id();

            // Parent category — e.g. 'educational' category contains 'primary_school' type
            $table->unsignedBigInteger('property_category_id');

            // Globally unique machine-readable code — used in API filters and seeding.
            // e.g. 'primary_school', 'hospital', 'mosque', 'apartment'
            $table->string('code', 50)->unique();

            // Human-readable display name — shown in UI dropdowns and reports.
            $table->string('name', 100);

            // Optional description — explains the type to data entry officers.
            $table->text('description')->nullable();

            // Soft toggle — deactivated types cannot be assigned to new properties.
            $table->boolean('is_active')->default(true);

            // Controls display order within a category in dropdowns.
            $table->unsignedInteger('sort_order')->default(0);

            // Incremented by PropertyTypeFieldObserver whenever a field is added,
            // updated, or removed. Properties store this at save time as schema_version_id
            // so we can detect schema drift on existing records.
            $table->unsignedInteger('schema_version')->default(1);

            $table->timestamps();

            // Soft delete — types with existing properties cannot be hard-deleted.
            $table->softDeletes();

            $table->foreign('property_category_id')
                  ->references('id')->on('property_categories')
                  ->restrictOnDelete(); // Prevent deleting a category that has types

            // Category filtering: WHERE property_category_id = ? AND is_active = 1
            $table->index(['property_category_id', 'is_active'], 'property_types_category_active_index');

            // Ordered listing within a category
            $table->index(['is_active', 'sort_order'], 'property_types_active_order_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_types');
    }
};
