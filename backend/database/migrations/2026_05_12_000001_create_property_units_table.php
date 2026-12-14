<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('property_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->restrictOnDelete();
            $table->string('unit_number', 50);           // "Main", "101", "G-04"
            $table->enum('unit_type', ['residential','commercial','storage','mixed'])->default('residential');
            $table->tinyInteger('floor_number')->nullable();
            $table->decimal('area_sqm', 8, 2)->nullable();
            $table->enum('status', ['available','occupied','reserved','maintenance'])->default('available');
            $table->softDeletes();
            $table->timestamps();
            $table->unique(['property_id', 'unit_number']); // same "101" allowed in different buildings
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_units');
    }
};
