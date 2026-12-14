<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Adds `target_group` to `property_type_fields` to partition custom dynamic fields into:
     * - 'property_specs' (Universal Cadastre & Physical Specifications - Section 1)
     * - 'stakeholder_profile' (Universal Citizen Owner / Authorized Representative - Section 2)
     */
    public function up(): void
    {
        Schema::table('property_type_fields', function (Blueprint $table) {
            if (!Schema::hasColumn('property_type_fields', 'target_group')) {
                $table->string('target_group', 50)->default('property_specs')->after('section_id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('property_type_fields', function (Blueprint $table) {
            if (Schema::hasColumn('property_type_fields', 'target_group')) {
                $table->dropColumn('target_group');
            }
        });
    }
};
