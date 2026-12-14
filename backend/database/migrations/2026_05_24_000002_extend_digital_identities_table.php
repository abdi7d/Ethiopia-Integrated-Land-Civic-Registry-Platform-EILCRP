<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Extend digital_identities table with template and PDF storage fields.
     * These fields support the 2-sided digital ID generation system.
     */
    public function up(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->string('template_code')->nullable()->after('digital_id_type');
            $table->string('pdf_path')->nullable()->after('template_code');
            $table->string('front_image_path')->nullable()->after('pdf_path');
            $table->string('back_image_path')->nullable()->after('front_image_path');
        });
    }

    public function down(): void
    {
        Schema::table('digital_identities', function (Blueprint $table) {
            $table->dropColumn(['template_code', 'pdf_path', 'front_image_path', 'back_image_path']);
        });
    }
};
