<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Integrity Audit Command
 *
 * Checks 6 data integrity conditions across the entire system.
 * Run before Sprint 7 and after any major deployment.
 *
 * Usage: php artisan audit:integrity
 */
class IntegrityAuditCommand extends Command
{
    protected $signature   = 'audit:integrity {--fix : Attempt safe auto-fixes where possible} {--json : Output results as JSON for CI/CD pipelines}';
    protected $description = 'Sprint 6 data integrity audit — checks DB consistency across all architectural layers';

    public function handle(): int
    {
        $jsonMode = $this->option('json');
        $results  = [];

        if (!$jsonMode) {
            $this->newLine();
            $this->line('╔══════════════════════════════════════════════════════════════╗');
            $this->line('║              DATA INTEGRITY AUDIT                           ║');
            $this->line('╚══════════════════════════════════════════════════════════════╝');
            $this->newLine();
        }

        $passed = 0;
        $failed = 0;
        $warnings = 0;

        $checks = [
            ['Check 1: Orphan Digital IDs',                [$this, 'checkOrphanDigitalIds']],
            ['Check 2: Multiple Active Primaries',          [$this, 'checkMultipleActivePrimaries']],
            ['Check 3: Active Household on Non-Residential',[$this, 'checkHouseholdPollution']],
            ['Check 4: Memberships Without Person',         [$this, 'checkMembershipPersonIntegrity']],
            ['Check 5: Memberships Without Property',       [$this, 'checkMembershipPropertyIntegrity']],
            ['Check 6: Digital IDs Without Any Linkage',    [$this, 'checkDigitalIdLinkage']],
            ['Check 7: active_primary_guard Consistency',   [$this, 'checkPrimaryGuardConsistency']],
            ['Check 8: Approval Flow DB Completeness',      [$this, 'checkApprovalCompleteness']],
            ['Check 9: Digital ID Uniqueness',              [$this, 'checkDigitalIdUniqueness']],
        ];

        foreach ($checks as [$label, $fn]) {
            if (!$jsonMode) $this->line("── {$label}");
            $result = $fn();
            $results[] = ['check' => $label, 'status' => $result];

            if (!$jsonMode) {
                if ($result === 'pass') {
                    $passed++;
                    $this->info('  ✅ PASS');
                } elseif ($result === 'warn') {
                    $warnings++;
                    $this->warn('  ⚠️  WARN');
                } else {
                    $failed++;
                    $this->error('  ❌ FAIL');
                }
                $this->newLine();
            } else {
                if ($result === 'pass')      $passed++;
                elseif ($result === 'warn')  $warnings++;
                else                         $failed++;
            }
        }

        if ($jsonMode) {
            $this->line(json_encode([
                'timestamp' => now()->toIso8601String(),
                'passed'    => $passed,
                'warnings'  => $warnings,
                'failed'    => $failed,
                'overall'   => $failed === 0 ? ($warnings > 0 ? 'warn' : 'pass') : 'fail',
                'checks'    => $results,
            ], JSON_PRETTY_PRINT));
        } else {
            $this->line("Results: ✅ {$passed} passed   ⚠️  {$warnings} warnings   ❌ {$failed} failed");
            $this->newLine();
            if ($failed === 0) {
                $this->info('✅  ALL INTEGRITY CHECKS PASSED');
            } else {
                $this->error("❌  {$failed} INTEGRITY CHECK(S) FAILED — review issues above");
            }
        }

        return $failed === 0 ? Command::SUCCESS : Command::FAILURE;
    }

    // ── Check 1: Orphan Digital IDs ───────────────────────────────────────────

    /**
     * Every digital identity must link to either:
     * - a valid property_membership (new path), OR
     * - a valid residency_record (legacy residential path)
     * Never neither.
     */
    private function checkOrphanDigitalIds(): string
    {
        $orphans = DB::select("
            SELECT di.id, di.resident_id_number, di.digital_id_type
            FROM digital_identities di
            WHERE di.property_membership_id IS NULL
              AND di.residency_record_id IS NULL
        ");

        if (empty($orphans)) {
            $this->line('  All digital IDs have a valid linkage (membership or residency).');
            return 'pass';
        }

        $count = count($orphans);
        $this->error("  {$count} orphan digital ID(s) found with no membership or residency link:");
        foreach (array_slice($orphans, 0, 5) as $row) {
            $this->line("    ID #{$row->id}: {$row->resident_id_number} ({$row->digital_id_type})");
        }
        if (count($orphans) > 5) {
            $this->line('    ... and ' . (count($orphans) - 5) . ' more');
        }
        return 'fail';
    }

    // ── Check 2: Multiple Active Primaries ────────────────────────────────────

    /**
     * At most one active primary member per property.
     * DB enforced via UNIQUE(active_primary_guard), but verify data consistency.
     */
    private function checkMultipleActivePrimaries(): string
    {
        $violations = DB::select("
            SELECT property_id, COUNT(*) as cnt
            FROM property_memberships
            WHERE is_primary = 1
              AND status = 'active'
              AND ended_at IS NULL
            GROUP BY property_id
            HAVING cnt > 1
        ");

        if (empty($violations)) {
            $this->line('  No property has more than one active primary membership.');
            return 'pass';
        }

        $this->error('  ' . count($violations) . ' property/properties have multiple active primaries:');
        foreach ($violations as $v) {
            $this->line("    property_id={$v->property_id} has {$v->cnt} active primaries");
        }
        return 'fail';
    }

    // ── Check 3: Household Pollution ─────────────────────────────────────────

    /**
     * No active (non-soft-deleted) household should exist on a non-residential property.
     */
    private function checkHouseholdPollution(): string
    {
        $polluted = DB::table('households')
            ->join('properties', 'households.property_id', '=', 'properties.id')
            ->join('property_types', 'properties.property_type_id', '=', 'property_types.id')
            ->join('property_categories', 'property_types.property_category_id', '=', 'property_categories.id')
            ->where('property_categories.code', '!=', 'residential')
            ->whereNull('households.deleted_at')
            ->count();

        if ($polluted === 0) {
            $this->line('  No active households exist on non-residential properties.');
            return 'pass';
        }

        $this->error("  {$polluted} active household(s) exist on non-residential properties.");
        $this->line('  Run: php artisan migrate (migration 008 will soft-delete them)');
        return 'fail';
    }

    // ── Check 4: Memberships Without Person ──────────────────────────────────

    private function checkMembershipPersonIntegrity(): string
    {
        $orphans = DB::select("
            SELECT pm.id, pm.person_id
            FROM property_memberships pm
            LEFT JOIN persons p ON pm.person_id = p.id
            WHERE p.id IS NULL
        ");

        if (empty($orphans)) {
            $this->line('  All memberships reference a valid person.');
            return 'pass';
        }

        $this->error('  ' . count($orphans) . ' membership(s) reference non-existent persons:');
        foreach (array_slice($orphans, 0, 3) as $o) {
            $this->line("    membership_id={$o->id} references person_id={$o->person_id}");
        }
        return 'fail';
    }

    // ── Check 5: Memberships Without Property ────────────────────────────────

    private function checkMembershipPropertyIntegrity(): string
    {
        $orphans = DB::select("
            SELECT pm.id, pm.property_id
            FROM property_memberships pm
            LEFT JOIN properties p ON pm.property_id = p.id
            WHERE p.id IS NULL
        ");

        if (empty($orphans)) {
            $this->line('  All memberships reference a valid property.');
            return 'pass';
        }

        $this->error('  ' . count($orphans) . ' membership(s) reference non-existent properties:');
        foreach (array_slice($orphans, 0, 3) as $o) {
            $this->line("    membership_id={$o->id} references property_id={$o->property_id}");
        }
        return 'fail';
    }

    // ── Check 6: Digital IDs Without Valid Linkage ────────────────────────────

    /**
     * Every digital identity's linkage FK must actually resolve.
     * - If property_membership_id is set, the membership must exist.
     * - If residency_record_id is set, the residency must exist.
     */
    private function checkDigitalIdLinkage(): string
    {
        // Broken membership FK
        $brokenMembership = DB::select("
            SELECT di.id, di.resident_id_number
            FROM digital_identities di
            INNER JOIN property_memberships pm ON di.property_membership_id = pm.id
            WHERE di.property_membership_id IS NOT NULL
              AND pm.id IS NULL
        ");

        // Broken residency FK
        $brokenResidency = DB::select("
            SELECT di.id, di.resident_id_number
            FROM digital_identities di
            LEFT JOIN residency_records rr ON di.residency_record_id = rr.id
            WHERE di.residency_record_id IS NOT NULL
              AND rr.id IS NULL
        ");

        $totalBroken = count($brokenMembership) + count($brokenResidency);

        if ($totalBroken === 0) {
            $this->line('  All digital ID linkages resolve correctly.');
            return 'pass';
        }

        if (!empty($brokenMembership)) {
            $this->error('  ' . count($brokenMembership) . ' digital ID(s) with broken property_membership_id FK.');
        }
        if (!empty($brokenResidency)) {
            $this->error('  ' . count($brokenResidency) . ' digital ID(s) with broken residency_record_id FK.');
        }
        return 'fail';
    }

    // ── Check 7: active_primary_guard Consistency ─────────────────────────────

    /**
     * active_primary_guard must be:
     * - NULL for non-primary or inactive memberships
     * - property_id (as string) for active primary memberships
     */
    private function checkPrimaryGuardConsistency(): string
    {
        // Primary active but guard is null
        $missingGuard = DB::table('property_memberships')
            ->where('is_primary', 1)
            ->where('status', 'active')
            ->whereNull('ended_at')
            ->whereNull('active_primary_guard')
            ->count();

        // Non-primary / inactive but guard is set
        $wrongGuard = DB::table('property_memberships')
            ->where(function ($q) {
                $q->where('is_primary', 0)
                  ->orWhere('status', '!=', 'active')
                  ->orWhereNotNull('ended_at');
            })
            ->whereNotNull('active_primary_guard')
            ->count();

        if ($missingGuard === 0 && $wrongGuard === 0) {
            $this->line('  active_primary_guard column is consistent.');
            return 'pass';
        }

        if ($missingGuard > 0) {
            $this->warn("  {$missingGuard} active primary membership(s) have null active_primary_guard.");
        }
        if ($wrongGuard > 0) {
            $this->error("  {$wrongGuard} non-primary/inactive membership(s) have active_primary_guard set.");
        }

        return $wrongGuard > 0 ? 'fail' : 'warn';
    }

    // ── Check 8: Approval Flow DB Completeness ────────────────────────────────

    /**
     * Every approved resident_request should have resulted_membership_id set.
     * Warn on legacy rows (where membership_type is null — old flow).
     */
    private function checkApprovalCompleteness(): string
    {
        // New flow: approved + membership_type set + no resulted_membership_id
        $missingMembership = DB::table('resident_requests')
            ->where('status', 'approved')
            ->whereNotNull('membership_type')
            ->whereNull('resulted_membership_id')
            ->count();

        // Legacy flow: approved + old request_type + no membership_type (expected for pre-Sprint5)
        $legacyRows = DB::table('resident_requests')
            ->where('status', 'approved')
            ->whereNull('membership_type')
            ->count();

        if ($missingMembership === 0) {
            $this->line("  All new-flow approved requests have resulted_membership_id set.");
            if ($legacyRows > 0) {
                $this->warn("  {$legacyRows} legacy approved request(s) predate Sprint 5 — no membership linkage (expected).");
                return 'warn';
            }
            return 'pass';
        }

        $this->error("  {$missingMembership} approved new-flow request(s) missing resulted_membership_id.");
        return 'fail';
    }

    // ── Check 9: Digital ID Number Uniqueness ─────────────────────────────────

    private function checkDigitalIdUniqueness(): string
    {
        $duplicates = DB::select("
            SELECT resident_id_number, COUNT(*) as cnt
            FROM digital_identities
            GROUP BY resident_id_number
            HAVING cnt > 1
        ");

        if (empty($duplicates)) {
            $this->line('  All resident_id_number values are unique.');
            return 'pass';
        }

        $this->error('  ' . count($duplicates) . ' duplicate resident_id_number(s) found:');
        foreach (array_slice($duplicates, 0, 5) as $d) {
            $this->line("    '{$d->resident_id_number}' appears {$d->cnt} times");
        }
        return 'fail';
    }
}
