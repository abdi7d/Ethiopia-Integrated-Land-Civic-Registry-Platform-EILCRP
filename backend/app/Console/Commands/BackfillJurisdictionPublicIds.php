<?php

namespace App\Console\Commands;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BackfillJurisdictionPublicIds extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'jsrp:backfill-public-ids {--chunk=500 : The number of records to process per batch} {--verify : Run verification checks only}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Idempotently backfill immutable UUID public_id and revision on jurisdictions and boundary versions.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Starting JSRP Public ID and Core Fields Backfill...');

        if ($this->option('verify')) {
            return $this->verifyRecords();
        }

        $chunkSize = (int) $this->option('chunk');

        // 1. Backfill Jurisdictions
        $jurisdictionCount = Jurisdiction::withoutGlobalScopes()->withTrashed()->whereNull('public_id')->count();
        $this->info("Found {$jurisdictionCount} jurisdictions needing public_id backfill.");

        if ($jurisdictionCount > 0) {
            $bar = $this->output->createProgressBar($jurisdictionCount);
            $bar->start();

            Jurisdiction::withoutGlobalScopes()->withTrashed()
                ->whereNull('public_id')
                ->chunkById($chunkSize, function ($jurisdictions) use ($bar) {
                    DB::transaction(function () use ($jurisdictions, $bar) {
                        foreach ($jurisdictions as $jurisdiction) {
                            $publicId = method_exists(Str::class, 'uuid7') 
                                ? (string) Str::uuid7() 
                                : (string) Str::orderedUuid();

                            DB::table('jurisdictions')
                                ->where('id', $jurisdiction->id)
                                ->update([
                                    'public_id'        => $publicId,
                                    'revision'         => $jurisdiction->revision ?: 1,
                                    'lifecycle_status' => $jurisdiction->lifecycle_status ?: 'published',
                                    'published_at'     => $jurisdiction->published_at ?: ($jurisdiction->created_at ?: now()),
                                ]);

                            $bar->advance();
                        }
                    });
                });

            $bar->finish();
            $this->newLine();
            $this->info('Jurisdiction backfill completed.');
        }

        // 2. Backfill Jurisdiction Boundary Versions
        $versionCount = JurisdictionBoundaryVersion::whereNull('public_id')->count();
        $this->info("Found {$versionCount} boundary versions needing public_id backfill.");

        if ($versionCount > 0) {
            $versionBar = $this->output->createProgressBar($versionCount);
            $versionBar->start();

            JurisdictionBoundaryVersion::whereNull('public_id')
                ->chunkById($chunkSize, function ($versions) use ($versionBar) {
                    DB::transaction(function () use ($versions, $versionBar) {
                        foreach ($versions as $version) {
                            $publicId = method_exists(Str::class, 'uuid7') 
                                ? (string) Str::uuid7() 
                                : (string) Str::orderedUuid();

                            DB::table('jurisdiction_boundary_versions')
                                ->where('id', $version->id)
                                ->update([
                                    'public_id' => $publicId,
                                ]);

                            $versionBar->advance();
                        }
                    });
                });

            $versionBar->finish();
            $this->newLine();
            $this->info('Boundary versions backfill completed.');
        }

        return $this->verifyRecords();
    }

    /**
     * Run verification queries to ensure 100% data integrity.
     */
    protected function verifyRecords(): int
    {
        $this->info('Verifying data integrity...');

        $nullJurisdictions = Jurisdiction::withoutGlobalScopes()->withTrashed()->whereNull('public_id')->count();
        $nullVersions = JurisdictionBoundaryVersion::withoutGlobalScopes()->whereNull('public_id')->count();
        $duplicateRows = DB::select('SELECT public_id, COUNT(*) as c FROM jurisdictions WHERE public_id IS NOT NULL GROUP BY public_id HAVING c > 1');
        $duplicatePublicIds = count($duplicateRows);

        $this->table(
            ['Check', 'Result', 'Status'],
            [
                ['Unassigned Jurisdiction public_id', $nullJurisdictions, $nullJurisdictions === 0 ? 'PASS' : 'FAIL'],
                ['Unassigned Boundary Version public_id', $nullVersions, $nullVersions === 0 ? 'PASS' : 'FAIL'],
                ['Duplicate public_id count', $duplicatePublicIds, $duplicatePublicIds === 0 ? 'PASS' : 'FAIL'],
            ]
        );

        if ($nullJurisdictions === 0 && $nullVersions === 0 && $duplicatePublicIds === 0) {
            $this->info('✅ JSRP Public ID verification PASSED with 100% integrity.');
            return Command::SUCCESS;
        }

        $this->error('❌ Data integrity verification failed.');
        return Command::FAILURE;
    }
}
