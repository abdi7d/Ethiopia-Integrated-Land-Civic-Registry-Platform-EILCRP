<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('digital_identities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('person_id')->constrained('persons')->restrictOnDelete();
            $table->string('resident_id_number', 30)->unique(); // ET-AA-2024-00042187
            $table->string('qr_token', 100)->unique();          // UUID, same pattern as properties
            $table->string('qr_image_path')->nullable();        // regeneratable
            $table->enum('status', ['pending','active','suspended','revoked','expired'])->default('pending');
            $table->timestamp('issued_at')->nullable();
            $table->timestamp('expires_at')->nullable();         // 5 years
            $table->foreignId('issued_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_identities');
    }
};
