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
        // 1. Create jurisdiction_types table
        Schema::create('jurisdiction_types', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name', 100);
            $table->string('name_om', 100)->nullable();
            $table->unsignedInteger('level')->default(1);
            $table->boolean('is_terminal')->default(false);
            $table->string('icon', 50)->nullable();
            $table->string('color', 30)->nullable();
            $table->string('dot_color', 30)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['level', 'is_active']);
        });

        // 2. Create jurisdiction_type_rules table (allowed parent-child mappings)
        Schema::create('jurisdiction_type_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('parent_type_id')->constrained('jurisdiction_types')->cascadeOnDelete();
            $table->foreignId('child_type_id')->constrained('jurisdiction_types')->cascadeOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['parent_type_id', 'child_type_id'], 'jurisdiction_rules_parent_child_unique');
            $table->index(['parent_type_id', 'is_active']);
            $table->index(['child_type_id', 'is_active']);
        });

        // 3. Add composite performance indexes to jurisdictions table if not already existing
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->index(['parent_id', 'is_active'], 'idx_jurisdictions_parent_active');
            $table->index(['type', 'is_active'], 'idx_jurisdictions_type_active');
            $table->index('full_path_code', 'idx_jurisdictions_full_path_code');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->dropIndex('idx_jurisdictions_parent_active');
            $table->dropIndex('idx_jurisdictions_type_active');
            $table->dropIndex('idx_jurisdictions_full_path_code');
        });

        Schema::dropIfExists('jurisdiction_type_rules');
        Schema::dropIfExists('jurisdiction_types');
    }
};
