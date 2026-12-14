<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Convert digital_id_type from ENUM to VARCHAR to support flexible types
        // This allows for residential (owner, family_member, tenant, relative),
        // institutional (student, staff, employee, etc.), and other property types
        DB::statement("ALTER TABLE digital_identities MODIFY COLUMN digital_id_type VARCHAR(50) DEFAULT 'owner_residential'");
    }

    public function down(): void
    {
        // Revert to original enum values
        DB::statement("ALTER TABLE digital_identities MODIFY COLUMN digital_id_type ENUM(
            'owner_residential',
            'owner_institutional',
            'representative',
            'tenant',
            'staff'
        ) DEFAULT 'owner_residential'");
    }
};
?>
