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
            if (!Schema::hasColumn('properties', 'land_area_sqm')) {
                $table->decimal('land_area_sqm', 10, 2)->nullable()->after('longitude');
            }
            if (!Schema::hasColumn('properties', 'basement_floors')) {
                $table->unsignedTinyInteger('basement_floors')->nullable()->default(0)->after('total_floors');
            }
            if (!Schema::hasColumn('properties', 'structure_type')) {
                $table->string('structure_type', 50)->nullable()->after('year_of_construction');
            }
            if (!Schema::hasColumn('properties', 'physical_condition')) {
                $table->string('physical_condition', 50)->nullable()->after('structure_type');
            }
            if (!Schema::hasColumn('properties', 'construction_status')) {
                $table->string('construction_status', 50)->nullable()->after('physical_condition');
            }
        });

        Schema::table('property_units', function (Blueprint $table) {
            if (!Schema::hasColumn('property_units', 'unit_name')) {
                $table->string('unit_name', 100)->nullable()->after('unit_number');
            }
            if (!Schema::hasColumn('property_units', 'room_count')) {
                $table->unsignedTinyInteger('room_count')->nullable()->after('area_sqm');
            }
            if (!Schema::hasColumn('property_units', 'bathroom_count')) {
                $table->unsignedTinyInteger('bathroom_count')->nullable()->after('room_count');
            }
            if (!Schema::hasColumn('property_units', 'sub_meter_water')) {
                $table->string('sub_meter_water', 50)->nullable()->after('bathroom_count');
            }
            if (!Schema::hasColumn('property_units', 'sub_meter_electricity')) {
                $table->string('sub_meter_electricity', 50)->nullable()->after('sub_meter_water');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn([
                'land_area_sqm',
                'basement_floors',
                'structure_type',
                'physical_condition',
                'construction_status',
            ]);
        });

        Schema::table('property_units', function (Blueprint $table) {
            $table->dropColumn([
                'unit_name',
                'room_count',
                'bathroom_count',
                'sub_meter_water',
                'sub_meter_electricity',
            ]);
        });
    }
};
