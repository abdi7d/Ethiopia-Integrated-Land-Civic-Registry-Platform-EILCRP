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
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'scope_root_jurisdiction_public_id')) {
                $table->char('scope_root_jurisdiction_public_id', 36)->nullable()->after('remember_token');
                $table->index('scope_root_jurisdiction_public_id');
            }
        });

        Schema::table('roles', function (Blueprint $table) {
            if (!Schema::hasColumn('roles', 'scope_root_jurisdiction_public_id')) {
                $table->char('scope_root_jurisdiction_public_id', 36)->nullable()->after('guard_name');
                $table->index('scope_root_jurisdiction_public_id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['scope_root_jurisdiction_public_id']);
            $table->dropColumn('scope_root_jurisdiction_public_id');
        });

        Schema::table('roles', function (Blueprint $table) {
            $table->dropIndex(['scope_root_jurisdiction_public_id']);
            $table->dropColumn('scope_root_jurisdiction_public_id');
        });
    }
};
