<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add POLYGON geometry column to jurisdictions table.
     * Jurisdictions are administrative polygons (woredas, kebeles, garees).
     */
    public function up(): void
    {
        if (!Schema::hasColumn('jurisdictions', 'jurisdiction_geometry')) {
            Schema::table('jurisdictions', function (Blueprint $table) {
                $table->geometry('jurisdiction_geometry')->nullable()->after('boundary_geojson');
            });
        }

        if (!Schema::hasColumn('jurisdictions', 'jurisdiction_centroid')) {
            Schema::table('jurisdictions', function (Blueprint $table) {
                $table->geometry('jurisdiction_centroid')->nullable()->after('jurisdiction_geometry');
            });
        }

        // Populate centroid from existing lat/lng
        DB::statement("
            UPDATE jurisdictions
            SET jurisdiction_centroid = ST_GeomFromText(CONCAT('POINT(', longitude, ' ', latitude, ')'))
            WHERE latitude IS NOT NULL
              AND longitude IS NOT NULL
              AND ABS(latitude) <= 90
              AND ABS(longitude) <= 180
        ");

        // Populate geometry from jurisdiction_profiles.boundary_wkt where available
        if (Schema::hasTable('jurisdiction_profiles') && Schema::hasColumn('jurisdiction_profiles', 'boundary_wkt')) {
            DB::statement("
                UPDATE jurisdictions j
                INNER JOIN jurisdiction_profiles jp ON jp.jurisdiction_id = j.id
                SET j.jurisdiction_geometry = ST_GeomFromText(jp.boundary_wkt)
                WHERE jp.boundary_wkt IS NOT NULL
                  AND jp.boundary_wkt != ''
                  AND j.jurisdiction_geometry IS NULL
                  AND (jp.boundary_wkt LIKE 'POLYGON%' OR jp.boundary_wkt LIKE 'MULTIPOLYGON%')
            ");
        }
    }

    public function down(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $columnsToDrop = array_filter(['jurisdiction_geometry', 'jurisdiction_centroid'], fn($col) => Schema::hasColumn('jurisdictions', $col));
            if (!empty($columnsToDrop)) {
                $table->dropColumn($columnsToDrop);
            }
        });
    }
};
