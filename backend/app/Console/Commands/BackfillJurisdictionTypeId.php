<?php

namespace App\Console\Commands;

use App\Models\Jurisdiction;
use App\Models\JurisdictionType;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class BackfillJurisdictionTypeId extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'jsrp:backfill-jurisdiction-type-id {--chunk=500 : The number of records to process per batch} {--verify : Run verification checks only}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Idempotently backfill jurisdiction_type_id foreign keys based on jurisdiction type string codes.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Starting JSRP Jurisdiction Type ID Backfill...');

        if ($this->option('verify')) {
            return $this->verifyRecords();
        }

        $typeMap = JurisdictionType::pluck('id', 'code')->toArray();
        $chunkSize = (int) $this->option('chunk');

        $unassignedCount = Jurisdiction::whereNull('jurisdiction_type_id')->count();
        $this->info("Found {$unassignedCount} jurisdictions needing jurisdiction_type_id backfill.");

        if ($unassignedCount > 0) {
            $bar = $this->output->createProgressBar($unassignedCount);
            $bar->start();

            Jurisdiction::whereNull('jurisdiction_type_id')
                ->chunkById($chunkSize, function ($jurisdictions) use ($typeMap, $bar) {
                    DB::transaction(function () use ($jurisdictions, $typeMap, $bar) {
                        foreach ($jurisdictions as $jurisdiction) {
                            $typeId = $typeMap[$jurisdiction->type] ?? null;
                            if ($typeId) {
                                DB::table('jurisdictions')
                                    ->where('id', $jurisdiction->id)
                                    ->update(['jurisdiction_type_id' => $typeId]);
                            }
                            $bar->advance();
                        }
                    });
                });

            $bar->finish();
            $this->newLine();
            $this->info('Backfill batch completed.');
        }

        return $this->verifyRecords();
    }

    /**
     * Run verification queries to ensure 100% data integrity.
     */
    protected function verifyRecords(): int
    {
        $this->info('Verifying data integrity for jurisdiction_type_id...');

        $nullCount = Jurisdiction::whereNull('jurisdiction_type_id')->count();
        $mismatchedCount = DB::table('jurisdictions')
            ->join('jurisdiction_types', 'jurisdictions.jurisdiction_type_id', '=', 'jurisdiction_types.id')
            ->whereColumn('jurisdictions.type', '!=', 'jurisdiction_types.code')
            ->count();
        $totalJurisdictions = Jurisdiction::count();

        $this->table(
            ['Check', 'Result', 'Status'],
            [
                ['Total Jurisdictions', $totalJurisdictions, 'INFO'],
                ['Unassigned jurisdiction_type_id', $nullCount, $nullCount === 0 ? 'PASS' : 'FAIL'],
                ['Mismatched type string vs type ID', $mismatchedCount, $mismatchedCount === 0 ? 'PASS' : 'FAIL'],
            ]
        );

        if ($nullCount === 0 && $mismatchedCount === 0) {
            $this->info('✅ JSRP Jurisdiction Type ID verification PASSED with 100% integrity.');
            return Command::SUCCESS;
        }

        $this->error('❌ Data integrity verification failed.');
        return Command::FAILURE;
    }
}
