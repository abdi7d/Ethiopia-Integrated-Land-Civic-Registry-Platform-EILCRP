<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->string('portal_username')->unique()->nullable()->after('qr_token');
            $table->string('portal_password')->nullable()->after('portal_username');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->dropColumn(['portal_username', 'portal_password']);
        });
    }
};
?>
