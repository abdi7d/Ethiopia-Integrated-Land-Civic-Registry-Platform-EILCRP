<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Add type-based behavior flags to property_types table to replace all hardcoded category strings.
     */
    public function up(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            if (!Schema::hasColumn('property_types', 'generates_residency_ledger')) {
                $table->boolean('generates_residency_ledger')->default(true)->after('supports_units');
            }
            if (!Schema::hasColumn('property_types', 'requires_title_deed')) {
                $table->boolean('requires_title_deed')->default(true)->after('generates_residency_ledger');
            }
            if (!Schema::hasColumn('property_types', 'verification_workflow')) {
                $table->string('verification_workflow', 40)->default('standard_crosscheck')->after('requires_title_deed');
            }
        });

        // Set intelligent type-based defaults based on property type codes
        // Institutional / Educational / Healthcare / Religious
        DB::table('property_types')
            ->whereIn('code', [
                'primary_school', 'secondary_school', 'university', 'college',
                'hospital', 'clinic', 'health_center',
                'government_office', 'police_station', 'post_office',
                'mosque', 'church', 'public_park'
            ])
            ->update([
                'generates_residency_ledger' => false,
                'requires_title_deed'        => false,
                'verification_workflow'      => 'institutional_principal',
            ]);

        // Commercial Types
        DB::table('property_types')
            ->whereIn('code', [
                'commercial', 'commercial_bank', 'shopping_mall', 'hotel', 'warehouse', 'factory', 'office_building'
            ])
            ->update([
                'generates_residency_ledger' => false,
                'requires_title_deed'        => true,
                'verification_workflow'      => 'institutional_principal',
            ]);

        // Mixed Use Types
        DB::table('property_types')
            ->whereIn('code', ['mixed_use'])
            ->update([
                'generates_residency_ledger' => false, // Evaluated dynamically at unit level for mixed use
                'requires_title_deed'        => true,
                'verification_workflow'      => 'mixed_use_dual',
            ]);

        // Residential Types
        DB::table('property_types')
            ->whereIn('code', [
                'condominium', 'private_house', 'villa', 'apartment', 'kebele_house', 'compound_house'
            ])
            ->update([
                'generates_residency_ledger' => true,
                'requires_title_deed'        => true,
                'verification_workflow'      => 'standard_crosscheck',
            ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            $table->dropColumn([
                'generates_residency_ledger',
                'requires_title_deed',
                'verification_workflow',
            ]);
        });
    }
};
