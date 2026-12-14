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
        Schema::table('jurisdiction_types', function (Blueprint $table) {
            $table->string('code_prefix', 10)->nullable()->after('level');
            $table->unsignedSmallInteger('code_padding')->default(2)->after('code_prefix');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('jurisdiction_types', function (Blueprint $table) {
            $table->dropColumn(['code_prefix', 'code_padding']);
        });
    }
};
