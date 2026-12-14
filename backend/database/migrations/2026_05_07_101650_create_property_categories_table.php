<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates the `property_categories` table — top-level national property classifications.
     * These are mostly system-managed and seeded (residential, educational, healthcare, etc.).
     * No updated_at — categories are append-only with is_active toggling for deactivation.
     */
    public function up(): void
    {
        Schema::create('property_categories', function (Blueprint $table) {
            $table->id();

            // Short machine-readable code — used in API filters and seeding.
            // e.g. 'residential', 'educational', 'healthcare'
            $table->string('code', 30)->unique();

            // Human-readable display name — shown in UI dropdowns and reports.
            $table->string('name', 100);

            // Controls display order in dropdowns and reports.
            $table->unsignedInteger('sort_order')->default(0);

            // Soft toggle — deactivated categories cannot have new types created under them.
            $table->boolean('is_active')->default(true);

            // No updated_at — categories are system-managed, changes tracked via audit log.
            $table->timestamp('created_at')->useCurrent();

            // Ordered listing: WHERE is_active = 1 ORDER BY sort_order, name
            $table->index(['is_active', 'sort_order'], 'property_categories_active_order_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_categories');
    }
};
