<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('household_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('household_id')->constrained()->restrictOnDelete();
            $table->foreignId('person_id')->constrained('persons')->restrictOnDelete();
            $table->enum('role', ['head','spouse','child','relative','tenant','domestic_worker','caretaker']);
            $table->boolean('is_head')->default(false);
            $table->date('joined_at');
            $table->date('left_at')->nullable();              // null = still here
            $table->string('left_reason')->nullable();        // moved_out, deceased, evicted
            $table->boolean('is_active')->default(true);
            $table->foreignId('verified_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            // NO softDeletes — this is a history table, rows are closed not deleted
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('household_members');
    }
};
