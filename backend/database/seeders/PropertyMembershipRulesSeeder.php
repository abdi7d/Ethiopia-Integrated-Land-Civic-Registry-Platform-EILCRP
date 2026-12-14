<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds property_membership_rules with all valid membership types per property category.
 *
 * This fixes the production bug where property_type_resident_types was empty,
 * causing ResidentController::storeMultiple() to always reject submissions.
 *
 * Column: resident_type  = the membership_type value stored in property_memberships
 * Column: digital_id_type_code = short code used in ID number: ET-{CAT}-{YEAR}-{CODE}-{SEQ}
 *
 * Category codes: residential, educational, commercial, government, healthcare,
 *                 religious, industrial, infrastructure, agricultural
 */
class PropertyMembershipRulesSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // Build a map: property_category_code → [property_type_definition_id, ...]
        // property_type_definitions.id mirrors property_types.id (same IDs, per seeder)
        $definitionIds = DB::table('property_type_definitions')
            ->join('property_types', 'property_type_definitions.id', '=', 'property_types.id')
            ->join('property_categories', 'property_types.property_category_id', '=', 'property_categories.id')
            ->select('property_type_definitions.id', 'property_categories.code as category_code')
            ->get()
            ->groupBy('category_code');

        $rules = $this->getRules();
        $seeded = 0;

        foreach ($rules as $categoryCode => $membershipTypes) {
            $defIds = ($definitionIds[$categoryCode] ?? collect())->pluck('id')->toArray();

            if (empty($defIds)) {
                $this->command->warn("⚠️  No property_type_definitions found for category: {$categoryCode}");
                continue;
            }

            foreach ($defIds as $defId) {
                foreach ($membershipTypes as $rule) {
                    DB::table('property_membership_rules')->updateOrInsert(
                        [
                            'property_type_definition_id' => $defId,
                            'resident_type'               => $rule['type'],
                        ],
                        [
                            'description'            => $rule['description'],
                            'requires_approval'      => $rule['requires_approval'] ?? true,
                            'is_primary_role'        => $rule['is_primary_role'] ?? false,
                            'generates_digital_id'   => $rule['generates_digital_id'] ?? true,
                            'digital_id_type_code'   => $rule['id_code'],
                            'property_category_code' => $categoryCode,
                            'created_at'             => $now,
                            'updated_at'             => $now,
                        ]
                    );
                    $seeded++;
                }
            }
        }

        $this->command->info("✅ Property membership rules seeded: {$seeded} rules.");
    }

    /**
     * Returns all membership rules grouped by property_category_code.
     *
     * is_primary_role = true   → primary manager/administrator of the property
     * generates_digital_id     → approval triggers DigitalIdentity creation
     * id_code                  → 2-char code in ID number format
     */
    private function getRules(): array
    {
        return [

            // ── RESIDENTIAL ──────────────────────────────────────────────────
            'residential' => [
                // Primary roles
                ['type' => 'owner',              'id_code' => 'OW', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Legal property owner'],
                ['type' => 'tenant_primary',     'id_code' => 'TP', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Primary tenant responsible for the property'],
                ['type' => 'government_assigned','id_code' => 'GA', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Government-assigned primary occupant'],
                // Secondary roles
                ['type' => 'spouse',             'id_code' => 'SP', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Spouse of primary member'],
                ['type' => 'child',              'id_code' => 'CH', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Child of primary member'],
                ['type' => 'relative',           'id_code' => 'RL', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Relative of primary member'],
                ['type' => 'tenant',             'id_code' => 'TN', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Secondary tenant or sub-tenant'],
                ['type' => 'domestic_worker',    'id_code' => 'DW', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Domestic worker living on premises'],
                ['type' => 'caretaker',          'id_code' => 'CT', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Property caretaker'],
                // Legacy aliases (backward compat with current resident_requests.request_type)
                ['type' => 'family_member',      'id_code' => 'FM', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Family member (legacy alias for spouse/child/relative)'],
            ],

            // ── EDUCATIONAL ──────────────────────────────────────────────────
            'educational' => [
                // Primary roles
                ['type' => 'principal',          'id_code' => 'PR', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'School/university principal'],
                ['type' => 'director',           'id_code' => 'DR', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Director of educational institution'],
                ['type' => 'administrator',      'id_code' => 'AD', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Administrative head'],
                // Secondary roles
                ['type' => 'student',            'id_code' => 'ST', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Enrolled student'],
                ['type' => 'teacher',            'id_code' => 'TC', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Teaching staff member'],
                ['type' => 'staff',              'id_code' => 'SF', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Non-teaching staff'],
                ['type' => 'security',           'id_code' => 'SC', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => true,  'description' => 'Security personnel'],
                ['type' => 'cleaner',            'id_code' => 'CL', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => true,  'description' => 'Cleaning staff'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'External contractor'],
            ],

            // ── COMMERCIAL ───────────────────────────────────────────────────
            'commercial' => [
                // Primary roles
                ['type' => 'owner',              'id_code' => 'OW', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Business owner'],
                ['type' => 'manager',            'id_code' => 'MG', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Business manager / operator'],
                ['type' => 'operator',           'id_code' => 'OP', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Operational manager'],
                // Secondary roles
                ['type' => 'employee',           'id_code' => 'EM', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Registered employee'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'External contractor'],
                ['type' => 'tenant_business',    'id_code' => 'TB', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Business tenant occupying a unit'],
                ['type' => 'security',           'id_code' => 'SC', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => true,  'description' => 'Security personnel'],
                ['type' => 'cleaner',            'id_code' => 'CL', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'Cleaning staff'],
            ],

            // ── GOVERNMENT ───────────────────────────────────────────────────
            'government' => [
                // Primary roles
                ['type' => 'office_head',        'id_code' => 'OH', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Head of government office'],
                ['type' => 'director',           'id_code' => 'DR', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Director/Commissioner'],
                ['type' => 'administrator',      'id_code' => 'AD', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Administrative head'],
                // Secondary roles
                ['type' => 'employee',           'id_code' => 'EM', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Government employee'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'External contractor'],
                ['type' => 'security',           'id_code' => 'SC', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => true,  'description' => 'Security personnel'],
            ],

            // ── HEALTHCARE ───────────────────────────────────────────────────
            'healthcare' => [
                // Primary roles
                ['type' => 'director',           'id_code' => 'DR', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Medical director / chief administrator'],
                ['type' => 'administrator',      'id_code' => 'AD', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Hospital administrator'],
                ['type' => 'head_doctor',        'id_code' => 'HD', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Chief medical officer'],
                // Secondary roles
                ['type' => 'doctor',             'id_code' => 'DC', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Medical doctor on staff'],
                ['type' => 'nurse',              'id_code' => 'NR', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Nursing staff'],
                ['type' => 'staff',              'id_code' => 'SF', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Non-medical staff'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'External contractor'],
            ],

            // ── RELIGIOUS ────────────────────────────────────────────────────
            'religious' => [
                // Primary roles
                ['type' => 'administrator',      'id_code' => 'AD', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Religious institution administrator'],
                ['type' => 'manager',            'id_code' => 'MG', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Facility manager'],
                // Secondary roles
                ['type' => 'staff',              'id_code' => 'SF', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Religious institution staff'],
                ['type' => 'member',             'id_code' => 'MB', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'Registered congregation member'],
                ['type' => 'security',           'id_code' => 'SC', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'Security personnel'],
            ],

            // ── INDUSTRIAL ───────────────────────────────────────────────────
            'industrial' => [
                // Primary roles
                ['type' => 'owner',              'id_code' => 'OW', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Facility owner'],
                ['type' => 'manager',            'id_code' => 'MG', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Operations manager'],
                // Secondary roles
                ['type' => 'employee',           'id_code' => 'EM', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Registered worker/employee'],
                ['type' => 'worker',             'id_code' => 'WK', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Production floor worker'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'External contractor'],
                ['type' => 'security',           'id_code' => 'SC', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => true,  'description' => 'Security personnel'],
            ],

            // ── AGRICULTURAL ─────────────────────────────────────────────────
            'agricultural' => [
                ['type' => 'owner',              'id_code' => 'OW', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Farm owner'],
                ['type' => 'manager',            'id_code' => 'MG', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Farm manager'],
                ['type' => 'worker',             'id_code' => 'WK', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Agricultural worker'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'Seasonal contractor'],
            ],

            // ── INFRASTRUCTURE ───────────────────────────────────────────────
            'infrastructure' => [
                ['type' => 'operator',           'id_code' => 'OP', 'is_primary_role' => true,  'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Facility operator'],
                ['type' => 'technician',         'id_code' => 'TK', 'is_primary_role' => false, 'generates_digital_id' => true,  'requires_approval' => true,  'description' => 'Technical staff'],
                ['type' => 'contractor',         'id_code' => 'CO', 'is_primary_role' => false, 'generates_digital_id' => false, 'requires_approval' => false, 'description' => 'External contractor'],
            ],

        ];
    }
}
