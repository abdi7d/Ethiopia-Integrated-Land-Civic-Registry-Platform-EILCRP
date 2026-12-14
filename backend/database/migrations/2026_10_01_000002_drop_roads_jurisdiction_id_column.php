<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('roads') && Schema::hasColumn('roads', 'jurisdiction_id')) {
            Schema::table('roads', function (Blueprint $table) {
                // Drop foreign key first
                try {
                    $table->dropForeign(['jurisdiction_id']);
                } catch (\Throwable $e) {
                    // Fallback in case constraint name differs or already dropped
                }
                // Then drop the column
                $table->dropColumn('jurisdiction_id');
            });
        }
    }

    public function down(): void
    {
        // Irreversible by design: no fallback, no legacy schema.
        throw new \RuntimeException('This migration is irreversible: legacy roads.jurisdiction_id has been permanently removed.');
    }
};
