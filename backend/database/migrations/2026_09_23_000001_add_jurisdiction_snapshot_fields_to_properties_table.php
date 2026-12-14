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
        Schema::table('properties', function (Blueprint $table) {
            // Immutable reference to terminal jurisdiction at registration
            $table->char('jurisdiction_public_id', 36)
                ->nullable()
                ->after('block_id')
                ->index()
                ->comment('RFC 9562 UUIDv7 public_id of terminal jurisdiction at registration');

            // Optional reference to boundary version used at registration
            $table->char('boundary_version_public_id', 36)
                ->nullable()
                ->after('jurisdiction_public_id')
                ->index()
                ->comment('RFC 9562 UUIDv7 public_id of boundary version at registration');

            // Immutable snapshot JSON (path_nodes, jurisdiction_name, type, revision, captured_at)
            $table->json('jurisdiction_snapshot')
                ->nullable()
                ->after('boundary_version_public_id')
                ->comment('Immutable snapshot: path_nodes, jurisdiction_name, type, revision, captured_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropIndex(['jurisdiction_public_id']);
            $table->dropIndex(['boundary_version_public_id']);
            $table->dropColumn([
                'jurisdiction_public_id',
                'boundary_version_public_id',
                'jurisdiction_snapshot',
            ]);
        });
    }
};
