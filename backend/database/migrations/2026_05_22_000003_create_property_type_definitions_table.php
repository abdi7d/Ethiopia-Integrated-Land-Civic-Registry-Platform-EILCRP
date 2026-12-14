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
        Schema::create('property_type_definitions', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique(); // e.g., residential, school_primary
            $table->string('name');
            $table->enum('category', ['residential', 'institutional']);
            $table->json('field_schema')->nullable(); // JSON schema for dynamic fields
            $table->json('allowed_roles')->nullable(); // roles allowed to use this type
            $table->string('dashboard_route')->nullable(); // route name for dashboard
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_type_definitions');
    }
};
?>
