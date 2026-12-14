<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Drop foreign key and column from addresses if present
        if (Schema::hasTable('addresses') && Schema::hasColumn('addresses', 'block_id')) {
            Schema::table('addresses', function (Blueprint $table) {
                try {
                    $table->dropForeign('addresses_block_id_foreign');
                } catch (\Throwable $e) {}
                $table->dropColumn('block_id');
            });
        }

        // 2. Drop indexes, foreign keys, and block_id column from properties
        if (Schema::hasTable('properties')) {
            $indexes = [
                'properties_block_number_unique',
                'houses_block_id_index',
                'houses_block_id_status_index',
                'houses_block_id_foreign',
            ];

            foreach ($indexes as $index) {
                try {
                    DB::statement("ALTER TABLE `properties` DROP INDEX `{$index}`");
                } catch (\Throwable $e) {}
                try {
                    DB::statement("ALTER TABLE `properties` DROP FOREIGN KEY `{$index}`");
                } catch (\Throwable $e) {}
            }

            if (Schema::hasColumn('properties', 'block_id')) {
                Schema::table('properties', function (Blueprint $table) {
                    $table->dropColumn('block_id');
                });
            }
        }

        // 3. Drop pivot table block_road
        if (Schema::hasTable('block_road')) {
            Schema::dropIfExists('block_road');
        }

        // 4. Drop blocks table
        if (Schema::hasTable('blocks')) {
            Schema::dropIfExists('blocks');
        }
    }

    public function down(): void
    {
        // Irreversible by design: no fallback, no legacy schema.
        throw new \RuntimeException('This migration is irreversible: legacy block schema and block_id columns have been permanently removed.');
    }
};
