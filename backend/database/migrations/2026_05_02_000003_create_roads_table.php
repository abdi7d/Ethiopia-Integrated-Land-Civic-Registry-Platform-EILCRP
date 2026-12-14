<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roads', function (Blueprint $table) {
            $table->id();

            // The jurisdiction (woreda or sub_city) that administers this road
            $table->unsignedBigInteger('jurisdiction_id');

            // Road hierarchy: main → district → block → lane
            // null = this is a top-level road in its jurisdiction
            $table->unsignedBigInteger('parent_road_id')->nullable();

            $table->string('name');

            // Enum enforced at DB level — 4 fixed system values.
            // Adding a 5th type = one-line enum migration, not a lookup table row.
            $table->enum('road_type', [
                'main',      // Primary road through the area
                'district',  // Secondary connecting road
                'block',     // Road running along/between blocks
                'lane',      // Small lane or alley
            ]);

            $table->string('code', 30)->nullable(); // e.g. GL-MAIN-01 — optional formal code

            $table->text('description')->nullable();

            // WKT geometry placeholder — non-breaking path to PostGIS upgrade.
            // Future: add geometry LINESTRING column, migrate data, drop this column.
            // e.g. "LINESTRING(38.7 8.9, 38.75 8.95, 38.8 9.0)"
            $table->string('geometry_wkt', 2000)->nullable();

            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('jurisdiction_id')
                  ->references('id')->on('jurisdictions')
                  ->cascadeOnDelete();

            // nullOnDelete — road survives parent road deletion (becomes a root road)
            $table->foreign('parent_road_id')
                  ->references('id')->on('roads')
                  ->nullOnDelete();

            $table->index('jurisdiction_id');
            $table->index('parent_road_id');
            $table->index('road_type');
            $table->index(['jurisdiction_id', 'road_type']); // filtered lookups
            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('roads');
    }
};
