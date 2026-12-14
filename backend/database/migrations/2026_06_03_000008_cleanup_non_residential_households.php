<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Clean up legacy household records created on non-residential properties.
     *
     * These 7 records were created by the old crosscheckInstitutionalApprove()
     * flow before the residential-only guard was added to PropertyMembershipApprovalService.
     *
     * Households only make sense for residential properties. Non-residential
     * properties (educational, commercial, government, etc.) use
     * property_memberships for all person-property associations.
     *
     * We soft-delete by setting status='inactive' rather than hard-deleting,
     * preserving the history while marking them as incorrect records.
     */
    public function up(): void
    {
        // Soft-delete non-residential households using Laravel's deleted_at mechanism.
        // households uses SoftDeletes, so this is the correct approach.
        DB::statement("
            UPDATE households h
            JOIN properties p ON h.property_id = p.id
            JOIN property_types pt ON p.property_type_id = pt.id
            JOIN property_categories pc ON pt.property_category_id = pc.id
            SET h.deleted_at = NOW()
            WHERE pc.code != 'residential'
              AND h.deleted_at IS NULL
        ");

        // Also deactivate their household members
        DB::statement("
            UPDATE household_members hm
            JOIN households h ON hm.household_id = h.id
            JOIN properties p ON h.property_id = p.id
            JOIN property_types pt ON p.property_type_id = pt.id
            JOIN property_categories pc ON pt.property_category_id = pc.id
            SET hm.is_active = 0,
                hm.left_at = NOW(),
                hm.left_reason = 'legacy_data_cleanup'
            WHERE pc.code != 'residential'
              AND hm.is_active = 1
        ");
    }

    public function down(): void
    {
        // Cannot reliably reverse — these were already incorrect records.
        // Leave as-is on rollback.
    }
};
