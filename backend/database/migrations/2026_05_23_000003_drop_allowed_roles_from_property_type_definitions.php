<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('property_type_definitions', function (Blueprint $table) {
            $table->dropColumn('allowed_roles');
        });
    }

    public function down(): void
    {
        Schema::table('property_type_definitions', function (Blueprint $table) {
            $table->json('allowed_roles')->nullable();
        });
    }
};
