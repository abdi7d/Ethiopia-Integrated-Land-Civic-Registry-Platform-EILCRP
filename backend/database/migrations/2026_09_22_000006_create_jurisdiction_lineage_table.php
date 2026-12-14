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
        Schema::create('jurisdiction_lineage', function (Blueprint $table) {
            $table->id();
            $table->char('public_id', 36)->unique();
            $table->foreignId('predecessor_jurisdiction_id')->constrained('jurisdictions')->cascadeOnDelete();
            $table->foreignId('successor_jurisdiction_id')->constrained('jurisdictions')->cascadeOnDelete();
            $table->string('relation_type', 50); // renamed_to, reclassified_as, reparented_to, merged_into, split_into, partially_transferred_to, succeeded_by, absorbed_by, dissolved_into
            $table->foreignId('change_order_id')->nullable()->constrained('jurisdiction_change_orders')->nullOnDelete();
            $table->geometry('transferred_geometry', subtype: 'polygon', srid: 4326)->nullable();
            $table->json('transferred_geojson')->nullable();
            $table->decimal('transferred_area_percentage', 5, 2)->nullable();
            $table->date('effective_date');
            $table->string('legal_reference', 255)->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['predecessor_jurisdiction_id', 'relation_type'], 'idx_jl_pred_rel');
            $table->index(['successor_jurisdiction_id', 'relation_type'], 'idx_jl_succ_rel');
            $table->index('effective_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jurisdiction_lineage');
    }
};
