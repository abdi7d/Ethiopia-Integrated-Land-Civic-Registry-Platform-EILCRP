<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create property_type_resident_types pivot table.
     * 
     * This table defines which resident types are allowed for each property type definition.
     * Enables dynamic, scalable resident type management without hardcoding.
     * 
     * Example:
     * - Residential property type allows: owner, family_member, tenant, relative
     * - Educational property type allows: owner, student, employee, staff
     * - Commercial property type allows: owner, employee, manager
     */
    public function up(): void
    {
        Schema::create('property_type_resident_types', function (Blueprint $table) {
            $table->id();
            
            // Foreign key to property_type_definitions
            $table->foreignId('property_type_definition_id')
                ->constrained('property_type_definitions')
                ->cascadeOnDelete();
            
            // Resident type (e.g., 'owner', 'family_member', 'tenant', 'student', 'employee')
            $table->string('resident_type', 50);
            
            // Human-readable description
            $table->text('description')->nullable();
            
            // Whether this resident type requires admin approval
            $table->boolean('requires_approval')->default(true);
            
            $table->timestamps();
            
            // Unique constraint: each property type can have each resident type only once
            $table->unique(['property_type_definition_id', 'resident_type'], 
                'unique_property_type_resident_type');
            
            // Indexes for fast lookups
            $table->index('property_type_definition_id');
            $table->index('resident_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_type_resident_types');
    }
};
