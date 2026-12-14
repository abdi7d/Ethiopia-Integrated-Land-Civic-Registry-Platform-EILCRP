<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('resident_requests', function (Blueprint $table) {
            $table->id();
            $table->enum('request_type', [
                'add_owner','add_spouse','add_child','add_relative',
                'register_tenant','add_domestic_worker','move_out','issue_id'
            ]);
            $table->enum('status', ['draft','submitted','under_review','approved','rejected'])->default('draft');
            $table->foreignId('property_id')->nullable()->nullOnDelete()->constrained();
            $table->foreignId('property_unit_id')->nullable()->nullOnDelete()->constrained();
            $table->foreignId('requested_by')->nullable()->nullOnDelete()->constrained('users');
            $table->foreignId('target_person_id')->nullable()->nullOnDelete()->constrained('persons');
            $table->json('request_data')->nullable(); // flexible: person fields, relationship, rent, etc.
            $table->foreignId('reviewed_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_notes')->nullable();
            $table->json('resulted_in')->nullable(); // {"person_id":1,"residency_id":3,"digital_id":7}
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resident_requests');
    }
};
