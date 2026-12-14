<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // For MySQL, we need to modify the enum to add new values
        DB::statement("ALTER TABLE resident_requests MODIFY request_type ENUM(
            'add_owner','add_spouse','add_child','add_relative',
            'register_tenant','add_domestic_worker','move_out','issue_id',
            'add_family_member','add_tenant'
        )");
    }

    public function down(): void
    {
        // Revert to original enum values
        DB::statement("ALTER TABLE resident_requests MODIFY request_type ENUM(
            'add_owner','add_spouse','add_child','add_relative',
            'register_tenant','add_domestic_worker','move_out','issue_id'
        )");
    }
};
