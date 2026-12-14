<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->enum('digital_id_type', [
                'owner_residential',
                'owner_institutional',
                'representative',
                'tenant',
                'staff'
            ])->default('owner_residential')->after('issued_by');
        });
    }

    public function down(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->dropColumn('digital_id_type');
        });
    }
};
?>
