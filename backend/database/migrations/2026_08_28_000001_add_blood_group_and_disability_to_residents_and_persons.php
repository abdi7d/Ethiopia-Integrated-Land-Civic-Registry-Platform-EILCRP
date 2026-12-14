<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('persons')) {
            Schema::table('persons', function (Blueprint $table) {
                if (!Schema::hasColumn('persons', 'blood_group')) {
                    $table->string('blood_group', 10)->nullable()->after('gender');
                }
                if (!Schema::hasColumn('persons', 'disability_status')) {
                    $table->string('disability_status', 50)->default('none')->after('gender');
                }
            });
        }

        if (Schema::hasTable('residents')) {
            Schema::table('residents', function (Blueprint $table) {
                if (!Schema::hasColumn('residents', 'blood_group')) {
                    $table->string('blood_group', 10)->nullable()->after('gender');
                }
                if (!Schema::hasColumn('residents', 'disability_status')) {
                    $table->string('disability_status', 50)->default('none')->after('gender');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('persons')) {
            Schema::table('persons', function (Blueprint $table) {
                if (Schema::hasColumn('persons', 'blood_group')) {
                    $table->dropColumn('blood_group');
                }
                if (Schema::hasColumn('persons', 'disability_status')) {
                    $table->dropColumn('disability_status');
                }
            });
        }

        if (Schema::hasTable('residents')) {
            Schema::table('residents', function (Blueprint $table) {
                if (Schema::hasColumn('residents', 'blood_group')) {
                    $table->dropColumn('blood_group');
                }
                if (Schema::hasColumn('residents', 'disability_status')) {
                    $table->dropColumn('disability_status');
                }
            });
        }
    }
};
