<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->foreignId('residency_record_id')
                  ->nullable()
                  ->after('person_id')
                  ->constrained('residency_records')
                  ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->dropForeign(['residency_record_id']);
            $table->dropColumn('residency_record_id');
        });
    }
};
