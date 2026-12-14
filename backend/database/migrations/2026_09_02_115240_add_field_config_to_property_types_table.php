<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Default field_config for the RESIDENTIAL domain.
     *
     * locked = true  → field is mandatory — administrators cannot toggle it off.
     * locked = false → configurable per subtype, defaults to enabled.
     *
     * These defaults are seeded on existing property types and used as the
     * authoritative fallback when field_config is null or a key is missing.
     */
    private function residentialDefaults(): array
    {
        return [
            'physical_specs' => [
                'land_area_sqm'           => ['enabled' => true,  'locked' => true],
                'total_floors'            => ['enabled' => true,  'locked' => false],
                'basement_floors'         => ['enabled' => true,  'locked' => false],
                'year_of_construction'    => ['enabled' => true,  'locked' => true],
                'structure_type'          => ['enabled' => true,  'locked' => true],
                'physical_condition'      => ['enabled' => true,  'locked' => true],
                'water_utility_id'        => ['enabled' => true,  'locked' => false],
                'electricity_utility_id'  => ['enabled' => true,  'locked' => false],
            ],
            'stakeholder_identity' => [
                // ── Permanently locked statutory civil identity fields ──────────
                'first_name'               => ['enabled' => true, 'locked' => true],
                'middle_name'              => ['enabled' => true, 'locked' => true],
                'last_name'                => ['enabled' => true, 'locked' => true],
                'phone'                    => ['enabled' => true, 'locked' => true],
                'fayda_fin'                => ['enabled' => true, 'locked' => true],
                'gender'                   => ['enabled' => true, 'locked' => true],
                'date_of_birth'            => ['enabled' => true, 'locked' => true],
                'nationality'              => ['enabled' => true, 'locked' => true],
                'mother_name'              => ['enabled' => true, 'locked' => true],
                'birth_place'              => ['enabled' => true, 'locked' => true],
                'marital_status'           => ['enabled' => true, 'locked' => true],
                'ownership_type'           => ['enabled' => true, 'locked' => true],
                'acquisition_method'       => ['enabled' => true, 'locked' => true],
                // ── Configurable statutory fields ───────────────────────────────
                'occupation'               => ['enabled' => true, 'locked' => false],
                'ownership_share'          => ['enabled' => true, 'locked' => false],
                'title_deed_doc'           => ['enabled' => true, 'locked' => false],
                'id_card_doc'              => ['enabled' => true, 'locked' => false],
                'acquisition_contract_doc' => ['enabled' => true, 'locked' => false],
            ],
        ];
    }

    /**
     * Default field_config for the NON-RESIDENTIAL domain.
     *
     * Physical specs are identical to residential (parcels are parcels).
     * Stakeholder section replaces domestic household attributes with
     * institutional representative identity attributes.
     */
    private function nonResidentialDefaults(): array
    {
        return [
            'physical_specs' => [
                'land_area_sqm'           => ['enabled' => true,  'locked' => true],
                'total_floors'            => ['enabled' => true,  'locked' => false],
                'basement_floors'         => ['enabled' => true,  'locked' => false],
                'year_of_construction'    => ['enabled' => true,  'locked' => true],
                'structure_type'          => ['enabled' => true,  'locked' => true],
                'physical_condition'      => ['enabled' => true,  'locked' => true],
                'water_utility_id'        => ['enabled' => true,  'locked' => false],
                'electricity_utility_id'  => ['enabled' => true,  'locked' => false],
            ],
            'stakeholder_identity' => [
                // ── Permanently locked representative identity fields ────────────
                'first_name'              => ['enabled' => true, 'locked' => true],
                'middle_name'             => ['enabled' => true, 'locked' => true],
                'last_name'               => ['enabled' => true, 'locked' => true],
                'phone'                   => ['enabled' => true, 'locked' => true],
                'fayda_fin'               => ['enabled' => true, 'locked' => true],
                'gender'                  => ['enabled' => true, 'locked' => true],
                'date_of_birth'           => ['enabled' => true, 'locked' => true],
                'nationality'             => ['enabled' => true, 'locked' => true],
                'mother_name'             => ['enabled' => true, 'locked' => true],
                'birth_place'             => ['enabled' => true, 'locked' => true],
                'marital_status'          => ['enabled' => true, 'locked' => true],
                'ownership_type'          => ['enabled' => true, 'locked' => true],
                'acquisition_method'      => ['enabled' => true, 'locked' => true],
                // ── Institutional-specific configurable fields ──────────────────
                'work_email'              => ['enabled' => true,  'locked' => true],
                'designation'             => ['enabled' => true,  'locked' => true],
                'employee_id'             => ['enabled' => true,  'locked' => false],
                'organization_name'       => ['enabled' => true,  'locked' => false],
                'appointment_letter_doc'  => ['enabled' => true,  'locked' => false],
                'id_card_doc'             => ['enabled' => true,  'locked' => false],
            ],
        ];
    }

    public function up(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            $table->json('field_config')->nullable()->after('schema_version');
        });

        // Seed field_config for all existing property types based on their domain flag.
        $types = DB::table('property_types')
            ->whereNull('deleted_at')
            ->get(['id', 'generates_residency_ledger']);

        foreach ($types as $type) {
            $defaults = $type->generates_residency_ledger
                ? $this->residentialDefaults()
                : $this->nonResidentialDefaults();

            DB::table('property_types')
                ->where('id', $type->id)
                ->update(['field_config' => json_encode($defaults)]);
        }
    }

    public function down(): void
    {
        Schema::table('property_types', function (Blueprint $table) {
            $table->dropColumn('field_config');
        });
    }
};

