<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Sprint 4A — Primary Membership Architecture
     *
     * Three schema additions:
     *
     * 1. properties.primary_membership_id
     *    Explicit FK to the current primary member.
     *    Set on approval. Cleared when membership ends.
     *    Gives $property->primaryMembership in O(1) — no searching.
     *
     * 2. property_memberships.residential_membership_id
     *    Self-referencing FK: non-residential memberships link to the
     *    person's residential membership (the root citizen identity).
     *    Null for residential memberships themselves.
     *    Null if the person has no residential record (commuter / external).
     *
     * 3. property_memberships.residential_digital_id
     *    Denormalised copy of the residential ID number for fast display
     *    (e.g. "ET-RS-2026-OW-000001") without an extra join.
     *    Updated when the residential membership's digital ID is issued/renewed.
     */
    public function up(): void
    {
        // ── 1. properties.primary_membership_id ──────────────────────────────
        Schema::table('properties', function (Blueprint $table) {
            $table->foreignId('primary_membership_id')
                  ->nullable()
                  ->after('owner_user_id')
                  ->constrained('property_memberships')
                  ->nullOnDelete();

            $table->index('primary_membership_id', 'prop_primary_membership_idx');
        });

        // ── 2 & 3. property_memberships: residential link fields ──────────────
        Schema::table('property_memberships', function (Blueprint $table) {
            // FK to the person's residential property_membership (root identity)
            $table->foreignId('residential_membership_id')
                  ->nullable()
                  ->after('remarks')
                  ->constrained('property_memberships')
                  ->nullOnDelete();

            // Cached residential digital ID number for fast display / cross-reference
            $table->string('residential_digital_id', 30)
                  ->nullable()
                  ->after('residential_membership_id')
                  ->comment('e.g. ET-RS-2026-OW-000001 — the root citizen identity number');

            $table->index('residential_membership_id', 'pm_residential_link_idx');
            $table->index('residential_digital_id',    'pm_residential_id_idx');
        });
    }

    public function down(): void
    {
        Schema::table('property_memberships', function (Blueprint $table) {
            $table->dropForeign(['residential_membership_id']);
            $table->dropIndex('pm_residential_link_idx');
            $table->dropIndex('pm_residential_id_idx');
            $table->dropColumn(['residential_membership_id', 'residential_digital_id']);
        });

        Schema::table('properties', function (Blueprint $table) {
            $table->dropForeign(['primary_membership_id']);
            $table->dropIndex('prop_primary_membership_idx');
            $table->dropColumn('primary_membership_id');
        });
    }
};
