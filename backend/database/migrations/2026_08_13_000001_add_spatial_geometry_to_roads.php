<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add spatial geometry column to roads table.
     * Stores line geometry for GIS spatial map rendering and road calculations.
     */
    public function up(): void
    {
        if (!Schema::hasColumn('roads', 'road_geometry')) {
            Schema::table('roads', function (Blueprint $table) {
                $table->geometry('road_geometry')->nullable()->after('geometry_wkt');
            });
        }

        // Populate road_geometry from geometry_wkt when available
        if (Schema::hasColumn('roads', 'geometry_wkt')) {
            DB::statement("
                UPDATE roads
                SET road_geometry = ST_GeomFromText(geometry_wkt)
                WHERE geometry_wkt IS NOT NULL
                  AND geometry_wkt != ''
                  AND geometry_wkt LIKE 'LINESTRING%'
            ");
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('roads', 'road_geometry')) {
            Schema::table('roads', function (Blueprint $table) {
                $table->dropColumn('road_geometry');
            });
        }
    }
};
