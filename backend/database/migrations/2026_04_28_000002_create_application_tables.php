<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('reference_no', 30)->unique();
            $table->unsignedInteger('service_version_at_submission');
            $table->enum('status', [
                'draft', 'submitted', 'in_progress', 'awaiting_citizen',
                'under_review', 'approved', 'rejected', 'cancelled', 'closed',
            ])->default('draft');
            $table->foreignId('current_step_id')->nullable()->constrained('service_steps')->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('rejection_reason')->nullable();
            $table->timestamp('due_at')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status']);
            $table->index(['status', 'created_at']);
            $table->index(['assigned_to', 'status']);
            $table->index(['due_at', 'status']);
        });

        Schema::create('application_field_values', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('intake_field_id')->constrained('service_intake_fields')->cascadeOnDelete();
            $table->text('value_text')->nullable();
            $table->string('storage_disk')->nullable()->default('local');
            $table->string('file_path')->nullable();
            $table->string('original_filename')->nullable();
            $table->string('mime_type')->nullable();
            $table->unsignedBigInteger('file_size_bytes')->nullable();
            $table->timestamps();
            $table->unique(['application_id', 'intake_field_id']);
            $table->index('application_id');
        });

        Schema::create('application_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('service_step_id')->constrained('service_steps')->cascadeOnDelete();
            $table->enum('status', [
                'pending', 'in_progress', 'awaiting_citizen',
                'completed', 'rejected', 'skipped',
            ])->default('pending');
            $table->foreignId('completed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('officer_note')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->unique(['application_id', 'service_step_id']);
            $table->index(['application_id', 'status']);
        });

        Schema::create('application_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('document_id')->constrained('documents')->cascadeOnDelete();
            $table->foreignId('application_step_id')->nullable()->constrained('application_steps')->nullOnDelete();
            $table->string('storage_disk')->default('local');
            $table->string('file_path');
            $table->string('original_filename');
            $table->string('mime_type')->nullable();
            $table->unsignedBigInteger('file_size_bytes')->nullable();
            $table->enum('review_status', ['pending', 'accepted', 'rejected', 'requires_reupload'])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->text('review_note')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['application_id', 'document_id']);
            $table->index(['review_status', 'created_at']);
            $table->index(['application_step_id', 'review_status']);
        });

        Schema::create('application_status_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('old_status', 30)->nullable();
            $table->string('new_status', 30);
            $table->text('note')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamp('created_at');
            $table->index(['application_id', 'created_at']);
            $table->index(['changed_by', 'created_at']);
        });

        Schema::create('application_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->text('note');
            $table->boolean('is_visible_to_citizen')->default(false);
            $table->timestamps();
            $table->index(['application_id', 'created_at']);
        });

        Schema::create('application_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('channel', ['email', 'sms', 'in_app']);
            $table->string('event_type');
            $table->text('message')->nullable();
            $table->boolean('is_sent')->default(false);
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
            $table->index(['application_id', 'channel']);
            $table->index(['user_id', 'is_sent']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('application_notifications');
        Schema::dropIfExists('application_notes');
        Schema::dropIfExists('application_status_logs');
        Schema::dropIfExists('application_documents');
        Schema::dropIfExists('application_steps');
        Schema::dropIfExists('application_field_values');
        Schema::dropIfExists('applications');
    }
};
