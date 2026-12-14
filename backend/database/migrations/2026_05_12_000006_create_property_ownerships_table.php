<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('property_ownerships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->restrictOnDelete();
            $table->foreignId('person_id')->constrained('persons')->restrictOnDelete();
            $table->enum('ownership_type', ['sole','joint','co_ownership','government_assigned'])->default('sole');
            $table->decimal('ownership_share', 5, 4)->default(1.0000); // 1.0 = 100%
            $table->string('title_deed_number', 100)->nullable();
            $table->string('acquisition_method', 50)->nullable(); // purchase, inheritance, gift
            $table->timestamp('started_at')->useCurrent();
            $table->timestamp('ended_at')->nullable();
            $table->enum('status', ['active','transferred','disputed','revoked'])->default('active');
            $table->foreignId('verified_by')->nullable()->nullOnDelete()->constrained('users');
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_ownerships');
    }
};
