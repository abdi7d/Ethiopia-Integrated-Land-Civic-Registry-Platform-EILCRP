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
        Schema::table('roads', function (Blueprint $table) {
            $table->decimal('start_latitude', 10, 8)->nullable()->after('description');
            $table->decimal('start_longitude', 11, 8)->nullable()->after('start_latitude');
            $table->decimal('end_latitude', 10, 8)->nullable()->after('start_longitude');
            $table->decimal('end_longitude', 11, 8)->nullable()->after('end_latitude');
            $table->integer('distance_meters')->nullable()->after('end_longitude');
            $table->string('direction', 50)->nullable()->after('distance_meters');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('roads', function (Blueprint $table) {
            $table->dropColumn([
                'start_latitude',
                'start_longitude',
                'end_latitude',
                'end_longitude',
                'distance_meters',
                'direction'
            ]);
        });
    }
};
