<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();

            // null = system-generated action (cron job, auto QR generation, observer, etc.)
            $table->unsignedBigInteger('user_id')->nullable();

            // Action name — dot notation for clarity and easy filtering.
            // Examples:
            //   property.created, property.updated, property.deleted, property.status_changed
            //   property.type_changed, property.dynamic_data_changed
            //   property.qr.generated, property.qr.scanned
            //   property_type.schema_changed
            //   user.created, user.role_assigned, user.deactivated
            //   jurisdiction.created, jurisdiction.updated, jurisdiction.path_rebuilt
            //   block.created, block.updated
            $table->string('action', 60);

            // Polymorphic target — what model was affected
            // 150 chars — long namespaces like App\Models\HouseRegistrationDocument are safe
            $table->string('model_type', 150); // e.g. App\Models\Property, App\Models\PropertyType
            $table->unsignedBigInteger('model_id');

            // Full before/after snapshots as JSON
            // old_values = null for create actions
            // new_values = null for delete actions
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();

            // Request context for forensic tracing
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();

            // Audit rows are IMMUTABLE — only created_at, no updated_at.
            // In the AuditLog model: public $timestamps = false;
            // Also guard against updates in model boot():
            //   static::updating(fn() => throw new \RuntimeException('Audit logs are immutable'));
            $table->timestamp('created_at')->useCurrent();

            // No updated_at — intentional.

            // nullOnDelete — log is preserved even after the user is deleted
            $table->foreign('user_id')
                  ->references('id')->on('users')
                  ->nullOnDelete();

            $table->index('user_id');
            $table->index(['model_type', 'model_id']); // "all changes to house #123"
            $table->index('action');
            $table->index('created_at');               // time-range queries
            $table->index(['user_id', 'created_at']);  // "all actions by this user in period"

            // Production note: this table will grow to millions of rows.
            // Plan for either:
            //   a) MySQL range partitioning by created_at (monthly)
            //   b) Cron-based archival to audit_logs_archive after 1 year
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
