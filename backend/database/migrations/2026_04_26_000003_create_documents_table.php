<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->id();

            $table->string('name');

            // Unique machine-readable code — e.g. "NATIONAL_ID", "LAND_TITLE"
            // Used for programmatic lookups and deduplication
            $table->string('code')->unique();

            $table->string('issuing_authority')->nullable(); // e.g. "Ministry of Interior"

            // Whether citizens can upload a digital copy
            $table->boolean('is_uploadable')->default(true);

            // Default upload constraints (can be overridden per step in step_documents)
            $table->unsignedInteger('max_file_size_kb')->nullable();
            $table->json('allowed_file_types')->nullable(); // ["pdf", "jpg", "png"]

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documents');
    }
};
