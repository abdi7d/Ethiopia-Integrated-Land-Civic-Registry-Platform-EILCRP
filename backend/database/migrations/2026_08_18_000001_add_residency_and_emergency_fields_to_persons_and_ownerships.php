<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * 
     * Adds emergency contacts, external commuter details to persons,
     * and land holding certificate + residency scenario to property_ownerships.
     */
    public function up(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            if (!Schema::hasColumn('persons', 'emergency_contact_name')) {
                $table->string('emergency_contact_name')->nullable()->after('marital_status');
            }
            if (!Schema::hasColumn('persons', 'emergency_contact_phone')) {
                $table->string('emergency_contact_phone', 30)->nullable()->after('emergency_contact_name');
            }
            if (!Schema::hasColumn('persons', 'commuter_home_city')) {
                $table->string('commuter_home_city')->nullable()->after('emergency_contact_phone');
            }
            if (!Schema::hasColumn('persons', 'external_kebele_id')) {
                $table->string('external_kebele_id')->nullable()->after('commuter_home_city');
            }
        });

        Schema::table('property_ownerships', function (Blueprint $table) {
            if (!Schema::hasColumn('property_ownerships', 'land_holding_certificate_number')) {
                $table->string('land_holding_certificate_number', 100)->nullable()->after('title_deed_number');
            }
            if (!Schema::hasColumn('property_ownerships', 'residency_scenario')) {
                $table->string('residency_scenario', 50)->default('on_site_resident')->after('land_holding_certificate_number');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->dropColumn([
                'emergency_contact_name',
                'emergency_contact_phone',
                'commuter_home_city',
                'external_kebele_id',
            ]);
        });

        Schema::table('property_ownerships', function (Blueprint $table) {
            $table->dropColumn([
                'land_holding_certificate_number',
                'residency_scenario',
            ]);
        });
    }
};
