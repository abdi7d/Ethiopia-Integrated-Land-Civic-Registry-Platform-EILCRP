<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->unsignedInteger('total_floors')->nullable()->after('longitude');
            $table->unsignedInteger('year_of_construction')->nullable()->after('total_floors');
            $table->string('water_utility_id', 50)->nullable()->after('year_of_construction');
            $table->string('electricity_utility_id', 50)->nullable()->after('water_utility_id');
            $table->string('boundary_map_path')->nullable()->after('electricity_utility_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn([
                'total_floors',
                'year_of_construction',
                'water_utility_id',
                'electricity_utility_id',
                'boundary_map_path',
            ]);
        });
    }
};
