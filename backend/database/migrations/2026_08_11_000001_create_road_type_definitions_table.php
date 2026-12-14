<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('road_type_definitions', function (Blueprint $table) {
            $table->id();

            // Machine-readable key used in roads.road_type — e.g. 'main', 'highway', 'access'
            $table->string('code', 30)->unique();

            // Human-readable label shown in dropdowns — e.g. 'Main Road', 'Highway'
            $table->string('label', 100);

            // Hierarchy depth: 0 = top tier (no parent), 1 = second tier, etc.
            // Admin-defined — not enforced at DB level, used for display ordering.
            $table->unsignedTinyInteger('level')->default(0);

            // Hex color for UI badge — e.g. '#2563eb'
            $table->string('color', 7)->nullable();

            // Which road type codes are valid parents for this type.
            // Empty array = top-level (no parent allowed).
            // e.g. ["main", "district"]
            $table->json('allowed_parent_codes')->nullable();

            // Short prefix used for auto-generating road codes — e.g. 'MAIN', 'BLK'
            $table->string('code_prefix', 10)->nullable();

            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index('is_active');
            $table->index('sort_order');
        });

        // Change roads.road_type from ENUM to VARCHAR so any admin-defined type can be used
        Schema::table('roads', function (Blueprint $table) {
            $table->string('road_type', 30)->change();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('road_type_definitions');

        Schema::table('roads', function (Blueprint $table) {
            $table->enum('road_type', ['main', 'district', 'block', 'lane'])->change();
        });
    }
};
