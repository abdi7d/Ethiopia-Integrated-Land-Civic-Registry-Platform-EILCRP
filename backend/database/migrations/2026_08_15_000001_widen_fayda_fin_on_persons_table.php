<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->string('fayda_fin', 64)->nullable()->change();
            $table->string('kebele_id_number', 64)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->string('fayda_fin', 12)->nullable()->change();
            $table->string('kebele_id_number', 32)->nullable()->change();
        });
    }
};
