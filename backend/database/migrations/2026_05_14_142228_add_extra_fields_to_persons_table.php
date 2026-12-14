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
        Schema::table('persons', function (Blueprint $table) {
            $table->string('mother_name')->nullable()->after('nationality');
            $table->string('birth_place')->nullable()->after('mother_name');
            $table->string('occupation')->nullable()->after('birth_place');
            $table->string('marital_status')->nullable()->after('occupation');
        });
    }

    public function down(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->dropColumn(['mother_name', 'birth_place', 'occupation', 'marital_status']);
        });
    }
};
