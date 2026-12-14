<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add property_membership_id to digital_identities.
     *
     * Digital IDs can now originate from either:
     *   - residency_record_id  (legacy residential path — keep, nullable)
     *   - property_membership_id (new universal path — all categories)
     *
     * Both FKs remain nullable so existing records are not broken.
     * New records from the PropertyMembershipApprovalService will set
     * property_membership_id and leave residency_record_id null.
     * Legacy residential records retain residency_record_id.
     *
     * Residential records MAY have both set (linked) once migration completes.
     */
    public function up(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->foreignId('property_membership_id')
                  ->nullable()
                  ->after('residency_record_id')
                  ->constrained('property_memberships')
                  ->nullOnDelete();

            // Index for person graph queries: all IDs for a membership
            $table->index('property_membership_id', 'di_membership_idx');
        });
    }

    public function down(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->dropForeign(['property_membership_id']);
            $table->dropIndex('di_membership_idx');
            $table->dropColumn('property_membership_id');
        });
    }
};
