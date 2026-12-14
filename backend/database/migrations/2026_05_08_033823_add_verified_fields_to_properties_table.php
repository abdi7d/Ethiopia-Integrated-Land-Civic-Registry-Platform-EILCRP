<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add verified_by and verified_at columns to the properties table.
     * These track which officer verified the property and when.
     * Operational control is handled through status + these fields (no approval workflow in v1).
     */
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->unsignedBigInteger('verified_by')->nullable()->after('registered_by');
            $table->timestamp('verified_at')->nullable()->after('verified_by');

            $table->foreign('verified_by')
                  ->references('id')->on('users')
                  ->nullOnDelete();

            $table->index('verified_by');
        });
    }

    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropForeign(['verified_by']);
            $table->dropIndex(['verified_by']);
            $table->dropColumn(['verified_by', 'verified_at']);
        });
    }
};
