<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $table->string('office_address', 255)->nullable()->after('data_source');
            $table->string('contact_person', 150)->nullable()->after('office_address');
            $table->string('contact_phone', 50)->nullable()->after('contact_person');
            $table->string('contact_email', 100)->nullable()->after('contact_phone');
            $table->string('postal_code', 20)->nullable()->after('contact_email');
        });
    }

    public function down(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'office_address',
                'contact_person',
                'contact_phone',
                'contact_email',
                'postal_code',
            ]);
        });
    }
};
