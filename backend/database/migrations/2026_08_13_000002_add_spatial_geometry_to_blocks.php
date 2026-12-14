<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add spatial geometry and centroid columns to blocks table.
     * Blocks are geographic polygons (land parcels / neighborhood boundaries).
     */
    public function up(): void
    {
        if (!Schema::hasColumn('blocks', 'block_geometry')) {
            Schema::table('blocks', function (Blueprint $table) {
                $table->geometry('block_geometry')->nullable()->after('longitude');
            });
        }

        if (!Schema::hasColumn('blocks', 'block_centroid')) {
            Schema::table('blocks', function (Blueprint $table) {
                $table->geometry('block_centroid')->nullable()->after('block_geometry');
            });
        }

        // Populate centroid from existing lat/lng
        DB::statement("
            UPDATE blocks
            SET block_centroid = ST_GeomFromText(CONCAT('POINT(', longitude, ' ', latitude, ')'))
            WHERE latitude IS NOT NULL
              AND longitude IS NOT NULL
        ");
    }

    public function down(): void
    {
        Schema::table('blocks', function (Blueprint $table) {
            $columnsToDrop = array_filter(['block_geometry', 'block_centroid'], fn($col) => Schema::hasColumn('blocks', $col));
            if (!empty($columnsToDrop)) {
                $table->dropColumn($columnsToDrop);
            }
        });
    }
};
