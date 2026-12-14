<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->enum('event_type', ['CREATED', 'APPROVED', 'TRANSFERRED', 'REVOKED', 'MOVED', 'GRADUATED', 'HIRED', 'RETIRED', 'RENEWED']);
            $table->string('entity_type');
            $table->unsignedBigInteger('entity_id');
            $table->foreignId('triggered_by')->nullable()->constrained('users');
            $table->json('event_data')->nullable();
            $table->timestamps();

            $table->index(['entity_type', 'entity_id']);
            $table->index('event_type');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
