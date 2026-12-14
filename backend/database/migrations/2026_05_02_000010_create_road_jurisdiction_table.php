<?php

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
        Schema::create('road_jurisdiction', function (Blueprint $table) {
            $table->id();
            $table->foreignId('road_id')->constrained('roads')->cascadeOnDelete();
            $table->foreignId('jurisdiction_id')->constrained('jurisdictions')->cascadeOnDelete();
            $table->unsignedInteger('sequence')->default(1);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->unique(['road_id', 'jurisdiction_id']);
            $table->index('jurisdiction_id'); // Hot path for jurisdiction -> roads subtree lookup
            $table->index(['road_id', 'sequence']);
        });

        // Backfill existing roads into pivot table with is_primary = true
        $roads = DB::table('roads')->whereNotNull('jurisdiction_id')->get(['id', 'jurisdiction_id', 'created_at', 'updated_at']);
        $now = now();

        $rows = [];
        foreach ($roads as $road) {
            $rows[] = [
                'road_id'         => $road->id,
                'jurisdiction_id' => $road->jurisdiction_id,
                'sequence'        => 1,
                'is_primary'      => true,
                'created_at'      => $road->created_at ?? $now,
                'updated_at'      => $road->updated_at ?? $now,
            ];
        }

        if (! empty($rows)) {
            DB::table('road_jurisdiction')->insert($rows);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('road_jurisdiction');
    }
};
