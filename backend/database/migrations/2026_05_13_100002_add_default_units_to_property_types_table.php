<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            // JSON array of unit templates, e.g.:
            // [{"unit_number":"101","unit_type":"residential","floor_number":1,"area_sqm":null}]
            // Used to auto-create units when a property of this type is registered.
            $table->json('default_units')->nullable()->after('supports_units');
        });
    }

    public function down(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            $table->dropColumn('default_units');
        });
    }
};
