<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Create critical indexes on all major tables
     * Based on actual database columns from migrations
     */
    public function up(): void
    {
        // Residency Records - VERIFIED columns from 2026_05_12_000005
        if (Schema::hasTable('residency_records')) {
            $this->addIfMissing('residency_records', ['person_id', 'status']);
            $this->addIfMissing('residency_records', ['property_id', 'status']);
            $this->addIfMissing('residency_records', ['status', 'created_at']);
        }

        // Property Ownerships - VERIFIED columns from 2026_05_12_000006
        if (Schema::hasTable('property_ownerships')) {
            $this->addIfMissing('property_ownerships', ['property_id', 'status']);
            $this->addIfMissing('property_ownerships', ['person_id', 'status']);
            $this->addIfMissing('property_ownerships', ['status', 'created_at']);
        }

        // Digital Identities - VERIFIED columns from 2026_05_12_000007
        if (Schema::hasTable('digital_identities')) {
            $this->addIfMissing('digital_identities', ['person_id', 'status']);
            $this->addIfMissing('digital_identities', ['qr_token', 'status']);
            $this->addIfMissing('digital_identities', ['status', 'expires_at']);
        }

        // Households - VERIFIED columns from 2026_05_12_000003
        if (Schema::hasTable('households')) {
            $this->addIfMissing('households', ['property_id', 'status']);
            $this->addIfMissing('households', ['status', 'created_at']);
        }

        // Status Histories - VERIFIED columns from 2026_06_02_000003
        if (Schema::hasTable('status_histories')) {
            $this->addIfMissing('status_histories', ['model_type', 'model_id', 'created_at']);
            $this->addIfMissing('status_histories', ['created_at']);
        }

        // Verification Logs - VERIFIED columns from 2026_06_02_000004
        if (Schema::hasTable('verification_logs')) {
            $this->addIfMissing('verification_logs', ['digital_identity_id', 'verified_at']);
            $this->addIfMissing('verification_logs', ['result', 'created_at']);
        }

        // Events - VERIFIED columns from 2026_06_02_000002
        if (Schema::hasTable('events')) {
            $this->addIfMissing('events', ['entity_type', 'entity_id', 'created_at']);
            $this->addIfMissing('events', ['event_type', 'created_at']);
        }

        // Properties - VERIFIED columns from 2026_05_02_000005 (houses) + 2026_05_07_100900 (rename)
        if (Schema::hasTable('properties')) {
            $this->addIfMissing('properties', ['status', 'created_at']);
            $this->addIfMissing('properties', ['qr_token', 'created_at']);
            $this->addIfMissing('properties', ['house_type', 'status']);
        }

        // Persons - VERIFIED columns from 2026_05_12_000002 + adds
        if (Schema::hasTable('persons')) {
            $this->addIfMissing('persons', ['national_id', 'status']);
            $this->addIfMissing('persons', ['status', 'created_at']);
            $this->addIfMissing('persons', ['verification_level', 'status']);
            // From 2026_05_25_000003
            $this->addIfMissing('persons', ['person_type', 'status']);
            $this->addIfMissing('persons', ['is_flagged', 'created_at']);
        }

        // Audit Logs - if it exists
        if (Schema::hasTable('audit_logs')) {
            $this->addIfMissing('audit_logs', ['model_type', 'model_id', 'created_at']);
            $this->addIfMissing('audit_logs', ['created_at']);
        }
    }

    /**
     * Add an index if it doesn't already exist
     */
    private function addIfMissing(string $table, array $columns): void
    {
        $indexName = $table . '_' . implode('_', $columns) . '_index';
        
        try {
            // Check if index exists
            $result = DB::select("
                SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS 
                WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = ? 
                AND INDEX_NAME = ?
                LIMIT 1
            ", [$table, $indexName]);

            if (empty($result)) {
                // Index doesn't exist, create it
                Schema::table($table, function (Blueprint $table) use ($columns) {
                    $table->index($columns);
                });
            }
        } catch (\Exception $e) {
            // Silently skip if there's an issue (column doesn't exist, etc.)
            // Log would go here in production
        }
    }

    public function down(): void
    {
        // Drop all indexes created by this migration
        $tables = [
            'residency_records',
            'property_ownerships',
            'digital_identities',
            'households',
            'status_histories',
            'verification_logs',
            'events',
            'properties',
            'persons',
            'audit_logs',
        ];

        foreach ($tables as $table) {
            if (Schema::hasTable($table)) {
                try {
                    Schema::table($table, function (Blueprint $table) {
                        $table->dropAllIndexes();
                    });
                } catch (\Exception $e) {
                    // Skip if there's an issue
                }
            }
        }
    }
};
