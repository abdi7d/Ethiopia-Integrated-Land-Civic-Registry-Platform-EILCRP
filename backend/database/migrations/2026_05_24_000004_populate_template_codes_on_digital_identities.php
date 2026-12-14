<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Populate template_code for existing digital identities based on their digital_id_type.
     */
    public function up(): void
    {
        // Map digital_id_type to template_code
        $mappings = [
            'owner_residential' => 'residential_owner_occupant_v1',
            'family_member' => 'residential_family_member_v1',
            'tenant' => 'residential_tenant_v1',
            'domestic_worker' => 'residential_worker_v1',
            'owner_institutional' => 'institutional_owner_occupant_v1',
            'representative_institutional' => 'institutional_representative_v1',
        ];

        foreach ($mappings as $type => $template) {
            DB::table('digital_identities')
                ->where('digital_id_type', $type)
                ->whereNull('template_code')
                ->update(['template_code' => $template]);
        }

        // For any remaining records without template_code, default to residential_owner_occupant_v1
        DB::table('digital_identities')
            ->whereNull('template_code')
            ->update(['template_code' => 'residential_owner_occupant_v1']);
    }

    public function down(): void
    {
        // Reset template_code to null
        DB::table('digital_identities')->update(['template_code' => null]);
    }
};
