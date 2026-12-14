<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create workflow_histories table.
     *
     * Tracks every status transition for any workflow entity
     * (ResidentRequest, PropertyMembership, PropertyOwnership, DigitalIdentity, etc.)
     *
     * Different from status_histories (which tracks model status changes)
     * in that workflow_histories also captures the action taken, the actor,
     * and a JSON payload of relevant context at the time of the change.
     *
     * This becomes the audit trail for the membership approval workflow.
     */
    public function up(): void
    {
        Schema::create('workflow_histories', function (Blueprint $table) {
            $table->id();

            // Polymorphic: any model can have workflow history
            // e.g. App\Models\ResidentRequest, App\Models\PropertyMembership
            $table->string('model_type');
            $table->unsignedBigInteger('model_id');

            // Status before the transition (null = initial creation)
            $table->string('from_status', 50)->nullable();

            // Status after the transition
            $table->string('to_status', 50);

            // The action that caused this transition
            // e.g. 'submitted', 'approved', 'rejected', 'suspended', 'ended', 'reactivated'
            $table->string('action', 50)->nullable();

            // Who triggered this change
            $table->foreignId('changed_by')
                  ->nullable()
                  ->nullOnDelete()
                  ->constrained('users');

            // Human-readable note or reason
            $table->text('remarks')->nullable();

            // JSON snapshot of relevant context at time of change
            // e.g. {"person_id": 42, "membership_type": "principal", "property_code": "ET-AA-..."}
            $table->json('context')->nullable();

            // Immutable timestamp — no updated_at
            $table->timestamp('created_at')->useCurrent();

            // ── Indexes ───────────────────────────────────────────────────────

            // Primary: find all history for a given model
            $table->index(['model_type', 'model_id'], 'wh_model_idx');

            // Filter by action type across all models
            $table->index(['action', 'created_at'], 'wh_action_time_idx');

            // Audit: who changed what
            $table->index(['changed_by', 'created_at'], 'wh_actor_time_idx');

            // Timeline queries
            $table->index('created_at', 'wh_created_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workflow_histories');
    }
};
