<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enterprises', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->string('enterprise_number', 40)->unique();
            $table->string('name');
            $table->string('trade_name')->nullable();
            $table->string('registration_number')->nullable();
            $table->string('enterprise_type')->nullable();
            $table->string('business_category')->nullable();
            $table->string('industry')->nullable();
            $table->text('description')->nullable();
            $table->text('business_activities')->nullable();
            $table->date('established_at')->nullable();
            $table->date('registration_date')->nullable();
            $table->string('legal_entity_type')->nullable();
            $table->string('business_license_number')->nullable();
            $table->string('tax_identification_number')->nullable();
            $table->string('registration_authority')->nullable();
            $table->string('legal_status')->nullable();
            $table->string('official_email')->nullable();
            $table->string('phone_number', 40)->nullable();
            $table->string('alternative_phone', 40)->nullable();
            $table->string('website')->nullable();
            $table->string('jurisdiction_public_id', 36);
            $table->text('specific_address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('status', 32)->default('draft');
            $table->foreignId('registered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['jurisdiction_public_id', 'registration_authority', 'registration_number'],
                'enterprises_registration_ref_unique'
            );
            $table->index(['jurisdiction_public_id', 'status']);
            $table->index(['business_category', 'status']);
            $table->index('tax_identification_number');
        });

        Schema::create('enterprise_users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role', 40);
            $table->boolean('is_active')->default(true);
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['enterprise_id', 'user_id']);
            $table->index(['user_id', 'is_active', 'role']);
        });

        Schema::create('enterprise_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('event_type', 80);
            $table->text('message');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'read_at', 'created_at']);
        });

        Schema::create('enterprise_representatives', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('person_id')->nullable()->constrained('persons')->nullOnDelete();
            $table->string('name');
            $table->string('representative_type', 40)->default('authorized_representative');
            $table->string('position')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 40)->nullable();
            $table->decimal('ownership_share', 5, 2)->nullable();
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['enterprise_id', 'is_active']);
        });

        Schema::create('enterprise_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->string('document_type', 60);
            $table->string('original_name');
            $table->string('storage_path');
            $table->string('mime_type', 120);
            $table->unsignedBigInteger('size_bytes');
            $table->string('status', 20)->default('pending');
            $table->text('review_remarks')->nullable();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['enterprise_id', 'status']);
        });

        Schema::create('enterprise_verifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 24)->default('pending');
            $table->json('checklist')->nullable();
            $table->text('remarks')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamp('submitted_at');
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();
            $table->index(['status', 'submitted_at']);
            $table->index(['enterprise_id', 'created_at']);
        });

        Schema::create('enterprise_property_associations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('property_id')->constrained()->restrictOnDelete();
            $table->string('relationship_type', 32);
            $table->string('legal_reference')->nullable();
            $table->date('starts_at')->nullable();
            $table->date('ends_at')->nullable();
            $table->string('status', 20)->default('active');
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['enterprise_id', 'status']);
            $table->index(['property_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enterprise_property_associations');
        Schema::dropIfExists('enterprise_verifications');
        Schema::dropIfExists('enterprise_documents');
        Schema::dropIfExists('enterprise_notifications');
        Schema::dropIfExists('enterprise_representatives');
        Schema::dropIfExists('enterprise_users');
        Schema::dropIfExists('enterprises');
    }
};
