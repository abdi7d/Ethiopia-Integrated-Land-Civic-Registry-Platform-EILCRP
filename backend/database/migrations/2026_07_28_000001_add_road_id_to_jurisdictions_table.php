<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->unsignedBigInteger('road_id')->nullable()->after('parent_id');

            $table->foreign('road_id')
                  ->references('id')->on('roads')
                  ->nullOnDelete();

            $table->index('road_id');
        });
    }

    public function down(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->dropForeign(['road_id']);
            $table->dropColumn('road_id');
        });
    }
};
