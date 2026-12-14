<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('property_units', function (Blueprint $table) {
            if (!Schema::hasColumn('property_units', 'parent_id')) {
                $table->foreignId('parent_id')->nullable()->after('property_id')->constrained('property_units')->onDelete('cascade');
            }
            if (!Schema::hasColumn('property_units', 'property_category_id')) {
                $table->foreignId('property_category_id')->nullable()->after('parent_id')->constrained('property_categories')->onDelete('set null');
            }
            if (!Schema::hasColumn('property_units', 'property_type_id')) {
                $table->foreignId('property_type_id')->nullable()->after('property_category_id')->constrained('property_types')->onDelete('set null');
            }
            if (!Schema::hasColumn('property_units', 'undivided_land_share_pct')) {
                $table->decimal('undivided_land_share_pct', 5, 2)->nullable()->after('area_sqm');
            }
            if (!Schema::hasColumn('property_units', 'tin_number')) {
                $table->string('tin_number', 30)->nullable()->after('sub_meter_electricity');
            }
            if (!Schema::hasColumn('property_units', 'business_license_no')) {
                $table->string('business_license_no', 50)->nullable()->after('tin_number');
            }
            if (!Schema::hasColumn('property_units', 'lease_contract_no')) {
                $table->string('lease_contract_no', 50)->nullable()->after('business_license_no');
            }
            if (!Schema::hasColumn('property_units', 'lease_expires_at')) {
                $table->date('lease_expires_at')->nullable()->after('lease_contract_no');
            }
        });
    }

    public function down(): void
    {
        Schema::table('property_units', function (Blueprint $table) {
            $table->dropForeign(['parent_id']);
            $table->dropForeign(['property_category_id']);
            $table->dropForeign(['property_type_id']);
            $table->dropColumn([
                'parent_id',
                'property_category_id',
                'property_type_id',
                'undivided_land_share_pct',
                'tin_number',
                'business_license_no',
                'lease_contract_no',
                'lease_expires_at',
            ]);
        });
    }
};
