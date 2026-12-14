<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the property_jurisdiction_sequences table.
     *
     * This table provides atomic, row-locked sequence number allocation for
     * property registration numbers within each terminal jurisdiction.
     *
     * It replaces the unsafe MAX(property_sequence_number) + 1 pattern
     * which is vulnerable to duplicate issuance under concurrent registration.
     *
     * Allocation protocol (via PropertySequenceService):
     *   1. SELECT ... FOR UPDATE locks the row for the given jurisdiction_public_id
     *   2. Increment next_sequence_number atomically within the same transaction
     *   3. Return the incremented value as the issued sequence number
     *
     * The UNIQUE constraint on jurisdiction_public_id is the final safety net
     * guaranteeing one counter row per jurisdiction.
     */
    public function up(): void
    {
        Schema::create('property_jurisdiction_sequences', function (Blueprint $table) {
            $table->id();

            // The terminal jurisdiction this sequence counter belongs to.
            // References the public_id (UUID) of the jurisdiction — not the integer PK —
            // so the sequence survives internal DB restructuring.
            $table->string('jurisdiction_public_id', 36)->unique();

            // The NEXT number to be issued. Starts at 1.
            // After successful allocation, this is incremented to (current + 1).
            // The returned value before the increment is the issued sequence number.
            $table->unsignedBigInteger('next_sequence_number')->default(1);

            $table->timestamps();

            // Index for fast row-lock lookup by jurisdiction
            $table->index('jurisdiction_public_id', 'idx_pjs_jurisdiction');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_jurisdiction_sequences');
    }
};
