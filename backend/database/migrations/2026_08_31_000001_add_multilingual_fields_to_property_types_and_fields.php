<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Adds multilingual translation columns (Amharic & Afaan Oromoo) to dynamic property configurations:
     * - property_categories (name_am, name_om)
     * - property_types (name_am, name_om, description_am, description_om)
     * - property_type_field_sections (label_am, label_om)
     * - property_type_fields (label_am, label_om, placeholder_am, placeholder_om, help_text_am, help_text_om)
     */
    public function up(): void
    {
        // 1. Property Categories
        Schema::table('property_categories', function (Blueprint $table) {
            if (!Schema::hasColumn('property_categories', 'name_am')) {
                $table->string('name_am', 100)->nullable()->after('name');
            }
            if (!Schema::hasColumn('property_categories', 'name_om')) {
                $table->string('name_om', 100)->nullable()->after('name_am');
            }
        });

        // 2. Property Types
        Schema::table('property_types', function (Blueprint $table) {
            if (!Schema::hasColumn('property_types', 'name_am')) {
                $table->string('name_am', 100)->nullable()->after('name');
            }
            if (!Schema::hasColumn('property_types', 'name_om')) {
                $table->string('name_om', 100)->nullable()->after('name_am');
            }
            if (!Schema::hasColumn('property_types', 'description_am')) {
                $table->text('description_am')->nullable()->after('description');
            }
            if (!Schema::hasColumn('property_types', 'description_om')) {
                $table->text('description_om')->nullable()->after('description_am');
            }
        });

        // 3. Property Type Field Sections
        Schema::table('property_type_field_sections', function (Blueprint $table) {
            if (!Schema::hasColumn('property_type_field_sections', 'label_am')) {
                $table->string('label_am', 100)->nullable()->after('label');
            }
            if (!Schema::hasColumn('property_type_field_sections', 'label_om')) {
                $table->string('label_om', 100)->nullable()->after('label_am');
            }
        });

        // 4. Property Type Fields
        Schema::table('property_type_fields', function (Blueprint $table) {
            if (!Schema::hasColumn('property_type_fields', 'label_am')) {
                $table->string('label_am', 100)->nullable()->after('label');
            }
            if (!Schema::hasColumn('property_type_fields', 'label_om')) {
                $table->string('label_om', 100)->nullable()->after('label_am');
            }
            if (!Schema::hasColumn('property_type_fields', 'placeholder_am')) {
                $table->string('placeholder_am', 255)->nullable()->after('placeholder');
            }
            if (!Schema::hasColumn('property_type_fields', 'placeholder_om')) {
                $table->string('placeholder_om', 255)->nullable()->after('placeholder_am');
            }
            if (!Schema::hasColumn('property_type_fields', 'help_text_am')) {
                $table->text('help_text_am')->nullable()->after('help_text');
            }
            if (!Schema::hasColumn('property_type_fields', 'help_text_om')) {
                $table->text('help_text_om')->nullable()->after('help_text_am');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('property_type_fields', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('property_type_fields', 'label_am') ? 'label_am' : null,
                Schema::hasColumn('property_type_fields', 'label_om') ? 'label_om' : null,
                Schema::hasColumn('property_type_fields', 'placeholder_am') ? 'placeholder_am' : null,
                Schema::hasColumn('property_type_fields', 'placeholder_om') ? 'placeholder_om' : null,
                Schema::hasColumn('property_type_fields', 'help_text_am') ? 'help_text_am' : null,
                Schema::hasColumn('property_type_fields', 'help_text_om') ? 'help_text_om' : null,
            ]);
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('property_type_field_sections', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('property_type_field_sections', 'label_am') ? 'label_am' : null,
                Schema::hasColumn('property_type_field_sections', 'label_om') ? 'label_om' : null,
            ]);
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('property_types', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('property_types', 'name_am') ? 'name_am' : null,
                Schema::hasColumn('property_types', 'name_om') ? 'name_om' : null,
                Schema::hasColumn('property_types', 'description_am') ? 'description_am' : null,
                Schema::hasColumn('property_types', 'description_om') ? 'description_om' : null,
            ]);
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('property_categories', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('property_categories', 'name_am') ? 'name_am' : null,
                Schema::hasColumn('property_categories', 'name_om') ? 'name_om' : null,
            ]);
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
