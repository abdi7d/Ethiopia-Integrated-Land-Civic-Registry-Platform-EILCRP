<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add POINT geometry column to properties table.
     * Properties are individual parcels — stored as a GPS point.
     */
    public function up(): void
    {
        if (!Schema::hasColumn('properties', 'property_location')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->geometry('property_location')->nullable()->after('longitude');
            });
        }

        // Populate from existing lat/lng
        DB::statement("
            UPDATE properties
            SET property_location = ST_GeomFromText(CONCAT('POINT(', longitude, ' ', latitude, ')'))
            WHERE latitude IS NOT NULL
              AND longitude IS NOT NULL
              AND ABS(latitude) <= 90
              AND ABS(longitude) <= 180
              AND properties.deleted_at IS NULL
        ");
    }

    public function down(): void
    {
        if (Schema::hasColumn('properties', 'property_location')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->dropColumn('property_location');
            });
        }
    }
};
