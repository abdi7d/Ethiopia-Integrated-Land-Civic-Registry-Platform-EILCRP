<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('property_ownerships', function (Blueprint $table) {
            // Add property_unit_id only if it doesn't already exist
            if (!\Illuminate\Support\Facades\Schema::hasColumn('property_ownerships', 'property_unit_id')) {
                $table->foreignId('property_unit_id')
                      ->nullable()
                      ->after('property_id')
                      ->constrained('property_units')
                      ->nullOnDelete();

                $table->index('property_unit_id');
            }

            // Add land_holding_certificate_number only if it doesn't already exist
            if (!\Illuminate\Support\Facades\Schema::hasColumn('property_ownerships', 'land_holding_certificate_number')) {
                $table->string('land_holding_certificate_number', 100)
                      ->nullable()
                      ->after('title_deed_number');
            }
        });
    }

    public function down(): void
    {
        Schema::table('property_ownerships', function (Blueprint $table) {
            if (\Illuminate\Support\Facades\Schema::hasColumn('property_ownerships', 'property_unit_id')) {
                $table->dropForeign(['property_unit_id']);
                $table->dropIndex(['property_unit_id']);
                $table->dropColumn('property_unit_id');
            }
            if (\Illuminate\Support\Facades\Schema::hasColumn('property_ownerships', 'land_holding_certificate_number')) {
                $table->dropColumn('land_holding_certificate_number');
            }
        });
    }
};
