<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Sprint 6.8 — Data repair migration.
 *
 * Problem: Properties approved via old ResidentRequestApprovalService (pre-Sprint-5)
 * have portal_username set but primary_membership_id = NULL.
 * The portal /me endpoint relies on primary_membership_id to resolve context.
 * Without it, portal login succeeds (token issued) but /me returns partial data.
 *
 * Fix: For every active property with portal_username but no primary_membership_id,
 * find its active primary membership and link it.
 *
 * Safe: only updates properties where a matching active primary membership exists.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Find all active properties with portal credentials but no primary_membership_id
        $properties = DB::table('properties')
            ->where('status', 'active')
            ->whereNotNull('portal_username')
            ->whereNull('primary_membership_id')
            ->whereNull('deleted_at')
            ->get();

        $fixed = 0;
        foreach ($properties as $property) {
            // Find the active primary membership for this property
            $primaryMembership = DB::table('property_memberships')
                ->where('property_id', $property->id)
                ->where('is_primary', true)
                ->where('status', 'active')
                ->whereNull('ended_at')
                ->first();

            if ($primaryMembership) {
                DB::table('properties')
                    ->where('id', $property->id)
                    ->update(['primary_membership_id' => $primaryMembership->id]);
                $fixed++;
            }
        }

        \Illuminate\Support\Facades\Log::info("Sprint 6.8 repair: linked primary_membership_id for {$fixed} properties.");
    }

    public function down(): void
    {
        // Cannot reverse — we don't know which properties had NULL before
    }
};
