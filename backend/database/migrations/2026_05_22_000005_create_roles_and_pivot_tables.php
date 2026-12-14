<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Roles table (only create if it doesn't exist)
        if (!Schema::hasTable('roles')) {
            Schema::create('roles', function (Blueprint $table) {
                $table->id();
                $table->string('name')->unique();
                $table->string('description')->nullable();
                $table->timestamps();
            });
        }

        // Pivot table linking property_type_definitions to allowed roles
        // Drop if exists to avoid partial creation issues
        if (Schema::hasTable('property_type_definition_role')) {
            Schema::dropIfExists('property_type_definition_role');
        }
        Schema::create('property_type_definition_role', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_type_definition_id')->constrained('property_type_definitions', 'id', 'ptdr_pti_fk')->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('roles', 'id', 'ptdr_role_fk')->cascadeOnDelete();
            $table->unique(['property_type_definition_id', 'role_id'], 'ptdr_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_type_definition_role');
        Schema::dropIfExists('roles');
    }
};
?>
