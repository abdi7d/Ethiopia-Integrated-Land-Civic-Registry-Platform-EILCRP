<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('step_documents', function (Blueprint $table) {
            $table->id();

            $table->foreignId('step_id')
                ->constrained('service_steps')
                ->cascadeOnDelete();

            $table->foreignId('document_id')
                ->constrained('documents')
                ->restrictOnDelete(); // Prevent deleting a document that's in use

            // Whether this document is required for this specific step
            $table->boolean('is_required')->default(true);

            // Per-step overrides — null means "use the document's default"
            $table->unsignedInteger('max_file_size_kb')->nullable();
            $table->json('allowed_file_types')->nullable();

            $table->timestamps();

            // A document can only be attached to a step once
            $table->unique(['step_id', 'document_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('step_documents');
    }
};
