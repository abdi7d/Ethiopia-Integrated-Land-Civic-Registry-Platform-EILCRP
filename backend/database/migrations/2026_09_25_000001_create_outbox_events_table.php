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
        Schema::create('outbox_events', function (Blueprint $table) {
            $table->id(); // Monotonic sequence for change feed cursor
            $table->string('event_id', 36)->unique();
            $table->string('event_type', 64)->index();
            $table->string('event_version', 16)->default('1.0');
            $table->string('jurisdiction_public_id', 36)->index();
            $table->string('change_order_public_id', 36)->nullable()->index();
            $table->timestamp('occurred_at');
            $table->timestamp('published_at')->nullable();
            $table->timestamp('effective_from')->nullable();
            $table->timestamp('available_at')->nullable()->index();
            $table->json('payload');
            $table->timestamps();

            // Composite index for fast deterministic change feed queries
            $table->index(['available_at', 'id'], 'outbox_events_feed_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('outbox_events');
    }
};
