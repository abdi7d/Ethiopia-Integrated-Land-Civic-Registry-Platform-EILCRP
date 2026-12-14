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
        Schema::table('jurisdictions', function (Blueprint $table) {
            // Immutable Public Identifier (UUIDv7 string) for external federation & SDKs
            if (!Schema::hasColumn('jurisdictions', 'public_id')) {
                $table->char('public_id', 36)->nullable()->unique()->after('id');
            }

            // Optimistic concurrency locking token
            if (!Schema::hasColumn('jurisdictions', 'revision')) {
                $table->unsignedBigInteger('revision')->default(1)->after('full_path_code');
            }

            // Lifecycle status: draft | pending_approval | published | superseded | retired
            if (!Schema::hasColumn('jurisdictions', 'lifecycle_status')) {
                $table->string('lifecycle_status', 30)->default('published')->after('revision');
                $table->index('lifecycle_status');
            }

            // Legal publication and retirement timestamps
            if (!Schema::hasColumn('jurisdictions', 'published_at')) {
                $table->timestamp('published_at')->nullable()->after('lifecycle_status');
            }

            if (!Schema::hasColumn('jurisdictions', 'retired_at')) {
                $table->timestamp('retired_at')->nullable()->after('published_at');
            }
        });

        Schema::table('jurisdiction_boundary_versions', function (Blueprint $table) {
            if (!Schema::hasColumn('jurisdiction_boundary_versions', 'public_id')) {
                $table->char('public_id', 36)->nullable()->unique()->after('id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('jurisdictions', function (Blueprint $table) {
            $table->dropIndex(['lifecycle_status']);
            $table->dropColumn([
                'public_id',
                'revision',
                'lifecycle_status',
                'published_at',
                'retired_at',
            ]);
        });

        Schema::table('jurisdiction_boundary_versions', function (Blueprint $table) {
            $table->dropColumn(['public_id']);
        });
    }
};
