<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Change geometry_wkt from varchar(2000) to TEXT so that drawn roads
     * with many waypoints are not silently truncated or rejected.
     */
    public function up(): void
    {
        Schema::table('roads', function (Blueprint $table) {
            $table->text('geometry_wkt')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('roads', function (Blueprint $table) {
            $table->string('geometry_wkt', 2000)->nullable()->change();
        });
    }
};
