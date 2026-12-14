<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('roads', function (Blueprint $table) {
            $table->char('jurisdiction_public_id', 36)
                ->nullable()
                ->after('jurisdiction_id')
                ->index()
                ->comment('RFC 9562 UUIDv7 public_id of primary/admin jurisdiction from Registry');

            $table->unsignedBigInteger('hierarchy_revision')
                ->nullable()
                ->after('jurisdiction_public_id')
                ->comment('Hierarchy revision number at registration time');
        });

        Schema::table('road_jurisdiction', function (Blueprint $table) {
            $table->char('jurisdiction_public_id', 36)
                ->nullable()
                ->after('jurisdiction_id')
                ->index()
                ->comment('RFC 9562 UUIDv7 public_id of traversed jurisdiction from Registry');
        });

        // Modify road_assets type column to string to support rich infrastructure equipment
        Schema::table('road_assets', function (Blueprint $table) {
            $table->string('type', 50)->change();
        });

        // Backfill existing roads and road_jurisdiction records with jurisdiction public_ids
        try {
            DB::statement("
                UPDATE roads r
                JOIN jurisdictions j ON r.jurisdiction_id = j.id
                SET r.jurisdiction_public_id = j.public_id,
                    r.hierarchy_revision = COALESCE(j.revision, 1)
                WHERE r.jurisdiction_id IS NOT NULL AND j.public_id IS NOT NULL
            ");

            DB::statement("
                UPDATE road_jurisdiction rj
                JOIN jurisdictions j ON rj.jurisdiction_id = j.id
                SET rj.jurisdiction_public_id = j.public_id
                WHERE rj.jurisdiction_id IS NOT NULL AND j.public_id IS NOT NULL
            ");
        } catch (\Throwable $e) {
            // Safe fallback if tables were empty
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('roads', function (Blueprint $table) {
            $table->dropIndex(['jurisdiction_public_id']);
            $table->dropColumn(['jurisdiction_public_id', 'hierarchy_revision']);
        });

        Schema::table('road_jurisdiction', function (Blueprint $table) {
            $table->dropIndex(['jurisdiction_public_id']);
            $table->dropColumn(['jurisdiction_public_id']);
        });

        Schema::table('road_assets', function (Blueprint $table) {
            $table->enum('type', ['traffic_light', 'street_camera'])->change();
        });
    }
};
