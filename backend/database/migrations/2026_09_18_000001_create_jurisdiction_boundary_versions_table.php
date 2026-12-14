<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Creates jurisdiction_boundary_versions table to maintain an immutable, auditable
     * legal history of boundaries, tracking provenance metadata (source file, source level,
     * P-code, raw properties) decoupled from internal dynamic hierarchy rules.
     */
    public function up(): void
    {
        Schema::create('jurisdiction_boundary_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jurisdiction_id')->constrained('jurisdictions')->cascadeOnDelete();
            $table->unsignedInteger('version_number')->default(1);
            
            // Canonical boundary representation
            $table->json('boundary_geojson');
            $table->longText('boundary_wkt')->nullable();
            $table->decimal('centroid_lat', 10, 7)->nullable();
            $table->decimal('centroid_lng', 10, 7)->nullable();
            $table->decimal('area_km2', 12, 4)->nullable();

            // Provenance & Source GIS Metadata (Decoupled from internal hierarchy)
            $table->string('source_dataset_name', 255)->default('Manual Upload'); // e.g. "UN OCHA HDX COD-AB", "Sheger Cadastre Bureau"
            $table->string('source_dataset_version', 100)->nullable();             // e.g. "2026-04-17"
            $table->string('source_administrative_level', 50)->nullable();         // e.g. "ADM0", "ADM1", "ADM2", "ADM3"
            $table->string('source_feature_name', 255)->nullable();                // e.g. "Oromia", "Gelan"
            $table->string('source_parent_path', 500)->nullable();                 // e.g. "Ethiopia/Oromia"
            $table->string('source_feature_id', 100)->nullable();                  // e.g. "ET08", "PCODE_12345"
            $table->json('source_properties_json')->nullable();                    // Raw properties from source file

            // Audit & Legal Lifecycle
            $table->string('validation_status', 50)->default('verified');          // verified, draft, superseded
            $table->boolean('is_active')->default(true);
            $table->date('effective_date')->nullable();
            $table->date('superseded_date')->nullable();
            $table->string('change_reason', 500)->nullable();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();

            $table->timestamps();

            $table->index(['jurisdiction_id', 'is_active']);
            $table->index('source_feature_id');
            $table->index('source_administrative_level');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('jurisdiction_boundary_versions');
    }
};
