<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $columns = array_values(array_filter(
                ['contact_person', 'contact_phone', 'contact_email', 'postal_code'],
                fn (string $column) => Schema::hasColumn('jurisdiction_profiles', $column)
            ));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }

    public function down(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('jurisdiction_profiles', 'contact_person')) {
                $table->string('contact_person', 150)->nullable()->after('office_address');
            }
            if (! Schema::hasColumn('jurisdiction_profiles', 'contact_phone')) {
                $table->string('contact_phone', 50)->nullable()->after('contact_person');
            }
            if (! Schema::hasColumn('jurisdiction_profiles', 'contact_email')) {
                $table->string('contact_email', 100)->nullable()->after('contact_phone');
            }
            if (! Schema::hasColumn('jurisdiction_profiles', 'postal_code')) {
                $table->string('postal_code', 20)->nullable()->after('contact_email');
            }
        });
    }
};
