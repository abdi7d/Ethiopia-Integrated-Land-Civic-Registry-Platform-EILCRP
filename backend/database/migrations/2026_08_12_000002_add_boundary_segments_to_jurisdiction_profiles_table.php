<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $table->json('boundary_segments')->nullable()->after('bordering_names');
        });
    }

    public function down(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $table->dropColumn('boundary_segments');
        });
    }
};
