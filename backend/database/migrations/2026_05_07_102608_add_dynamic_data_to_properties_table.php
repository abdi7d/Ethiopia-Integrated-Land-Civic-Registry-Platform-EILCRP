<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Adds `schema_version_id` and `dynamic_data` JSON columns to the `properties` table.
     *
     * schema_version_id: Snapshot of property_types.schema_version at the time the property's
     *                    dynamic_data was last saved. Allows detecting schema drift on old records.
     *
     * dynamic_data: JSONB-style JSON column storing all type-specific field values.
     *               e.g. {"school_name": "Gelan Primary", "student_capacity": 650, "has_library": true}
     *               Keys correspond to property_type_fields.field_code values.
     *               DO NOT use EAV tables — JSON is simpler, faster, and avoids N+1 queries.
     *
     * The existing `metadata` column is intentionally retained for backward compatibility.
     */
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            // Snapshot of the schema version at the time dynamic_data was last saved.
            // Used to detect when a property's data was saved against an older field schema.
            $table->unsignedInteger('schema_version_id')
                  ->nullable()
                  ->after('property_type_id');

            // Type-specific dynamic field values — keys are field_code values from property_type_fields.
            // Nullable — properties without a type or with no dynamic fields will have NULL here.
            $table->json('dynamic_data')
                  ->nullable()
                  ->after('schema_version_id');

            // Note: The existing `metadata` JSON column is retained alongside dynamic_data
            // for backward compatibility. It stores legacy per-type data from before the
            // dynamic classification engine was introduced.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn(['schema_version_id', 'dynamic_data']);
        });
    }
};
