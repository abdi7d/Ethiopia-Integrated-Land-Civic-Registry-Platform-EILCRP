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
        Schema::create('jurisdiction_change_orders', function (Blueprint $table) {
            $table->id();
            $table->char('public_id', 36)->unique();
            $table->string('order_number', 50)->unique();
            $table->string('change_type', 50); // rename, reclassify, reparent, boundary_revision, merge, split, partial_transfer, dissolution, activation
            $table->string('status', 30)->default('draft'); // draft, pending_approval, approved, published, rejected, revoked
            $table->string('title', 255);
            $table->string('legal_reference_number', 100)->nullable();
            $table->string('legal_document_url', 500)->nullable();
            $table->date('proposed_effective_date');
            $table->date('effective_date')->nullable();
            $table->text('reason')->nullable();
            $table->json('metadata')->nullable(); // impact report snapshot, affected counts
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index(['change_type', 'status']);
            $table->index('status');
            $table->index('effective_date');
        });

        // Add optional change_order_id to boundary versions
        Schema::table('jurisdiction_boundary_versions', function (Blueprint $table) {
            if (!Schema::hasColumn('jurisdiction_boundary_versions', 'change_order_id')) {
                $table->foreignId('change_order_id')
                    ->nullable()
                    ->after('jurisdiction_id')
                    ->constrained('jurisdiction_change_orders')
                    ->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('jurisdiction_boundary_versions', function (Blueprint $table) {
            $table->dropForeign(['change_order_id']);
            $table->dropColumn('change_order_id');
        });

        Schema::dropIfExists('jurisdiction_change_orders');
    }
};
