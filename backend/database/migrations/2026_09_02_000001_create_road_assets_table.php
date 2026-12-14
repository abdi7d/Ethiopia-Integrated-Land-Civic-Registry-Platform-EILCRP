<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('road_assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('road_id')->constrained('roads')->cascadeOnDelete();
            $table->enum('type', ['traffic_light', 'street_camera']);
            $table->string('name');
            $table->string('code', 40)->nullable();
            $table->enum('status', ['active', 'inactive', 'maintenance', 'offline'])->default('active');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('notes')->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['road_id', 'type']);
            $table->index(['road_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('road_assets');
    }
};
