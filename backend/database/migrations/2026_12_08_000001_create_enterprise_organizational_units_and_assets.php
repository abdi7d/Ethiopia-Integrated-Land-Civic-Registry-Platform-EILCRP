<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enterprise_organizational_units', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('enterprise_organizational_units')->restrictOnDelete();
            $table->string('unit_code', 80);
            $table->string('name');
            $table->string('unit_type', 40);
            $table->string('status', 20)->default('active');
            $table->text('description')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 40)->nullable();
            $table->foreignId('manager_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('manager_person_id')->nullable()->constrained('persons')->nullOnDelete();
            $table->string('jurisdiction_public_id', 36)->nullable()->index();
            $table->foreignId('road_id')->nullable()->constrained('roads')->nullOnDelete();
            $table->text('specific_address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->date('effective_from')->nullable();
            $table->date('effective_to')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['enterprise_id', 'unit_code']);
            $table->index(['enterprise_id', 'parent_id', 'status'], 'enterprise_unit_parent_status_idx');
            $table->index(['enterprise_id', 'unit_type', 'status'], 'enterprise_unit_type_status_idx');
        });

        Schema::create('enterprise_unit_jurisdictions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organizational_unit_id')
                ->constrained('enterprise_organizational_units')
                ->cascadeOnDelete();
            $table->string('jurisdiction_public_id', 36);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->unique(['organizational_unit_id', 'jurisdiction_public_id'], 'enterprise_unit_jurisdiction_unique');
            $table->index('jurisdiction_public_id');
        });

        Schema::create('enterprise_unit_users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organizational_unit_id')
                ->constrained('enterprise_organizational_units')
                ->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role', 40);
            $table->boolean('is_active')->default(true);
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['organizational_unit_id', 'user_id']);
            $table->index(['user_id', 'is_active', 'role']);
        });

        Schema::table('enterprise_property_associations', function (Blueprint $table) {
            $table->foreignId('organizational_unit_id')
                ->nullable()
                ->after('enterprise_id')
                ->constrained('enterprise_organizational_units')
                ->nullOnDelete();
            $table->index(['organizational_unit_id', 'status'], 'enterprise_property_unit_status_index');
        });

        Schema::create('enterprise_assets', function (Blueprint $table) {
            $table->id();
            $table->uuid('public_id')->unique();
            $table->foreignId('enterprise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('organizational_unit_id')
                ->nullable()
                ->constrained('enterprise_organizational_units')
                ->nullOnDelete();
            $table->string('asset_number', 100);
            $table->string('asset_type', 60);
            $table->string('name');
            $table->string('status', 30)->default('unknown');
            $table->string('serial_number', 120)->nullable();
            $table->string('jurisdiction_public_id', 36)->nullable()->index();
            $table->foreignId('road_id')->nullable()->constrained('roads')->nullOnDelete();
            $table->foreignId('property_id')->nullable()->constrained('properties')->nullOnDelete();
            $table->text('specific_address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->json('technical_details')->nullable();
            $table->string('source_name')->nullable();
            $table->text('source_url')->nullable();
            $table->string('verification_status', 24)->default('unverified');
            $table->timestamp('last_reviewed_at')->nullable();
            $table->date('commissioned_at')->nullable();
            $table->date('retired_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['enterprise_id', 'asset_number']);
            $table->index(['enterprise_id', 'organizational_unit_id', 'status'], 'enterprise_asset_unit_status_index');
            $table->index(['enterprise_id', 'asset_type', 'status']);
            $table->index('property_id');
            $table->index('road_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enterprise_assets');

        Schema::table('enterprise_property_associations', function (Blueprint $table) {
            $table->dropIndex('enterprise_property_unit_status_index');
            $table->dropConstrainedForeignId('organizational_unit_id');
        });

        Schema::dropIfExists('enterprise_unit_users');
        Schema::dropIfExists('enterprise_unit_jurisdictions');
        Schema::dropIfExists('enterprise_organizational_units');
    }
};
