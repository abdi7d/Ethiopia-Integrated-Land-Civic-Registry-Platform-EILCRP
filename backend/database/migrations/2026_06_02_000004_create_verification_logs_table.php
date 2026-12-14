<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('verification_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('digital_identity_id')->constrained('digital_identities');
            $table->enum('verification_method', ['qr_scan', 'token_lookup', 'api_call']);
            $table->timestamp('verified_at')->useCurrent();
            $table->enum('result', ['success', 'failed', 'revoked_id_accessed']);
            $table->ipAddress('ip_address')->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();

            $table->index('digital_identity_id');
            $table->index('verified_at');
            $table->index('result');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('verification_logs');
    }
};
