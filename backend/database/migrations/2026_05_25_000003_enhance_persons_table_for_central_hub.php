<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Enhance persons table to serve as central hub for all individuals in the system.
     * Adds fields to track person's roles, relationships, and system-wide information.
     */
    public function up(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            // Only add columns if they don't already exist
            if (!Schema::hasColumn('persons', 'person_type')) {
                $table->enum('person_type', [
                    'property_owner',
                    'family_member',
                    'tenant',
                    'relative',
                    'staff',
                    'student',
                    'employee',
                    'other'
                ])->default('other')->after('status');
            }

            if (!Schema::hasColumn('persons', 'relationship_to_owner')) {
                $table->string('relationship_to_owner')->nullable()->after('person_type');
            }

            if (!Schema::hasColumn('persons', 'email')) {
                $table->string('email')->nullable()->after('phone');
            }

            if (!Schema::hasColumn('persons', 'alternative_phone')) {
                $table->string('alternative_phone')->nullable()->after('email');
            }

            if (!Schema::hasColumn('persons', 'passport_number')) {
                $table->string('passport_number')->nullable()->after('kebele_id_number');
            }

            if (!Schema::hasColumn('persons', 'driving_license_number')) {
                $table->string('driving_license_number')->nullable()->after('passport_number');
            }

            if (!Schema::hasColumn('persons', 'current_residence_address')) {
                $table->string('current_residence_address')->nullable()->after('birth_place');
            }

            if (!Schema::hasColumn('persons', 'region')) {
                $table->string('region')->nullable()->after('current_residence_address');
            }

            if (!Schema::hasColumn('persons', 'zone')) {
                $table->string('zone')->nullable()->after('region');
            }

            if (!Schema::hasColumn('persons', 'woreda')) {
                $table->string('woreda')->nullable()->after('zone');
            }

            if (!Schema::hasColumn('persons', 'kebele')) {
                $table->string('kebele')->nullable()->after('woreda');
            }

            if (!Schema::hasColumn('persons', 'education_level')) {
                $table->string('education_level')->nullable()->after('occupation');
            }

            if (!Schema::hasColumn('persons', 'employer_name')) {
                $table->string('employer_name')->nullable()->after('education_level');
            }

            if (!Schema::hasColumn('persons', 'institution_name')) {
                $table->string('institution_name')->nullable()->after('employer_name');
            }

            if (!Schema::hasColumn('persons', 'emergency_contact_name')) {
                $table->string('emergency_contact_name')->nullable()->after('institution_name');
            }

            if (!Schema::hasColumn('persons', 'emergency_contact_phone')) {
                $table->string('emergency_contact_phone')->nullable()->after('emergency_contact_name');
            }

            if (!Schema::hasColumn('persons', 'emergency_contact_relationship')) {
                $table->string('emergency_contact_relationship')->nullable()->after('emergency_contact_phone');
            }

            if (!Schema::hasColumn('persons', 'total_properties_owned')) {
                $table->integer('total_properties_owned')->default(0)->after('emergency_contact_relationship');
            }

            if (!Schema::hasColumn('persons', 'total_residencies')) {
                $table->integer('total_residencies')->default(0)->after('total_properties_owned');
            }

            if (!Schema::hasColumn('persons', 'total_digital_ids')) {
                $table->integer('total_digital_ids')->default(0)->after('total_residencies');
            }

            if (!Schema::hasColumn('persons', 'last_verified_at')) {
                $table->dateTime('last_verified_at')->nullable()->after('total_digital_ids');
            }

            if (!Schema::hasColumn('persons', 'last_updated_by_person_at')) {
                $table->dateTime('last_updated_by_person_at')->nullable()->after('last_verified_at');
            }

            if (!Schema::hasColumn('persons', 'admin_notes')) {
                $table->text('admin_notes')->nullable()->after('last_updated_by_person_at');
            }

            if (!Schema::hasColumn('persons', 'is_flagged')) {
                $table->boolean('is_flagged')->default(false)->after('admin_notes');
            }

            if (!Schema::hasColumn('persons', 'flag_reason')) {
                $table->string('flag_reason')->nullable()->after('is_flagged');
            }

            // Add indexes for better query performance
            if (!Schema::hasIndex('persons', 'persons_person_type_index')) {
                $table->index('person_type');
            }
            if (!Schema::hasIndex('persons', 'persons_verification_level_index')) {
                $table->index('verification_level');
            }
            if (!Schema::hasIndex('persons', 'persons_is_flagged_index')) {
                $table->index('is_flagged');
            }
        });
    }

    public function down(): void
    {
        Schema::table('persons', function (Blueprint $table) {
            $table->dropIndex(['person_type']);
            $table->dropIndex(['verification_level']);
            $table->dropIndex(['is_flagged']);
            // Don't drop fayda_fin and kebele_id_number indexes as they may be used elsewhere

            $table->dropColumn([
                'person_type',
                'relationship_to_owner',
                'email',
                'alternative_phone',
                'passport_number',
                'driving_license_number',
                'current_residence_address',
                'region',
                'zone',
                'woreda',
                'kebele',
                'education_level',
                'employer_name',
                'institution_name',
                'emergency_contact_name',
                'emergency_contact_phone',
                'emergency_contact_relationship',
                'total_properties_owned',
                'total_residencies',
                'total_digital_ids',
                'last_verified_at',
                'last_updated_by_person_at',
                'admin_notes',
                'is_flagged',
                'flag_reason',
            ]);
        });
    }
};
