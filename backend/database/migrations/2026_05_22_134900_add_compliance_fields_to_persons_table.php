<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            if (Schema::hasColumn('persons', 'marital_status')) {
                $table->dropColumn('marital_status');
            }
        });

        Schema::table('persons', function (Blueprint $table) {
            $table->enum('tax_clearance_status', ['clear', 'pending', 'overdue'])->nullable()->after('residency_start_date')->index();
            $table->date('kebele_verification_date')->nullable()->after('tax_clearance_status')->index();
            $table->date('land_holding_certificate_expiry')->nullable()->after('kebele_verification_date');
            $table->enum('marital_status', ['single', 'married', 'divorced', 'widowed'])->nullable()->after('land_holding_certificate_expiry');
            $table->timestamp('data_consent_given_at')->nullable()->after('marital_status');
            $table->timestamp('last_data_accessed_at')->nullable()->after('data_consent_given_at');
            $table->json('extra_attributes')->nullable()->after('last_data_accessed_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->dropColumn([
                'tax_clearance_status',
                'kebele_verification_date',
                'land_holding_certificate_expiry',
                'marital_status',
                'data_consent_given_at',
                'last_data_accessed_at',
                'extra_attributes'
            ]);
        });

        Schema::table('persons', function (Blueprint $table) {
            $table->string('marital_status')->nullable()->after('nationality');
        });
    }
};
