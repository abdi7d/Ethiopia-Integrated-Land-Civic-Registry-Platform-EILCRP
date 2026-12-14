<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $table->string('portal_tagline')->nullable();
            $table->text('portal_description')->nullable();
            $table->text('portal_vision')->nullable();
            $table->string('portal_banner_url', 512)->nullable();
            $table->json('portal_announcements')->nullable();
            $table->json('portal_links')->nullable();
            $table->boolean('portal_is_published')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('jurisdiction_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'portal_tagline',
                'portal_description',
                'portal_vision',
                'portal_banner_url',
                'portal_announcements',
                'portal_links',
                'portal_is_published',
            ]);
        });
    }
};
