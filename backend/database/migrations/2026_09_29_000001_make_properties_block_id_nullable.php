<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('properties') && Schema::hasColumn('properties', 'block_id')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->unsignedBigInteger('block_id')->nullable()->default(null)->change();
            });
        }

        if (Schema::hasTable('roads') && Schema::hasColumn('roads', 'jurisdiction_id')) {
            Schema::table('roads', function (Blueprint $table) {
                $table->unsignedBigInteger('jurisdiction_id')->nullable()->default(null)->change();
            });
        }

        if (Schema::hasTable('road_jurisdiction') && Schema::hasColumn('road_jurisdiction', 'jurisdiction_id')) {
            Schema::table('road_jurisdiction', function (Blueprint $table) {
                $table->unsignedBigInteger('jurisdiction_id')->nullable()->default(null)->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('road_jurisdiction') && Schema::hasColumn('road_jurisdiction', 'jurisdiction_id')) {
            Schema::table('road_jurisdiction', function (Blueprint $table) {
                $table->unsignedBigInteger('jurisdiction_id')->nullable(false)->change();
            });
        }

        if (Schema::hasTable('roads') && Schema::hasColumn('roads', 'jurisdiction_id')) {
            Schema::table('roads', function (Blueprint $table) {
                $table->unsignedBigInteger('jurisdiction_id')->nullable(false)->change();
            });
        }

        if (Schema::hasTable('properties') && Schema::hasColumn('properties', 'block_id')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->unsignedBigInteger('block_id')->nullable(false)->change();
            });
        }
    }
};
