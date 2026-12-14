<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Sprint 6.5B/C — Convert resident_requests.request_type from ENUM to VARCHAR(50)
     *
     * The ENUM was: add_owner | add_spouse | add_child | add_relative |
     *               register_tenant | add_domestic_worker | move_out | issue_id |
     *               add_family_member | add_tenant
     *
     * This blocked non-residential request types like:
     *   add_principal | add_director | add_student | add_teacher |
     *   add_employee | add_manager | add_office_head | add_head_doctor
     *
     * After this migration, membership_type is the canonical field.
     * request_type becomes a legacy free-form string, kept for backward compat only.
     */
    public function up(): void
    {
        DB::statement("
            ALTER TABLE resident_requests
            MODIFY COLUMN request_type VARCHAR(50) NOT NULL DEFAULT 'add_owner'
        ");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE resident_requests MODIFY COLUMN request_type ENUM(
            'add_owner','add_spouse','add_child','add_relative',
            'register_tenant','add_domestic_worker','move_out','issue_id',
            'add_family_member','add_tenant'
        ) NOT NULL DEFAULT 'add_owner'");
    }
};
