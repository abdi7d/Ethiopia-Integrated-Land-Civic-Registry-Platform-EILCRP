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
        Schema::table('residents', function (Blueprint $blueprint) {
            $blueprint->unsignedBigInteger('person_id')->nullable()->after('id');
            $blueprint->foreign('person_id')->references('id')->on('persons')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('residents', function (Blueprint $blueprint) {
            $blueprint->dropForeign(['person_id']);
            $blueprint->dropColumn('person_id');
        });
    }
};
