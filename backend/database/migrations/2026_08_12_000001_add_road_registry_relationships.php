<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Fix 1: Add road_id to properties (Property ↔ Road direct link).
     * Fix 2: Create block_road pivot (Block ↔ Road many-to-many).
     * Fix 5: Deprecate jurisdictions.road_id (keep column, stop using it).
     */
    public function up(): void
    {
        // ── Fix 1: Property → Road ────────────────────────────────────────────
        Schema::table('properties', function (Blueprint $table) {
            $table->unsignedBigInteger('road_id')->nullable()->after('block_id');
            $table->foreign('road_id')
                  ->references('id')->on('roads')
                  ->nullOnDelete();
            $table->index('road_id');
        });

        // ── Fix 2: block_road pivot (Block ↔ Road M:M) ────────────────────────
        Schema::create('block_road', function (Blueprint $table) {
            $table->id();
            $table->foreignId('block_id')
                  ->constrained('blocks')
                  ->cascadeOnDelete();
            $table->foreignId('road_id')
                  ->constrained('roads')
                  ->cascadeOnDelete();
            // is_primary: the road that is the "main" access road for this block.
            // Matches blocks.road_id for the primary road.
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->unique(['block_id', 'road_id']);
            $table->index('road_id');
            $table->index(['block_id', 'is_primary']);
        });

        // ── Backfill block_road from existing blocks.road_id ──────────────────
        $blocks = DB::table('blocks')
            ->whereNotNull('road_id')
            ->get(['id', 'road_id', 'created_at', 'updated_at']);

        $now = now();
        $rows = [];
        foreach ($blocks as $block) {
            $rows[] = [
                'block_id'   => $block->id,
                'road_id'    => $block->road_id,
                'is_primary' => true,
                'created_at' => $block->created_at ?? $now,
                'updated_at' => $block->updated_at ?? $now,
            ];
        }

        if (! empty($rows)) {
            DB::table('block_road')->insertOrIgnore($rows);
        }

        // ── Backfill properties.road_id from block.road_id ────────────────────
        // For existing properties, auto-fill road_id from their block's primary road
        DB::statement('
            UPDATE properties p
            INNER JOIN blocks b ON b.id = p.block_id
            SET p.road_id = b.road_id
            WHERE b.road_id IS NOT NULL
              AND p.road_id IS NULL
              AND p.deleted_at IS NULL
        ');
    }

    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropForeign(['road_id']);
            $table->dropColumn('road_id');
        });

        Schema::dropIfExists('block_road');
    }
};
