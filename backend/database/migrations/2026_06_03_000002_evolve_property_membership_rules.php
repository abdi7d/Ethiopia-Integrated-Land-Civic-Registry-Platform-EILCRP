<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Evolve property_type_resident_types → property_membership_rules.
     *
     * The existing table has the right structure but needs:
     * 1. Rename to property_membership_rules
     * 2. Add: is_primary_role, generates_digital_id, digital_id_type_code
     * 3. Fix the category column on property_type_definitions (residential/institutional → 9 codes)
     *
     * property_membership_rules defines WHICH membership types are legal for
     * each property category, whether they are primary roles, and what kind of
     * digital ID they generate.
     */
    public function up(): void
    {
        // ── Step 1: Rename the table ──────────────────────────────────────────
        Schema::rename('property_type_resident_types', 'property_membership_rules');

        // ── Step 2: Add new semantic columns ─────────────────────────────────
        Schema::table('property_membership_rules', function (Blueprint $table) {
            // Is this a primary (manager/administrator) role vs secondary member?
            $table->boolean('is_primary_role')
                  ->default(false)
                  ->after('resident_type');

            // Should approval trigger digital ID generation?
            $table->boolean('generates_digital_id')
                  ->default(true)
                  ->after('is_primary_role');

            // Short code used in the digital ID number format
            // e.g. 'OW' for owner, 'TN' for tenant, 'ST' for student, 'TC' for teacher
            // Full format: ET-{CAT}-{YEAR}-{TYPE_CODE}-{SEQUENCE}
            $table->string('digital_id_type_code', 10)
                  ->nullable()
                  ->after('generates_digital_id');

            // Add category code for direct lookup without joining property_type_definitions
            $table->string('property_category_code', 30)
                  ->nullable()
                  ->after('digital_id_type_code');

            $table->index('property_category_code', 'pmr_category_idx');
            $table->index(['property_category_code', 'resident_type'], 'pmr_category_type_idx');
            $table->index('is_primary_role', 'pmr_primary_idx');
        });

        // ── Step 3: Expand property_type_definitions.category from 2 to 9 values ──
        // Current ENUM only has 'residential' and 'institutional' — too narrow.
        // Convert to VARCHAR so all 9 category codes can be stored.
        DB::statement("ALTER TABLE property_type_definitions MODIFY COLUMN category VARCHAR(30) NOT NULL DEFAULT 'residential'");
    }

    public function down(): void
    {
        Schema::table('property_membership_rules', function (Blueprint $table) {
            $table->dropIndex('pmr_category_idx');
            $table->dropIndex('pmr_category_type_idx');
            $table->dropIndex('pmr_primary_idx');
            $table->dropColumn(['is_primary_role', 'generates_digital_id', 'digital_id_type_code', 'property_category_code']);
        });

        Schema::rename('property_membership_rules', 'property_type_resident_types');

        DB::statement("ALTER TABLE property_type_definitions MODIFY COLUMN category ENUM('residential','institutional') NOT NULL DEFAULT 'residential'");
    }
};
