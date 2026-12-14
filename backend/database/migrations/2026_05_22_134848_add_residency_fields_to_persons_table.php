<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->foreignId('current_residency_record_id')->nullable()->after('id')->index()->constrained('residency_records')->nullOnDelete();
            $table->boolean('is_primary_resident')->default(false)->after('current_residency_record_id');
            $table->date('residency_start_date')->nullable()->after('is_primary_resident');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->dropForeign(['current_residency_record_id']);
            $table->dropColumn(['current_residency_record_id', 'is_primary_resident', 'residency_start_date']);
        });
    }
};
