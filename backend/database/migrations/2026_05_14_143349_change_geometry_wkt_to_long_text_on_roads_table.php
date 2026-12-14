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
            // Change geometry_wkt to longText to support very long LINESTRINGs
            $table->longText('geometry_wkt')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('roads', function (Blueprint $table) {
            // Revert back to string with 2000 chars (original migration limit)
            $table->string('geometry_wkt', 2000)->change();
        });
    }
};
