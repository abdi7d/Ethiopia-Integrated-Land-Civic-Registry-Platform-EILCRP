<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            // Stores GeoJSON boundary (Polygon / MultiPolygon / FeatureCollection)
            // for spatial rendering and future spatial queries.
            $table->json('boundary_geojson')->nullable()->after('longitude');
        });
    }

    public function down(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->dropColumn('boundary_geojson');
        });
    }
};
