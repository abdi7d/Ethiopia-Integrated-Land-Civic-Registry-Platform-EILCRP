<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_intake_fields', function (Blueprint $table) {
            $table->id();

            $table->foreignId('service_id')
                ->constrained('services')
                ->cascadeOnDelete();

            // Machine-readable key used as form field name, e.g. "full_name", "business_type"
            $table->string('field_key', 100);

            // Human-readable label shown on the form
            $table->string('label', 255);

            // The type of input to render
            $table->enum('field_type', [
                'text', 'textarea', 'number', 'date',
                'select', 'checkbox', 'file', 'image', 'photo',
            ]);

            $table->string('placeholder', 255)->nullable();
            $table->text('help_text')->nullable();

            $table->boolean('is_required')->default(true);

            // Controls render order on the form
            $table->unsignedSmallInteger('sort_order')->default(0);

            // For select fields: ["Option A", "Option B"]
            $table->json('options')->nullable();

            // Extra validation constraints: {"min": 2, "max": 100}
            $table->json('validation_rules')->nullable();

            // For file/image/photo fields: ["pdf", "jpg", "png"]
            $table->json('allowed_file_types')->nullable();

            // Max upload size in kilobytes for file/image/photo fields
            $table->unsignedInteger('max_file_size_kb')->nullable();

            $table->timestamps();

            // A service cannot have two fields with the same key
            $table->unique(['service_id', 'field_key']);

            // Fast ordered retrieval for form rendering
            $table->index(['service_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_intake_fields');
    }
};
