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
        Schema::table('digital_identities', function (Blueprint $table) {
            if (!Schema::hasColumn('digital_identities', 'version')) {
                $table->unsignedInteger('version')->default(1)->after('digital_id_type');
            }
            if (!Schema::hasColumn('digital_identities', 'previous_digital_id_id')) {
                $table->foreignId('previous_digital_id_id')
                    ->nullable()
                    ->after('version')
                    ->constrained('digital_identities')
                    ->nullOnDelete();
            }
            if (!Schema::hasColumn('digital_identities', 'revoked_at')) {
                $table->timestamp('revoked_at')->nullable()->after('expires_at');
            }
            if (!Schema::hasColumn('digital_identities', 'revoked_by')) {
                $table->foreignId('revoked_by')
                    ->nullable()
                    ->after('revoked_at')
                    ->constrained('users')
                    ->nullOnDelete();
            }
            if (!Schema::hasColumn('digital_identities', 'revocation_reason')) {
                $table->text('revocation_reason')->nullable()->after('revoked_by');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            if (Schema::hasColumn('digital_identities', 'previous_digital_id_id')) {
                $table->dropConstrainedForeignId('previous_digital_id_id');
            }
            if (Schema::hasColumn('digital_identities', 'revoked_by')) {
                $table->dropConstrainedForeignId('revoked_by');
            }
            $columnsToDrop = array_filter(
                ['version', 'revoked_at', 'revocation_reason'],
                fn($col) => Schema::hasColumn('digital_identities', $col)
            );
            if (!empty($columnsToDrop)) {
                $table->dropColumn($columnsToDrop);
            }
        });
    }
};
