<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create property_memberships table.
     *
     * This is the canonical person-property association table for ALL property
     * categories (educational, commercial, government, healthcare, etc.).
     *
     * Residential properties ALSO write to residency_records (legacy ledger) but
     * property_memberships is the single source of truth going forward.
     *
     * Design principles:
     * - Append-only: memberships are never deleted, only ended via ended_at
     * - One active primary membership per property enforced at application level
     * - History is queryable: WHERE ended_at IS NULL = current, ended_at IS NOT NULL = history
     */
    public function up(): void
    {
        Schema::create('property_memberships', function (Blueprint $table) {
            $table->id();

            // The property this membership belongs to
            $table->foreignId('property_id')
                  ->constrained('properties')
                  ->restrictOnDelete();

            // Optional: which unit within a multi-unit property (apartments, condos)
            $table->foreignId('property_unit_id')
                  ->nullable()
                  ->nullOnDelete()
                  ->constrained('property_units');

            // The person being associated — Person is the central entity
            $table->foreignId('person_id')
                  ->constrained('persons')
                  ->restrictOnDelete();

            // The role/type of this membership, scoped to the property category
            // Residential examples: owner, tenant, spouse, child, relative, domestic_worker
            // Educational examples: principal, student, teacher, staff
            // Commercial examples: manager, employee, contractor
            // Government examples: office_head, employee
            $table->string('membership_type', 50);

            // True = primary manager/administrator of the property
            // False = secondary member
            // Only ONE active primary membership per property at a time
            $table->boolean('is_primary')->default(false);

            // Membership lifecycle status
            $table->enum('status', ['pending', 'active', 'suspended', 'ended'])
                  ->default('pending');

            // When this membership began (set on approval, not on request submission)
            $table->timestamp('started_at')->nullable();

            // When this membership ended — NULL means currently active
            // Append-only: we set this instead of deleting
            $table->timestamp('ended_at')->nullable();

            // Admin who approved this membership
            $table->foreignId('approved_by')
                  ->nullable()
                  ->nullOnDelete()
                  ->constrained('users');

            // Optional notes from admin (approval reason, conditions, etc.)
            $table->text('remarks')->nullable();

            $table->timestamps();

            // ── Indexes ───────────────────────────────────────────────────────

            // Primary lookup: who are the current members of this property?
            $table->index(['property_id', 'status'], 'pm_property_status_idx');

            // Person graph: what properties is this person associated with?
            $table->index(['person_id', 'status'], 'pm_person_status_idx');

            // Find active primary member of a property fast
            $table->index(['property_id', 'is_primary', 'status'], 'pm_property_primary_idx');

            // Filter by membership type across properties
            $table->index(['membership_type', 'status'], 'pm_type_status_idx');

            // History queries: active = ended_at IS NULL
            $table->index(['property_id', 'ended_at'], 'pm_property_history_idx');
            $table->index(['person_id', 'ended_at'], 'pm_person_history_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_memberships');
    }
};
