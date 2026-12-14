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
        Schema::create('jurisdiction_hierarchy_versions', function (Blueprint $table) {
            $table->id();
            $table->char('public_id', 36)->unique();
            $table->foreignId('child_jurisdiction_id')->constrained('jurisdictions')->cascadeOnDelete();
            $table->foreignId('parent_jurisdiction_id')->nullable()->constrained('jurisdictions')->nullOnDelete();
            $table->foreignId('jurisdiction_type_id')->constrained('jurisdiction_types')->cascadeOnDelete();
            $table->foreignId('change_order_id')->nullable()->constrained('jurisdiction_change_orders')->nullOnDelete();
            $table->string('name_snapshot', 255);
            $table->string('code_snapshot', 50);
            $table->string('full_path_snapshot', 500)->nullable();
            $table->string('full_path_code_snapshot', 500)->nullable();
            $table->dateTime('effective_from');
            $table->dateTime('effective_to')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedBigInteger('revision')->default(1);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['child_jurisdiction_id', 'is_active'], 'idx_jhv_child_active');
            $table->index(['child_jurisdiction_id', 'effective_from', 'effective_to'], 'idx_jhv_child_dates');
            $table->index(['parent_jurisdiction_id', 'is_active'], 'idx_jhv_parent_active');
            $table->index('is_active');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jurisdiction_hierarchy_versions');
    }
};
