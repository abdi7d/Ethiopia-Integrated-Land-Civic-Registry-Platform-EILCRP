<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blocks', function (Blueprint $table) {
            $table->id();

            // Terminal blokii/block jurisdiction (1:1 with blocks.jurisdiction_id).
            // Roads attach to ancestor jurisdictions (woreda / garee / kebele), not here.
            $table->unsignedBigInteger('jurisdiction_id');

            // Optional — which road this block sits on or along
            // nullOnDelete: block survives road deletion
            $table->unsignedBigInteger('road_id')->nullable();

            $table->string('name');          // Human-readable: "Block A", "Block 02"
            $table->string('code', 10);      // Short code used in house address: B01, B02

            // Parent admin path for property codes (woreda/garee prefix, no blokii segment).
            // Rebuilt by RebuildJurisdictionPathTree when an ancestor jurisdiction renames.
            $table->string('full_path_code', 120)->nullable();

            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('jurisdiction_id')
                  ->references('id')->on('jurisdictions')
                  ->cascadeOnDelete();

            $table->foreign('road_id')
                  ->references('id')->on('roads')
                  ->nullOnDelete();

            // Block code unique within its terminal jurisdiction (blokii/block).
            $table->unique(['jurisdiction_id', 'code'], 'blocks_jurisdiction_code_unique');

            $table->index('jurisdiction_id');
            $table->index('road_id');
            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blocks');
    }
};
