<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_steps', function (Blueprint $table) {
            $table->id();

            $table->foreignId('service_id')
                ->constrained('services')
                ->cascadeOnDelete();

            $table->unsignedSmallInteger('step_order');
            $table->string('title');
            $table->text('instructions')->nullable();

            // Flexible step type (string > enum for scalability)
            // e.g. "submission", "payment", "inspection", "collection"
            $table->string('step_type');

            // Office info — where the citizen goes for this step
            $table->string('office_name')->nullable();
            $table->string('office_location')->nullable();
            $table->json('office_contacts')->nullable(); // ["phone": "...", "email": "..."]

            // Optional steps don't block the process
            $table->boolean('is_optional')->default(false);

            $table->timestamps();

            // A service cannot have two steps with the same order
            $table->unique(['service_id', 'step_order']);

            $table->index(['service_id', 'step_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_steps');
    }
};
