<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('services', function (Blueprint $table) {
            $table->id();

            $table->foreignId('category_id')
                ->constrained('service_categories')
                ->cascadeOnDelete();

            $table->string('name');
            $table->string('slug')->unique(); // System-generated, immutable

            // Description system
            $table->string('summary')->nullable();  // Short — used in card/list views
            $table->text('description')->nullable(); // Full — used in detail view

            // Operational info
            $table->unsignedSmallInteger('days_min')->nullable();
            $table->unsignedSmallInteger('days_max')->nullable();
            $table->decimal('fee', 10, 2)->nullable();

            // Versioning — incremented on every meaningful update
            $table->unsignedInteger('version')->default(1);

            $table->boolean('is_active')->default(false);

            $table->timestamps();
            $table->softDeletes();

            // Performance indexes
            $table->index(['category_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('services');
    }
};
