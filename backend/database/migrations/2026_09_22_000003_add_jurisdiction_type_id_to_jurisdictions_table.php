<?php

use App\Models\Jurisdiction;
use App\Models\JurisdictionType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            if (!Schema::hasColumn('jurisdictions', 'jurisdiction_type_id')) {
                $table->foreignId('jurisdiction_type_id')
                    ->nullable()
                    ->after('type')
                    ->constrained('jurisdiction_types')
                    ->nullOnDelete();
                
                $table->index('jurisdiction_type_id');
            }
        });

        // Backfill jurisdiction_type_id based on matching type string code
        $types = DB::table('jurisdiction_types')->pluck('id', 'code');
        foreach ($types as $code => $typeId) {
            DB::table('jurisdictions')
                ->where('type', $code)
                ->whereNull('jurisdiction_type_id')
                ->update(['jurisdiction_type_id' => $typeId]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->dropForeign(['jurisdiction_type_id']);
            $table->dropIndex(['jurisdiction_type_id']);
            $table->dropColumn('jurisdiction_type_id');
        });
    }
};
