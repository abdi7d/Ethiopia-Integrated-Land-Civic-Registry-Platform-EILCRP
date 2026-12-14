<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('qr_scans', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('house_id');

            // null = anonymous public scan (citizen scans the QR on their house)
            // not null = officer or admin scan (logged against their account)
            $table->unsignedBigInteger('scanned_by')->nullable();

            $table->string('ip_address', 45)->nullable(); // 45 chars covers IPv6

            // Parsed device info — browser, OS, user-agent breakdown
            $table->json('device_info')->nullable();

            // Enum enforced at DB level — prevents garbage values.
            $table->enum('scan_source', [
                'web',            // Browser scan via public URL
                'mobile_app',     // Future mobile app
                'officer_device', // Officer's dedicated field device
            ])->default('web');

            // useCurrent() sets DB default to NOW() — no PHP involvement needed.
            // Scan logs are append-only — no updated_at.
            // Model note: set public $timestamps = false; and const CREATED_AT = 'scanned_at';
            $table->timestamp('scanned_at')->useCurrent();

            // Deliberately NOT using timestamps() — append-only, no updated_at needed.

            $table->foreign('house_id')
                  ->references('id')->on('houses')
                  ->cascadeOnDelete();

            $table->foreign('scanned_by')
                  ->references('id')->on('users')
                  ->nullOnDelete(); // scan log preserved even if user is deleted

            $table->index('house_id');
            $table->index('scanned_by');
            $table->index('scanned_at');
            $table->index('scan_source');
            $table->index(['house_id', 'scanned_at']); // "scan history for this house"
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('qr_scans');
    }
};
