<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('resident_request_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('request_id')->constrained('resident_requests')->cascadeOnDelete();
            $table->enum('document_type', [
                'birth_certificate','marriage_certificate','kebele_id','national_id',
                'land_title','lease_agreement','court_order','declaration','other'
            ]);
            $table->string('file_path');
            $table->string('file_hash', 64)->nullable();  // SHA-256
            $table->enum('status', ['pending','verified','rejected'])->default('pending');
            $table->foreignId('verified_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
            // NO updated_at, NO softDeletes — append-only
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resident_request_documents');
    }
};
