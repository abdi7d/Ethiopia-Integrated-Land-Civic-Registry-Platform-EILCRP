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
        Schema::create('residents', function (Blueprint $col) {
            $col->id();
            $col->string('first_name');
            $col->string('father_name');
            $col->string('grandfather_name');
            $col->string('nationality')->default('Ethiopian');
            $col->string('ethnicity')->nullable();
            $col->date('date_of_birth');
            $col->enum('gender', ['male', 'female']);
            $col->enum('marital_status', ['single', 'married', 'divorced', 'widowed']);
            $col->enum('tenancy_type', ['permanent', 'temporary'])->default('permanent');
            $col->string('occupation')->nullable();
            $col->string('employment_status')->nullable();
            $col->string('id_number')->nullable(); // National ID
            $col->string('digital_id')->nullable();
            $col->string('phone_number');
            
            $col->foreignId('property_id')->constrained('properties')->onDelete('cascade');
            
            $col->date('registered_date');
            $col->foreignId('registered_by')->constrained('users');
            
            $col->timestamps();
            $col->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('residents');
    }
};
