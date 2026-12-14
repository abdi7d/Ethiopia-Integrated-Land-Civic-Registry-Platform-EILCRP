<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $table) {
            $table->id();
            $table->string('address_code')->unique();
            $table->foreignId('jurisdiction_id')->constrained('jurisdictions');
            $table->foreignId('road_id')->nullable()->constrained('roads');
            $table->foreignId('block_id')->nullable()->constrained('blocks');
            $table->foreignId('property_id')->nullable()->constrained('properties');
            $table->foreignId('unit_id')->nullable()->constrained('property_units');
            $table->string('address_line_1');
            $table->string('address_line_2')->nullable();
            $table->enum('address_type', ['property', 'school', 'business', 'government_office', 'citizen_address'])->default('property');
            $table->timestamps();

            $table->index('address_code');
            $table->index('jurisdiction_id');
            $table->index('address_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('addresses');
    }
};
