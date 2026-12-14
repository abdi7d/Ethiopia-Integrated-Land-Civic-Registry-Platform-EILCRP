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
        Schema::create('jurisdiction_boundary_neighbors', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('jurisdiction_boundary_version_id');
            $table->unsignedBigInteger('neighbor_jurisdiction_boundary_version_id');
            $table->enum('relation_type', ['shared_edge', 'point_touch'])->default('shared_edge');
            $table->decimal('shared_length_meters', 12, 2)->nullable();
            $table->timestamp('computed_at')->useCurrent();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('verification_status', ['auto_calculated', 'field_verified', 'disputed'])->default('auto_calculated');
            $table->timestamps();

            $table->foreign('jurisdiction_boundary_version_id', 'jbn_version_id_fk')
                ->references('id')
                ->on('jurisdiction_boundary_versions')
                ->cascadeOnDelete();

            $table->foreign('neighbor_jurisdiction_boundary_version_id', 'jbn_neighbor_version_id_fk')
                ->references('id')
                ->on('jurisdiction_boundary_versions')
                ->cascadeOnDelete();

            $table->index(['jurisdiction_boundary_version_id', 'relation_type'], 'jbn_version_relation_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jurisdiction_boundary_neighbors');
    }
};
