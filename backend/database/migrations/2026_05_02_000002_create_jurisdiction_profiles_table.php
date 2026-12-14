<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jurisdiction_profiles', function (Blueprint $table) {
            $table->id();

            // One-to-one with jurisdictions — not every jurisdiction needs a profile
            $table->foreignId('jurisdiction_id')
                  ->unique()
                  ->constrained()
                  ->cascadeOnDelete();

            // Geography — centroid point of the jurisdiction
            $table->decimal('centroid_lat', 10, 7)->nullable();
            $table->decimal('centroid_lng', 10, 7)->nullable();

            // Area & elevation
            $table->decimal('area_km2', 10, 4)->nullable();
            $table->unsignedSmallInteger('elevation_m')->nullable();

            // Demographics
            $table->unsignedBigInteger('population')->nullable();
            $table->unsignedSmallInteger('population_year')->nullable(); // year the census was taken

            // Borders — stored as name strings, not FK references.
            // FK references would break if a bordering jurisdiction is renamed or deleted.
            // e.g. ["Sebeta Sub-city", "Burayu Sub-city"]
            $table->json('bordering_names')->nullable();

            // Boundary geometry — WKT string now, PostGIS POLYGON later.
            // Non-breaking upgrade path: add geometry column, migrate data, drop this column.
            // e.g. "POLYGON((38.7 8.9, 38.8 8.9, 38.8 9.0, 38.7 9.0, 38.7 8.9))"
            $table->longText('boundary_wkt')->nullable();

            // Administrative metadata
            $table->unsignedSmallInteger('established_year')->nullable();
            $table->string('timezone', 50)->default('Africa/Addis_Ababa');

            // Data governance — where this data came from
            $table->string('data_source', 200)->nullable(); // e.g. "CSA 2007 Census"

            $table->timestamps();
            $table->softDeletes();

            $table->index('population');
            $table->index('population_year');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jurisdiction_profiles');
    }
};
