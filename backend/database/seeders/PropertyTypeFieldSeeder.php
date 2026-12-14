<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PropertyTypeFieldSeeder extends Seeder
{
    /**
     * Seed example field schemas for specialized property types.
     * These demonstrate the dynamic classification engine and serve as reference implementations.
     *
     * Uses updateOrInsert keyed on (property_type_id, field_code) for idempotency.
     * Must run AFTER PropertyTypeSeeder.
     */
    public function run(): void
    {
        $now = now();

        // Load type IDs
        $types = DB::table('property_types')->pluck('id', 'code');

        // ── Primary School ────────────────────────────────────────────────
        $primarySchoolId = $types['primary_school'] ?? null;
        if ($primarySchoolId) {
            $this->seedPrimarySchool($primarySchoolId, $now);
        }

        // ── Secondary School ──────────────────────────────────────────────
        $secondarySchoolId = $types['secondary_school'] ?? null;
        if ($secondarySchoolId) {
            $this->seedSecondarySchool($secondarySchoolId, $now);
        }

        // ── Hospital ──────────────────────────────────────────────────────
        $hospitalId = $types['hospital'] ?? null;
        if ($hospitalId) {
            $this->seedHospital($hospitalId, $now);
        }

        // ── Kebele House ──────────────────────────────────────────────────
        $kebeleHouseId = $types['kebele_house'] ?? null;
        if ($kebeleHouseId) {
            $this->seedKebeleHouse($kebeleHouseId, $now);
        }

        // ── Private House ─────────────────────────────────────────────────
        $privateHouseId = $types['private_house'] ?? null;
        if ($privateHouseId) {
            $this->seedPrivateHouse($privateHouseId, $now);
        }

        $this->command->info('✅ Property type fields seeded for primary_school, secondary_school, hospital, kebele_house, and private_house.');
    }

    private function seedKebeleHouse(int $typeId, $now): void
    {
        // Sections
        $sections = [
            ['section_key' => 'tenancy_details', 'label' => 'Tenancy Details', 'sort_order' => 1],
            ['section_key' => 'maintenance',     'label' => 'Maintenance & Condition', 'sort_order' => 2],
            ['section_key' => 'utilities',       'label' => 'Utility Connections', 'sort_order' => 3],
        ];

        foreach ($sections as $section) {
            DB::table('property_type_field_sections')->updateOrInsert(
                ['property_type_id' => $typeId, 'section_key' => $section['section_key']],
                array_merge($section, ['property_type_id' => $typeId, 'is_active' => true])
            );
        }

        $sectionIds = DB::table('property_type_field_sections')->where('property_type_id', $typeId)->pluck('id', 'section_key');

        $fields = [
            ['section_key' => 'tenancy_details', 'field_code' => 'contract_number', 'label' => 'Rental Contract Number', 'field_type' => 'text', 'is_required' => true, 'is_searchable' => true, 'sort_order' => 1],
            ['section_key' => 'tenancy_details', 'field_code' => 'monthly_rent', 'label' => 'Monthly Rent (ETB)', 'field_type' => 'number', 'is_required' => true, 'sort_order' => 2],
            ['section_key' => 'tenancy_details', 'field_code' => 'last_payment_date', 'label' => 'Last Payment Date', 'field_type' => 'date', 'sort_order' => 3],
            ['section_key' => 'maintenance', 'field_code' => 'condition_status', 'label' => 'Physical Condition', 'field_type' => 'select', 'is_required' => true, 'sort_order' => 1, 'options' => json_encode([['value' => 'excellent', 'label' => 'Excellent'], ['value' => 'good', 'label' => 'Good'], ['value' => 'needs_repair', 'label' => 'Needs Minor Repair'], ['value' => 'dilapidated', 'label' => 'Dilapidated']])],
            ['section_key' => 'utilities', 'field_code' => 'electric_meter_no', 'label' => 'Electric Meter Number', 'field_type' => 'text', 'sort_order' => 1],
            ['section_key' => 'utilities', 'field_code' => 'water_meter_no', 'label' => 'Water Meter Number', 'field_type' => 'text', 'sort_order' => 2],
        ];

        $this->insertFields($typeId, $fields, $sectionIds, $now);
    }

    private function seedPrivateHouse(int $typeId, $now): void
    {
        $sections = [
            ['section_key' => 'specifications', 'label' => 'Property Specifications', 'sort_order' => 1],
            ['section_key' => 'infrastructure', 'label' => 'Infrastructure & Amenities', 'sort_order' => 2],
        ];

        foreach ($sections as $section) {
            DB::table('property_type_field_sections')->updateOrInsert(
                ['property_type_id' => $typeId, 'section_key' => $section['section_key']],
                array_merge($section, ['property_type_id' => $typeId, 'is_active' => true])
            );
        }

        $sectionIds = DB::table('property_type_field_sections')->where('property_type_id', $typeId)->pluck('id', 'section_key');

        $fields = [
            ['section_key' => 'specifications', 'field_code' => 'total_area_sqm', 'label' => 'Total Area (sqm)', 'field_type' => 'number', 'is_required' => true, 'is_searchable' => true, 'sort_order' => 1],
            ['section_key' => 'specifications', 'field_code' => 'floor_count', 'label' => 'Number of Floors', 'field_type' => 'number', 'sort_order' => 2],
            ['section_key' => 'specifications', 'field_code' => 'bedroom_count', 'label' => 'Number of Bedrooms', 'field_type' => 'number', 'sort_order' => 3],
            ['section_key' => 'specifications', 'field_code' => 'construction_year', 'label' => 'Year of Construction', 'field_type' => 'number', 'sort_order' => 4],
            ['section_key' => 'infrastructure', 'field_code' => 'has_fence', 'label' => 'Has Perimeter Fence', 'field_type' => 'boolean', 'sort_order' => 1],
            ['section_key' => 'infrastructure', 'field_code' => 'has_garden', 'label' => 'Has Garden / Green Area', 'field_type' => 'boolean', 'sort_order' => 2],
            ['section_key' => 'infrastructure', 'field_code' => 'parking_capacity', 'label' => 'Parking Capacity', 'field_type' => 'number', 'sort_order' => 3],
        ];

        $this->insertFields($typeId, $fields, $sectionIds, $now);
    }

    private function seedPrimarySchool(int $typeId, $now): void
    {
        $sections = [
            ['section_key' => 'general_information', 'label' => 'General Information', 'sort_order' => 1],
            ['section_key' => 'capacity',             'label' => 'Capacity',             'sort_order' => 2],
        ];

        foreach ($sections as $section) {
            DB::table('property_type_field_sections')->updateOrInsert(
                ['property_type_id' => $typeId, 'section_key' => $section['section_key']],
                array_merge($section, ['property_type_id' => $typeId, 'is_active' => true])
            );
        }

        $sectionIds = DB::table('property_type_field_sections')->where('property_type_id', $typeId)->pluck('id', 'section_key');

        $fields = [
            ['section_key' => 'general_information', 'field_code' => 'school_name', 'label' => 'School Name', 'field_type' => 'text', 'is_required' => true, 'is_searchable' => true, 'sort_order' => 1],
            ['section_key' => 'general_information', 'field_code' => 'school_type', 'label' => 'School Type', 'field_type' => 'select', 'is_required' => true, 'sort_order' => 2, 'options' => json_encode([['value' => 'public', 'label' => 'Public'], ['value' => 'private', 'label' => 'Private']])],
            ['section_key' => 'capacity', 'field_code' => 'student_capacity', 'label' => 'Student Capacity', 'field_type' => 'number', 'is_required' => true, 'sort_order' => 1],
        ];

        $this->insertFields($typeId, $fields, $sectionIds, $now);
    }

    private function seedHospital(int $typeId, $now): void
    {
        $sections = [
            ['section_key' => 'general_information', 'label' => 'General Information', 'sort_order' => 1],
            ['section_key' => 'capacity',             'label' => 'Capacity',             'sort_order' => 2],
        ];

        foreach ($sections as $section) {
            DB::table('property_type_field_sections')->updateOrInsert(
                ['property_type_id' => $typeId, 'section_key' => $section['section_key']],
                array_merge($section, ['property_type_id' => $typeId, 'is_active' => true])
            );
        }

        $sectionIds = DB::table('property_type_field_sections')->where('property_type_id', $typeId)->pluck('id', 'section_key');

        $fields = [
            ['section_key' => 'general_information', 'field_code' => 'hospital_name', 'label' => 'Hospital Name', 'field_type' => 'text', 'is_required' => true, 'is_searchable' => true, 'sort_order' => 1],
            ['section_key' => 'capacity', 'field_code' => 'bed_capacity', 'label' => 'Bed Capacity', 'field_type' => 'number', 'is_required' => true, 'sort_order' => 1],
        ];

        $this->insertFields($typeId, $fields, $sectionIds, $now);
    }

    private function seedSecondarySchool(int $typeId, $now): void
    {
        $sections = [
            ['section_key' => 'general_information', 'label' => 'General Information', 'sort_order' => 1],
            ['section_key' => 'capacity',             'label' => 'Capacity',             'sort_order' => 2],
        ];

        foreach ($sections as $section) {
            DB::table('property_type_field_sections')->updateOrInsert(
                ['property_type_id' => $typeId, 'section_key' => $section['section_key']],
                array_merge($section, ['property_type_id' => $typeId, 'is_active' => true])
            );
        }

        $sectionIds = DB::table('property_type_field_sections')->where('property_type_id', $typeId)->pluck('id', 'section_key');

        $fields = [
            ['section_key' => 'general_information', 'field_code' => 'school_name', 'label' => 'School Name', 'field_type' => 'text', 'is_required' => true, 'is_searchable' => true, 'sort_order' => 1],
            ['section_key' => 'general_information', 'field_code' => 'school_type', 'label' => 'School Type', 'field_type' => 'select', 'is_required' => true, 'sort_order' => 2, 'options' => json_encode([['value' => 'public', 'label' => 'Public'], ['value' => 'private', 'label' => 'Private']])],
            ['section_key' => 'capacity', 'field_code' => 'student_capacity', 'label' => 'Student Capacity', 'field_type' => 'number', 'is_required' => true, 'sort_order' => 1],
        ];

        $this->insertFields($typeId, $fields, $sectionIds, $now);
    }

    private function insertFields(int $typeId, array $fields, $sectionIds, $now): void
    {
        foreach ($fields as $field) {
            $sectionKey = $field['section_key'];
            $sectionId  = $sectionIds[$sectionKey] ?? null;
            unset($field['section_key']);

            DB::table('property_type_fields')->updateOrInsert(
                ['property_type_id' => $typeId, 'field_code' => $field['field_code']],
                array_merge($field, [
                    'property_type_id' => $typeId,
                    'section_id'       => $sectionId,
                    'is_active'        => true,
                    'is_searchable'    => $field['is_searchable'] ?? false,
                    'is_public'        => true,
                    'created_at'       => $now,
                ])
            );
        }
    }
}
