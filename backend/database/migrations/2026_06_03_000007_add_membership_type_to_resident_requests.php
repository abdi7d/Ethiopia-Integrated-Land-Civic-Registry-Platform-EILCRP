<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Sprint 5B Prep: Evolve resident_requests toward category-agnostic requests.
     *
     * Rather than creating a new table now, we add two columns that make
     * the existing table work for ALL property categories:
     *
     * 1. membership_type   — The canonical membership type from property_membership_rules
     *    (e.g. 'owner', 'principal', 'student', 'teacher', 'employee', 'tenant')
     *    This replaces the residential-specific request_type enum long-term.
     *    Both coexist during migration: new code writes membership_type,
     *    legacy code continues writing request_type.
     *
     * 2. resulted_membership_id — FK to the PropertyMembership created on approval.
     *    Replaces the JSON resulted_in field for the membership part.
     *    JSON resulted_in is kept for backward compat with portal PIN / person_id display.
     *
     * Migration path:
     *   Phase A (now):    Both columns exist. New service writes both.
     *   Phase B (later):  Backfill membership_type from request_type for old rows.
     *   Phase C (later):  Drop request_type enum once all code uses membership_type.
     */
    public function up(): void
    {
        Schema::table('resident_requests', function (Blueprint $table) {
            // Canonical membership type — category-agnostic
            // Nullable during migration: old rows won't have this set
            $table->string('membership_type', 50)
                  ->nullable()
                  ->after('request_type')
                  ->comment('Category-agnostic type: owner, principal, student, teacher, tenant, employee...');

            // Direct FK to the created PropertyMembership (set on approval)
            $table->foreignId('resulted_membership_id')
                  ->nullable()
                  ->after('resulted_in')
                  ->constrained('property_memberships')
                  ->nullOnDelete();

            $table->index('membership_type', 'rr_membership_type_idx');
            $table->index('resulted_membership_id', 'rr_resulted_membership_idx');
        });
    }

    public function down(): void
    {
        Schema::table('resident_requests', function (Blueprint $table) {
            $table->dropForeign(['resulted_membership_id']);
            $table->dropIndex('rr_membership_type_idx');
            $table->dropIndex('rr_resulted_membership_idx');
            $table->dropColumn(['membership_type', 'resulted_membership_id']);
        });
    }
};
