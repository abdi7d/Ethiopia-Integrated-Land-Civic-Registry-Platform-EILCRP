<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Sprint 4 Verification Fixes
     *
     * Fix 1: DB-level protection for active primary memberships (Q1).
     *   MySQL does not support partial unique indexes directly, so we use a
     *   generated/virtual column trick: active_primary_key is non-null only when
     *   (is_primary = 1 AND status = 'active' AND ended_at IS NULL), giving us
     *   a unique constraint scoped to exactly those rows.
     *
     * Fix 2: Remove residential_digital_id cache column (Q2).
     *   No sync mechanism exists. Use the relationship chain instead:
     *   $membership->residentialMembership->digitalIdentity->resident_id_number
     *
     * Fix 3: Scope the tenant uniqueness to PRIMARY tenants only (Q3).
     *   A unit can have one primary tenant (lease holder) but multiple
     *   secondary members (family, domestic worker, etc.).
     *   The property_membership_rules seeder already marks 'tenant_primary'
     *   as is_primary_role=true and 'tenant' as is_primary_role=false.
     *   The service-level check is updated in PropertyMembershipService.
     *
     * Note on Fix 1 implementation:
     *   We add a VARCHAR column `active_primary_guard` that is set to
     *   property_id when is_primary=true AND status='active' AND ended_at IS NULL,
     *   and NULL otherwise. A UNIQUE index on (active_primary_guard) ensures
     *   at most one non-null value per property_id at DB level.
     *   The service always sets/clears this column via createPrimaryMembership()
     *   and endMembership(). The unique constraint catches concurrent transactions.
     */
    public function up(): void
    {
        Schema::table('property_memberships', function (Blueprint $table) {
            // ── Fix 1: Active primary guard column ───────────────────────────
            // NULL for non-primary or inactive memberships.
            // Set to property_id (as string) only for the one active primary.
            // UNIQUE constraint means two concurrent approvals cannot both commit.
            $table->string('active_primary_guard', 20)
                  ->nullable()
                  ->default(null)
                  ->after('is_primary')
                  ->comment('NULL unless is_primary=true AND status=active AND ended_at=null. UNIQUE enforces one active primary per property.');

            $table->unique('active_primary_guard', 'pm_active_primary_unique');

            // ── Fix 2: Drop the stale residential_digital_id cache ────────────
            $table->dropColumn('residential_digital_id');
        });
    }

    public function down(): void
    {
        Schema::table('property_memberships', function (Blueprint $table) {
            $table->dropUnique('pm_active_primary_unique');
            $table->dropColumn('active_primary_guard');

            // Restore the cache column
            $table->string('residential_digital_id', 30)
                  ->nullable()
                  ->after('residential_membership_id');
        });
    }
};
