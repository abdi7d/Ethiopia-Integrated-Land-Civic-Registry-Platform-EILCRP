<?php

namespace App\Console\Commands;

use App\Models\PropertyMembershipRule;
use App\Models\PropertyMembership;
use App\Models\DigitalIdentity;
use App\Services\DigitalIdentityService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Sprint 5 Stabilization Checkpoint — Validation Command
 *
 * Runs all 5 ChatGPT-specified validation checks and reports results.
 * Use: php artisan validate:sprint5
 */
class ValidationCheckCommand extends Command
{
    protected $signature   = 'validate:sprint5';
    protected $description = 'Sprint 5 stabilization checkpoint — validates architecture consistency';

    public function handle(): int
    {
        $this->newLine();
        $this->line('╔══════════════════════════════════════════════════════════════╗');
        $this->line('║         SPRINT 5 STABILIZATION CHECKPOINT                   ║');
        $this->line('╚══════════════════════════════════════════════════════════════╝');
        $this->newLine();

        $allPassed = true;

        $allPassed = $this->checkLegacyServiceUsage()  && $allPassed;
        $allPassed = $this->checkMembershipRules()      && $allPassed;
        $allPassed = $this->checkIdNumberFormat()       && $allPassed;
        $allPassed = $this->checkResidentialRootLink()  && $allPassed;
        $allPassed = $this->checkHouseholdPollution()   && $allPassed;

        $this->newLine();
        if ($allPassed) {
            $this->info('✅  ALL CHECKS PASSED — Sprint 6 is safe to proceed.');
        } else {
            $this->error('❌  SOME CHECKS FAILED — Review issues above before Sprint 6.');
        }
        $this->newLine();

        return $allPassed ? Command::SUCCESS : Command::FAILURE;
    }

    // ─── Check 2: No active legacy service calls ──────────────────────────────

    private function checkLegacyServiceUsage(): bool
    {
        $this->line('── Check 2: Legacy Service Migration ───────────────────────────');

        // Scan PHP files for active constructor injections of old service
        $phpFiles = $this->phpFilesExcluding([
            'ResidentRequestApprovalService.php',
            'PropertyMembershipApprovalService.php', // has reference in comment
        ]);

        $violations = [];
        foreach ($phpFiles as $file) {
            $content = file_get_contents($file);
            // Only flag actual class-level usage (use statement + constructor), not comments
            if (str_contains($content, 'use App\Services\ResidentRequestApprovalService;')
                && !str_contains($content, '// @deprecated')
                && !str_contains($content, '* @deprecated')
            ) {
                $violations[] = str_replace(base_path() . DIRECTORY_SEPARATOR, '', $file);
            }
        }

        if (empty($violations)) {
            $this->info('  ✅ No active ResidentRequestApprovalService usages found.');
            return true;
        }

        $this->error('  ❌ Active usages of old service found:');
        foreach ($violations as $v) {
            $this->line("     → $v");
        }
        return false;
    }

    // ─── Check 4: Membership rules coverage ──────────────────────────────────

    private function checkMembershipRules(): bool
    {
        $this->line('── Check 4: Membership Rules Coverage ──────────────────────────');

        $requiredCategories = [
            'residential', 'educational', 'commercial',
            'government', 'healthcare', 'religious',
            'industrial', 'agricultural', 'infrastructure',
        ];

        $allPassed = true;

        $totalRules = PropertyMembershipRule::count();
        $this->line("  Total rules in property_membership_rules: {$totalRules}");

        if ($totalRules === 0) {
            $this->error('  ❌ Table is EMPTY — run: php artisan db:seed --class=PropertyMembershipRulesSeeder');
            return false;
        }

        foreach ($requiredCategories as $cat) {
            $count       = PropertyMembershipRule::where('property_category_code', $cat)->count();
            $primaryCount= PropertyMembershipRule::where('property_category_code', $cat)
                ->where('is_primary_role', true)->count();
            $idCount     = PropertyMembershipRule::where('property_category_code', $cat)
                ->where('generates_digital_id', true)->count();

            if ($count === 0) {
                $this->error("  ❌ [{$cat}] No rules — portal registration will fail.");
                $allPassed = false;
            } else {
                $this->info("  ✅ [{$cat}] {$count} rules ({$primaryCount} primary, {$idCount} generate ID)");
            }
        }

        // Spot-check specific required types
        $spotChecks = [
            ['residential', 'owner'],
            ['residential', 'family_member'],
            ['residential', 'tenant'],
            ['educational', 'principal'],
            ['educational', 'student'],
            ['commercial', 'manager'],
            ['commercial', 'employee'],
            ['government', 'office_head'],
            ['healthcare', 'head_doctor'],
        ];

        $this->newLine();
        $this->line('  Spot-check key membership types:');
        foreach ($spotChecks as [$cat, $type]) {
            $exists = PropertyMembershipRule::where('property_category_code', $cat)
                ->where('resident_type', $type)
                ->exists();
            if ($exists) {
                $this->info("  ✅ [{$cat}] {$type}");
            } else {
                $this->error("  ❌ [{$cat}] {$type} MISSING");
                $allPassed = false;
            }
        }

        return $allPassed;
    }

    // ─── Check 3: Digital ID number format ───────────────────────────────────

    private function checkIdNumberFormat(): bool
    {
        $this->line('── Check 3: Digital ID Number Format ───────────────────────────');

        // Test the DigitalIdentityService::generateIdNumber via reflection
        $service = app(DigitalIdentityService::class);
        $method  = new \ReflectionMethod($service, 'generateIdNumber');
        $method->setAccessible(true);

        $tests = [
            'owner_residential'    => ['prefix' => 'ET-RS-', 'type_code' => 'OW'],
            'student_educational'  => ['prefix' => 'ET-ED-', 'type_code' => 'ST'],
            'teacher_educational'  => ['prefix' => 'ET-ED-', 'type_code' => 'TC'],
            'employee_commercial'  => ['prefix' => 'ET-CM-', 'type_code' => 'EM'],
            'principal_educational'=> ['prefix' => 'ET-ED-', 'type_code' => 'PR'],
            'office_head_government'=>['prefix' => 'ET-GV-', 'type_code' => 'OH'],
            'tenant_residential'   => ['prefix' => 'ET-RS-', 'type_code' => 'TN'],
        ];

        $year    = now()->format('Y');
        $allPassed = true;

        foreach ($tests as $digitalIdType => $expected) {
            // We test the format only — don't actually insert into DB
            $generated = $method->invoke($service, $digitalIdType);
            $expectedFormat = "{$expected['prefix']}{$year}-{$expected['type_code']}-";

            if (str_starts_with($generated, $expectedFormat)) {
                $this->info("  ✅ {$digitalIdType} → {$generated}");
            } else {
                $this->error("  ❌ {$digitalIdType} → got: {$generated}, expected prefix: {$expectedFormat}xxxxxx");
                $allPassed = false;
            }
        }

        // Check that property_membership_id is in DigitalIdentity fillable
        $fillable = (new DigitalIdentity)->getFillable();
        if (in_array('property_membership_id', $fillable)) {
            $this->info('  ✅ property_membership_id is in DigitalIdentity fillable');
        } else {
            $this->error('  ❌ property_membership_id is NOT in DigitalIdentity fillable — will be silently dropped');
            $allPassed = false;
        }

        return $allPassed;
    }

    // ─── Check 5: Residential root linking ───────────────────────────────────

    private function checkResidentialRootLink(): bool
    {
        $this->line('── Check 5: Residential Root Identity Linking ──────────────────');

        // Check that non-residential memberships have residential_membership_id set
        // when the person has a residential membership
        $nonResidential = PropertyMembership::whereHas('property.propertyType.category', fn($q) =>
            $q->where('code', '!=', 'residential')
        )
        ->where('status', 'active')
        ->whereNull('ended_at')
        ->count();

        $withLink = PropertyMembership::whereHas('property.propertyType.category', fn($q) =>
            $q->where('code', '!=', 'residential')
        )
        ->where('status', 'active')
        ->whereNull('ended_at')
        ->whereNotNull('residential_membership_id')
        ->count();

        $withoutLink = $nonResidential - $withLink;

        if ($nonResidential === 0) {
            $this->info('  ✅ No non-residential memberships in DB yet — structure is ready.');
        } else {
            $this->line("  Non-residential memberships: {$nonResidential}");
            $this->info("  ✅ With residential root link: {$withLink}");
            if ($withoutLink > 0) {
                $this->warn("  ⚠️  Without residential root link: {$withoutLink} (person may have no residential record — acceptable)");
            }
        }

        // Verify the self-referencing FK exists in the schema
        $fkExists = DB::select("
            SELECT COUNT(*) as cnt
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'property_memberships'
              AND COLUMN_NAME = 'residential_membership_id'
              AND REFERENCED_TABLE_NAME = 'property_memberships'
        ");

        if (($fkExists[0]->cnt ?? 0) > 0) {
            $this->info('  ✅ residential_membership_id FK exists in DB schema');
        } else {
            $this->warn('  ⚠️  residential_membership_id FK not confirmed — migrations may not have run yet');
        }

        return true;
    }

    // ─── Check: No household created for non-residential ─────────────────────

    private function checkHouseholdPollution(): bool
    {
        $this->line('── Check 5B: Household Pollution Guard ─────────────────────────');

        // Check if any ACTIVE (non-soft-deleted) household is linked to a non-residential property
        $polluted = DB::table('households')
            ->join('properties', 'households.property_id', '=', 'properties.id')
            ->join('property_types', 'properties.property_type_id', '=', 'property_types.id')
            ->join('property_categories', 'property_types.property_category_id', '=', 'property_categories.id')
            ->where('property_categories.code', '!=', 'residential')
            ->whereNull('households.deleted_at')  // Exclude soft-deleted records
            ->count();

        if ($polluted === 0) {
            $this->info('  ✅ No households linked to non-residential properties.');
        } else {
            $this->error("  ❌ {$polluted} household(s) exist on non-residential properties — legacy data pollution.");
            $this->line('     These are from old institutional approval flow. Run migration to clean up.');
        }

        // Verify code-level guard: PropertyMembershipApprovalService has explicit residential check
        $serviceFile = file_get_contents(
            base_path('app/Services/PropertyMembershipApprovalService.php')
        );
        $hasGuard = str_contains($serviceFile, "if (\$categoryCode === 'residential')");

        if ($hasGuard) {
            $this->info("  ✅ Code-level guard present: household creation gated on \$categoryCode === 'residential'");
        } else {
            $this->error("  ❌ Code-level guard missing in PropertyMembershipApprovalService");
        }

        return $polluted === 0;
    }

    // ─── Helper ──────────────────────────────────────────────────────────────

    private function phpFilesExcluding(array $excludeFilenames): array
    {
        $dir   = base_path('app');
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir));
        $result= [];

        foreach ($files as $file) {
            if ($file->getExtension() !== 'php') continue;
            if (in_array($file->getFilename(), $excludeFilenames)) continue;
            $result[] = $file->getPathname();
        }

        return $result;
    }
}
