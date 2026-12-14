<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('residency_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('person_id')->constrained('persons')->restrictOnDelete();
            $table->foreignId('property_id')->constrained()->restrictOnDelete();
            $table->foreignId('property_unit_id')->nullable()->nullOnDelete()->constrained();
            $table->foreignId('household_id')->nullable()->nullOnDelete()->constrained();
            $table->enum('residency_type', [
                'owner_occupant','tenant','family_member',
                'relative','domestic_worker','caretaker','temporary','commercial_occupant'
            ]);
            $table->date('started_at');
            $table->date('ended_at')->nullable();             // null = currently active
            $table->enum('status', ['active','moved_out','evicted','deceased'])->default('active');
            $table->enum('verification_level', [
                'unverified','self_declared','document_verified','government_verified'
            ])->default('unverified');
            $table->foreignId('verified_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('registered_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamps();
            // NO softDeletes — append-only ledger

            // Enforce: one active residency per person
            $table->index(['person_id', 'status']); // query helper
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('residency_records');
    }
};
