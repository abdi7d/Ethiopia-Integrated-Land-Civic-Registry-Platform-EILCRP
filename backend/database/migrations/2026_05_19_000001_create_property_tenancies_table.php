<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Create property_tenancy_records table
        Schema::create('property_tenancy_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_unit_id')->constrained('property_units')->cascadeOnDelete();
            $table->foreignId('tenant_person_id')->constrained('persons')->cascadeOnDelete();
            $table->string('lease_agreement_number', 100)->nullable();
            $table->decimal('rent_amount_etb', 12, 2)->nullable();
            $table->date('started_at');
            $table->date('ended_at')->nullable();
            $table->string('status', 20)->default('active'); // active, expired, terminated
            $table->timestamps();
        });

        // 2. Add parent_id to property_units to support parent-child nested units
        Schema::table('property_units', function (Blueprint $table) {
            $table->foreignId('parent_id')->nullable()->constrained('property_units')->nullOnDelete();
        });
    }

    public function down(): void
    {
        // Drop foreign key and column from property_units
        Schema::table('property_units', function (Blueprint $table) {
            $table->dropForeign(['parent_id']);
            $table->dropColumn('parent_id');
        });

        Schema::dropIfExists('property_tenancy_records');
    }
};
