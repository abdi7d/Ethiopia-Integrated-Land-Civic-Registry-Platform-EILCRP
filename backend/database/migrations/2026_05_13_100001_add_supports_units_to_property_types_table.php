<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            // Whether properties of this type support multiple units (apartments, office blocks, etc.)
            // When true, new properties of this type will have is_multi_unit = true automatically.
            $table->boolean('supports_units')->default(false)->after('is_active');
        });
    }

    public function down(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            $table->dropColumn('supports_units');
        });
    }
};
