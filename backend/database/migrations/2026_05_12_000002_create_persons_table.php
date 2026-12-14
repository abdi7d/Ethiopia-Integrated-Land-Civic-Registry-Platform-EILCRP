<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('persons', function (Blueprint $table) {
            $table->id();
            $table->string('first_name', 100);
            $table->string('middle_name', 100)->nullable();   // father's name
            $table->string('last_name', 100)->nullable();     // grandfather's name
            $table->enum('gender', ['male','female']);
            $table->date('date_of_birth')->nullable();
            $table->year('birth_year_approx')->nullable();    // fallback if full DoB unknown
            $table->string('phone', 20)->nullable();
            $table->string('photo_path')->nullable();
            $table->string('nationality', 50)->default('ethiopian');
            $table->string('fayda_fin', 12)->nullable()->unique(); // Phase 2 — column exists now
            $table->string('kebele_id_number', 100)->nullable();
            $table->enum('verification_level', [
                'unverified','self_declared','document_verified','government_verified'
            ])->default('unverified');
            $table->enum('status', ['active','deceased','missing'])->default('active');
            $table->foreignId('registered_by')->nullable()->nullOnDelete()->constrained('users');
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('persons');
    }
};
