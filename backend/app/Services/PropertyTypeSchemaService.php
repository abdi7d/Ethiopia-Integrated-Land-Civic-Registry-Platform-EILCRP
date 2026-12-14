<?php

namespace App\Services;

use App\Models\PropertyType;
use App\Models\PropertyTypeField;
use Illuminate\Support\Facades\Cache;

/**
 * PropertyTypeSchemaService
 *
 * Single authoritative source for the full schema of any property type.
 * Returns a structured, domain-aware schema object consumed by:
 *   - Configuration UI (SubtypeSchemaPage)
 *   - Live Form Simulator (LiveSchemaPreview)
 *   - Property Registration Form (PropertyFormPage, RegisterOwner)
 *
 * Architecture — 4 Sections:
 *   1. Physical Specs (universal, DB-toggled, cached)
 *   2. Stakeholder Identity (universal, domain-differentiated, DB-toggled)
 *   3. Domain Business Logic (system-enforced, NOT configurable)
 *   4. Global Catalog & Disabled Library (for the schema builder UI)
 */
class PropertyTypeSchemaService
{
    // ─── Human-readable labels and metadata for core fields ─────────────────────

    private array $physicalSpecsMeta = [
        // ── Mandatory Locked Cadastre Attributes ────────────────────────────────────
        'land_area_sqm'          => ['label' => 'Land Area (m²)',         'label_am' => 'የቦታ ስፋት (ካሬ ሜ)',    'label_om' => "Bal'ina Lafaa (m²)",       'desc' => 'Total plot size in square meters'],
        'year_of_construction'   => ['label' => 'Year of Construction',   'label_am' => 'የግንባታ ዓመት',         'label_om' => 'Bara Ijaarsaa',           'desc' => 'Year the building was constructed'],
        'structure_type'         => ['label' => 'Structure Type',         'label_am' => 'የህንፃ ዓይነት',          'label_om' => 'Gosa Ijaarsaa',           'desc' => 'e.g. Concrete, Steel Frame, Masonry, Wood'],
        'physical_condition'     => ['label' => 'Physical Condition',     'label_am' => 'አካላዊ ሁኔታ',          'label_om' => 'Haala Qaamaa',            'desc' => 'Overall structural condition rating'],

        // ── Configurable Engineering & Utility Attributes ───────────────────────────
        'total_floors'           => ['label' => 'Total Floors',           'label_am' => 'ጠቅላላ ፎቅ',          'label_om' => 'Darii Lafarraa',          'desc' => 'Number of above-ground floors'],
        'basement_floors'        => ['label' => 'Basement Floors',        'label_am' => 'የቤቴሮ ፎቅ',           'label_om' => 'Darii Lafa Jalaa',        'desc' => 'Number of underground/basement levels'],
        'water_utility_id'       => ['label' => 'Water Utility Meter ID', 'label_am' => 'የውሃ ሜትር ቁጥር',       'label_om' => 'Lakk. Bishaanii',         'desc' => 'Municipal water supply meter account ID'],
        'electricity_utility_id' => ['label' => 'Electricity Account ID', 'label_am' => 'የኤሌክትሪክ ቁጥር',      'label_om' => 'Lakk. Ibsaa',             'desc' => 'Electric utility account reference number'],
    ];

    private array $residentialStakeholderMeta = [
        'first_name'               => ['label' => 'First Name',              'label_am' => 'ስም',                   'label_om' => 'Maqaa Dura',              'desc' => 'Legal given name'],
        'middle_name'              => ['label' => "Father's Name",            'label_am' => 'የአባት ስም',              'label_om' => 'Maqaa Abbaa',             'desc' => 'Patronymic / father name'],
        'last_name'                => ['label' => "Grandfather's Name",       'label_am' => 'የአያት ስም',              'label_om' => 'Maqaa Akaakayyuu',        'desc' => 'Grandfather family name'],
        'phone'                    => ['label' => 'Primary Phone',            'label_am' => 'ስልክ ቁጥር',             'label_om' => 'Lakk. Bilbilaa',          'desc' => 'Mobile contact number'],
        'fayda_fin'                => ['label' => 'Fayda National ID',        'label_am' => 'ፋይዳ ብሄራዊ መታወቂያ',    'label_om' => 'Fayda ID / Lakk. Eenyummaa', 'desc' => 'National Fayda FIN (auto-syncs biometric data)'],
        'gender'                   => ['label' => 'Gender',                   'label_am' => 'ፆታ',                   'label_om' => 'Saala',                   'desc' => 'Legal sex / gender'],
        'date_of_birth'            => ['label' => 'Date of Birth',            'label_am' => 'የትውልድ ቀን',            'label_om' => 'Guyyaa Dhalootaa',        'desc' => 'Synced from Fayda Digital ID'],
        'nationality'              => ['label' => 'Nationality',              'label_am' => 'ዜግነት',                  'label_om' => 'Lammummaa',               'desc' => 'Legal citizenship status'],
        'mother_name'              => ['label' => "Mother's Full Name",       'label_am' => 'የእናት ሙሉ ስም',          'label_om' => 'Maqaa Haadhaa',           'desc' => 'Synced from Fayda Digital ID'],
        'birth_place'              => ['label' => 'Place of Birth',           'label_am' => 'የትውልድ ቦታ',            'label_om' => 'Bakka Dhalootaa',         'desc' => 'City / Kebele of origin'],
        'marital_status'           => ['label' => 'Marital Status',           'label_am' => 'የጋብቻ ሁኔታ',            'label_om' => 'Haala Fuudhaa Heerumaa',  'desc' => 'Single, Married, Divorced, Widowed'],
        'ownership_type'           => ['label' => 'Ownership Type',           'label_am' => 'የሀብት ዓይነት',            'label_om' => 'Gosa Qabiyyee',           'desc' => 'Sole, Joint, Cooperative, Corporate'],
        'acquisition_method'       => ['label' => 'Acquisition Method',       'label_am' => 'ምዝገባ ዘዴ',             'label_om' => 'Haala Argannoo',          'desc' => 'Purchase, Inheritance, Allocation, Gift, Court'],
        'occupation'               => ['label' => 'Occupation',               'label_am' => 'ሥራ',                   'label_om' => 'Hojii / Daldala',         'desc' => 'Employment / profession'],
        'ownership_share'          => ['label' => 'Ownership Share (%)',       'label_am' => 'ድርሻ (%)',               'label_om' => 'Qooda Qabiyyee (%)',      'desc' => 'Percentage share for joint ownership'],
        'title_deed_doc'           => ['label' => 'Title Deed / LHC PDF',     'label_am' => 'ሰነድ / ካርታ',           'label_om' => 'Sanadaa Mirga Qabiyyee',  'desc' => 'Land holding certificate or title deed upload'],
        'id_card_doc'              => ['label' => 'ID Card / Passport Scan',  'label_am' => 'መታወቂያ / ፓስፖርት',      'label_om' => 'Waraqaa Eenyummaa',       'desc' => 'Kebele ID or Passport document'],
        'acquisition_contract_doc' => ['label' => 'Acquisition Contract',     'label_am' => 'የሽያጭ ውል',             'label_om' => 'Waliigaltee Argannoo',    'desc' => 'Sales / inheritance / allocation contract document'],
    ];

    private array $nonResidentialStakeholderMeta = [
        'first_name'              => ['label' => 'Representative First Name',   'label_am' => 'ስም',                       'label_om' => 'Maqaa Dura Bakka Bu\'aa',  'desc' => 'Legal given name of authorized representative'],
        'middle_name'             => ['label' => "Representative Father's Name",'label_am' => 'የአባት ስም',                  'label_om' => 'Maqaa Abbaa Bakka Bu\'aa', 'desc' => 'Patronymic name'],
        'last_name'               => ['label' => "Representative Grandfather",  'label_am' => 'የአያት ስም',                  'label_om' => 'Maqaa Akaakayyuu',         'desc' => 'Grandfather family name'],
        'phone'                   => ['label' => 'Official Phone Number',       'label_am' => 'ኦፊሴላዊ ስልክ',               'label_om' => 'Lakk. Bilbila Hojii',      'desc' => 'Official contact number'],
        'fayda_fin'               => ['label' => 'Fayda National ID',           'label_am' => 'ፋይዳ ብሄራዊ መታወቂያ',         'label_om' => 'Fayda ID / Lakk. Eenyummaa', 'desc' => 'National Fayda FIN of authorized representative'],
        'gender'                  => ['label' => 'Gender',                      'label_am' => 'ፆታ',                        'label_om' => 'Saala',                   'desc' => 'Legal sex / gender'],
        'date_of_birth'           => ['label' => 'Date of Birth',               'label_am' => 'የትውልድ ቀን',                'label_om' => 'Guyyaa Dhalootaa',        'desc' => 'Date of birth from Fayda record'],
        'nationality'             => ['label' => 'Nationality',                 'label_am' => 'ዜግነት',                      'label_om' => 'Lammummaa',               'desc' => 'Legal citizenship status'],
        'mother_name'             => ['label' => "Mother's Full Name",          'label_am' => 'የእናት ሙሉ ስም',              'label_om' => 'Maqaa Haadhaa',           'desc' => "Representative's mother full name"],
        'birth_place'             => ['label' => 'Place of Birth',              'label_am' => 'የትውልድ ቦታ',                'label_om' => 'Bakka Dhalootaa',         'desc' => 'City / Kebele of origin'],
        'marital_status'          => ['label' => 'Marital Status',              'label_am' => 'የጋብቻ ሁኔታ',                'label_om' => 'Haala Fuudhaa Heerumaa',  'desc' => 'Single, Married, Divorced, Widowed'],
        'ownership_type'          => ['label' => 'Ownership / Stakeholder Type','label_am' => 'የሀብት ዓይነት',               'label_om' => 'Gosa Qabiyyee Dhaabbataa','desc' => 'Institutional, Corporate, Government, NGO'],
        'acquisition_method'      => ['label' => 'Acquisition Method',          'label_am' => 'ምዝገባ ዘዴ',                 'label_om' => 'Haala Argannoo',          'desc' => 'Government Grant, Purchase, Inheritance, Donation'],
        'work_email'              => ['label' => 'Official Work Email',         'label_am' => 'ኦፊሴላዊ ኢሜይል',             'label_om' => 'Imeelii Hojii',            'desc' => 'Institutional email of the authorized representative'],
        'designation'             => ['label' => 'Role / Designation',          'label_am' => 'ሚና / ኃላፊነት',              'label_om' => 'Gahee Hojii',              'desc' => 'e.g. Principal, General Manager, Director, Head Doctor'],
        'employee_id'             => ['label' => 'Staff / Employee ID',         'label_am' => 'የሰራተኛ መታወቂያ',           'label_om' => 'Lakk. Eenyummaa Hojjetaa', 'desc' => 'Internal staff registry or employee ID number'],
        'organization_name'       => ['label' => 'Organization / Brand Name',   'label_am' => 'ድርጅት ስም',                 'label_om' => 'Maqaa Dhaabbataa',         'desc' => 'Operating name of the institution or organization'],
        'appointment_letter_doc'  => ['label' => 'Appointment / Authorization', 'label_am' => 'የሹመት ደብዳቤ',               'label_om' => 'Xalayaa Muudamaa',         'desc' => 'Authorization letter or official appointment document'],
        'id_card_doc'             => ['label' => 'ID Card / Passport Scan',     'label_am' => 'መታወቂያ / ፓስፖርት',         'label_om' => 'Waraqaa Eenyummaa',       'desc' => 'Kebele ID, staff ID, or Passport document'],
    ];

    /**
     * Domain Business Logic fields for Residential properties.
     * These are system-enforced — not configurable by administrators.
     */
    private array $residentialDomainFields = [
        ['key' => 'emergency_contact_name',   'label' => 'Emergency Contact Name',     'label_am' => 'የአደጋ ጊዜ ተጠሪ ስም',         'label_om' => 'Maqaa Nama Hatattamaa',         'type' => 'text',    'locked' => true, 'desc' => 'Emergency next-of-kin legal contact name'],
        ['key' => 'emergency_contact_phone',  'label' => 'Emergency Contact Phone',    'label_am' => 'የአደጋ ጊዜ ተጠሪ ስልክ',        'label_om' => 'Lakk. Bilbila Hatattamaa',      'type' => 'text',    'locked' => true, 'desc' => 'Emergency next-of-kin mobile phone number'],
        ['key' => 'residency_scenario',        'label' => 'Residency Scenario',         'label_am' => 'የመኖሪያ ሁኔታ',              'label_om' => 'Haala Jiraattotaa',             'type' => 'scenario','locked' => true, 'desc' => 'On-Site Resident | Intra-City Resident | External Commuter'],
    ];

    /**
     * Domain Business Logic fields for Non-Residential properties.
     * These are system-enforced — not configurable by administrators.
     */
    private array $nonResidentialDomainFields = [
        ['key' => 'stakeholder_scenario',   'label' => 'Stakeholder Origin Mode',  'type' => 'scenario', 'locked' => true, 'desc' => 'In-City Resident Stakeholder | External Commuter Representative'],
    ];

    // ─── Main Public API ─────────────────────────────────────────────────────────

    /**
     * Returns the complete, authoritative 4-section schema for a property type.
     * Result is cached by type ID. Cache is cleared by updateSchemaConfig().
     */
    public function getFullSchema(PropertyType $type): array
    {
        $cacheKey = "property_type_full_schema_{$type->id}";

        return Cache::remember($cacheKey, 300, function () use ($type) {
            return $this->buildFullSchema($type);
        });
    }

    /**
     * Persists a single field toggle (enable/disable) into field_config JSON.
     * Refuses to update locked fields.
     */
    public function updateSchemaConfig(PropertyType $type, string $section, string $key, bool $enabled): array
    {
        $isResidential = (bool) $type->generates_residency_ledger;
        $defaultConfig = $isResidential
            ? $this->getResidentialDefaultConfig()
            : $this->getNonResidentialDefaultConfig();

        // Retrieve existing config and merge with defaults so all keys are present
        $config = $type->field_config ?? [];

        foreach (['physical_specs', 'stakeholder_identity'] as $sec) {
            if (! isset($config[$sec]) || ! is_array($config[$sec])) {
                $config[$sec] = $defaultConfig[$sec];
            } else {
                foreach ($defaultConfig[$sec] as $k => $def) {
                    if (! isset($config[$sec][$k])) {
                        $config[$sec][$k] = $def;
                    }
                }
            }
        }

        // Validate section exists
        if (! isset($config[$section])) {
            throw new \InvalidArgumentException("Section '{$section}' is invalid.");
        }

        // Validate field exists in section
        if (! isset($config[$section][$key])) {
            throw new \InvalidArgumentException("Field '{$key}' not found in section '{$section}'.");
        }

        // Guard: cannot toggle locked fields
        if (! empty($config[$section][$key]['locked'])) {
            throw new \InvalidArgumentException("Field '{$key}' in section '{$section}' is system-locked and cannot be toggled.");
        }

        $config[$section][$key]['enabled'] = $enabled;
        $type->field_config = $config;
        $type->save();

        // Bust both the full schema and standard schema caches for this type
        Cache::forget("property_type_full_schema_{$type->id}");
        Cache::forget("property_type_schema_{$type->id}");

        return $this->buildFullSchema($type);
    }

    // ─── Internal Builders ───────────────────────────────────────────────────────

    private function buildFullSchema(PropertyType $type): array
    {
        $isResidential = (bool) $type->generates_residency_ledger;
        $fieldConfig   = $type->field_config ?? [];

        // Merge defaults if config is missing keys (handles new subtypes or newly added attributes)
        $defaultConfig = $isResidential
            ? $this->getResidentialDefaultConfig()
            : $this->getNonResidentialDefaultConfig();

        $dirty = false;
        foreach (['physical_specs', 'stakeholder_identity'] as $section) {
            if (! isset($fieldConfig[$section]) || ! is_array($fieldConfig[$section])) {
                $fieldConfig[$section] = $defaultConfig[$section];
                $dirty = true;
            } else {
                foreach ($defaultConfig[$section] as $key => $def) {
                    if (! isset($fieldConfig[$section][$key])) {
                        $fieldConfig[$section][$key] = $def;
                        $dirty = true;
                    }
                }
            }
        }

        // If the database row had null or incomplete field_config, persist it now
        if ($dirty || empty($type->field_config)) {
            $type->field_config = $fieldConfig;
            $type->save();
        }

        $stkMeta = $isResidential
            ? $this->residentialStakeholderMeta
            : $this->nonResidentialStakeholderMeta;

        $disabledPhysical = $this->buildCoreSection(
            $fieldConfig['physical_specs'] ?? [],
            $this->physicalSpecsMeta,
            active: false,
            sectionName: 'physical_specs'
        );

        $disabledStakeholder = $this->buildCoreSection(
            $fieldConfig['stakeholder_identity'] ?? [],
            $stkMeta,
            active: false,
            sectionName: 'stakeholder_identity'
        );

        return [
            'type_id'          => $type->id,
            'type_name'        => $type->name,
            'domain'           => $isResidential ? 'residential' : 'non_residential',
            'type'             => [
                'id'                         => $type->id,
                'code'                       => $type->code,
                'name'                       => $type->name,
                'name_am'                    => $type->name_am,
                'name_om'                    => $type->name_om,
                'supports_units'             => (bool) $type->supports_units,
                'generates_residency_ledger' => (bool) ($type->generates_residency_ledger ?? true),
                'requires_title_deed'        => (bool) ($type->requires_title_deed ?? true),
                'verification_workflow'      => $type->verification_workflow ?? 'standard_crosscheck',
                'default_units'              => $type->default_units ?? [],
                'category'                   => $type->relationLoaded('category') && $type->category ? [
                    'id'      => $type->category->id,
                    'code'    => $type->category->code,
                    'name'    => $type->category->name,
                    'name_am' => $type->category->name_am,
                    'name_om' => $type->category->name_om,
                ] : null,
            ],

            // Section 1: Physical Specs (active, from field_config)
            'physical_specs'   => $this->buildCoreSection(
                $fieldConfig['physical_specs'] ?? [],
                $this->physicalSpecsMeta,
                active: true,
                sectionName: 'physical_specs'
            ),

            // Section 2: Stakeholder Identity (active, domain-differentiated)
            'stakeholder_identity' => $this->buildCoreSection(
                $fieldConfig['stakeholder_identity'] ?? [],
                $stkMeta,
                active: true,
                sectionName: 'stakeholder_identity'
            ),

            // Section 3: Domain Business Logic (system-enforced, no toggles)
            'domain_fields'    => [
                'domain' => $isResidential ? 'residential' : 'non_residential',
                'label'  => $isResidential
                    ? 'Residential Household & Residency Ledger'
                    : 'Institutional Representative & Stakeholder Scenario',
                'fields' => $isResidential
                    ? $this->residentialDomainFields
                    : $this->nonResidentialDomainFields,
            ],

            // Section 1.B / 2.B: Custom dynamic fields (grouped by target_group)
            'custom_physical_fields'     => $this->getCustomFields($type, 'property_specs'),
            'custom_stakeholder_fields'  => $this->getCustomFields($type, 'stakeholder_profile'),

            // Section 4.A: Disabled core fields (physical + stakeholder toggled OFF with explicit section tags)
            'disabled_core_fields' => array_values(array_merge($disabledPhysical, $disabledStakeholder)),

            // Section 4.B: Disabled custom dynamic fields (is_active = false)
            'disabled_custom_fields'  => $this->getDisabledCustomFields($type),

            // Section 4.C: Global reusable dynamic catalog (fields from other subtypes)
            'global_catalog'          => $this->getGlobalCatalog($type, $isResidential),
        ];
    }

    /**
     * Builds a flat array of field descriptor objects filtered by enabled state.
     */
    private function buildCoreSection(array $config, array $meta, bool $active, ?string $sectionName = null): array
    {
        $result = [];
        foreach ($config as $key => $state) {
            $isEnabled = $state['enabled'] ?? true;
            if ($isEnabled !== $active) continue;

            $item = array_merge(
                ['key' => $key, 'enabled' => $isEnabled, 'locked' => $state['locked'] ?? false],
                $meta[$key] ?? ['label' => ucwords(str_replace('_', ' ', $key)), 'label_am' => null, 'label_om' => null, 'desc' => null]
            );
            if ($sectionName) {
                $item['section'] = $sectionName;
            }
            $result[] = $item;
        }
        return $result;
    }

    private function getCustomFields(PropertyType $type, string $targetGroup = 'property_specs'): array
    {
        return $type->fields()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->filter(function ($f) use ($targetGroup) {
                return ($f->target_group ?? 'property_specs') === $targetGroup;
            })
            ->values()
            ->map(fn($f) => [
                'id'           => $f->id,
                'key'          => $f->field_code,
                'label'        => $f->label,
                'label_am'     => $f->label_am,
                'label_om'     => $f->label_om,
                'field_type'   => $f->field_type,
                'is_required'  => $f->is_required,
                'is_active'    => true,
                'options'      => $f->options,
                'section_id'   => $f->section_id,
                'target_group' => $f->target_group,
            ])
            ->toArray();
    }

    private function getDisabledCustomFields(PropertyType $type): array
    {
        return $type->fields()
            ->where('is_active', false)
            ->withTrashed()
            ->whereNull('deleted_at')
            ->orderBy('sort_order')
            ->get()
            ->map(fn($f) => [
                'id'         => $f->id,
                'key'        => $f->field_code,
                'label'      => $f->label,
                'label_am'   => $f->label_am,
                'label_om'   => $f->label_om,
                'field_type' => $f->field_type,
                'is_active'  => false,
            ])
            ->toArray();
    }

    private function getGlobalCatalog(PropertyType $type, bool $isResidential): array
    {
        $activeCodes = $type->fields()->pluck('field_code')->toArray();

        return PropertyTypeField::whereNotIn('field_code', $activeCodes)
            ->where('is_active', true)
            ->whereNull('deleted_at')
            ->select([
                'field_code', 'label', 'label_am', 'label_om', 'field_type',
                'is_required', 'options', 'validation_rules',
                'placeholder', 'help_text', 'sort_order',
            ])
            ->get()
            ->unique('field_code')
            ->values()
            ->map(fn($f) => [
                'key'              => $f->field_code,
                'label'            => $f->label,
                'label_am'         => $f->label_am,
                'label_om'         => $f->label_om,
                'field_type'       => $f->field_type,
                'is_required'      => $f->is_required,
                'options'          => $f->options,
                'domain_relevance' => $this->inferDomainRelevance($f->field_code, $isResidential),
            ])
            ->toArray();
    }

    /**
     * Tags a field's domain relevance for grouping in the Global Catalog UI.
     */
    private function inferDomainRelevance(string $code, bool $isResidential): string
    {
        $institutionalCodes = ['student_capacity', 'school_type', 'bed_capacity', 'permit_no',
            'hospital_name', 'school_name', 'power_load_kva', 'env_clearance', 'license_no'];
        $physicalCodes      = ['floor_plan', 'room_count', 'parking_slots', 'solar_panels', 'water_tank'];

        if (in_array($code, $institutionalCodes)) return 'institutional';
        if (in_array($code, $physicalCodes)) return 'physical';
        return 'universal';
    }

    // ─── Default config builders (mirrors migration defaults) ────────────────────

    public function getResidentialDefaultConfig(): array
    {
        return [
            'physical_specs' => [
                // ── Mandatory Statutory Physical Specs (Locked) ─────────────────
                'land_area_sqm'          => ['enabled' => true,  'locked' => true],
                'year_of_construction'   => ['enabled' => true,  'locked' => true],
                'structure_type'         => ['enabled' => true,  'locked' => true],
                'physical_condition'     => ['enabled' => true,  'locked' => true],
                // ── Configurable Engineering & Utility Specs ────────────────────
                'total_floors'           => ['enabled' => true,  'locked' => false],
                'basement_floors'        => ['enabled' => true,  'locked' => false],
                'water_utility_id'       => ['enabled' => true,  'locked' => false],
                'electricity_utility_id' => ['enabled' => true,  'locked' => false],
            ],
            'stakeholder_identity' => [
                // ── Mandatory Statutory Civil Identity ──────────────────────────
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
                'ownership_share'          => ['enabled' => true, 'locked' => true],
                'acquisition_method'       => ['enabled' => true, 'locked' => true],
                // ── Mandatory Statutory Legal Uploads ───────────────────────────
                'title_deed_doc'           => ['enabled' => true, 'locked' => true],
                'id_card_doc'              => ['enabled' => true, 'locked' => true],
                'acquisition_contract_doc' => ['enabled' => true, 'locked' => true],
                // ── Configurable Profile Field ──────────────────────────────────
                'occupation'               => ['enabled' => true, 'locked' => false],
            ],
        ];
    }

    public function getNonResidentialDefaultConfig(): array
    {
        return [
            'physical_specs' => [
                // ── Mandatory Statutory Physical Specs (Locked) ─────────────────
                'land_area_sqm'          => ['enabled' => true,  'locked' => true],
                'year_of_construction'   => ['enabled' => true,  'locked' => true],
                'structure_type'         => ['enabled' => true,  'locked' => true],
                'physical_condition'     => ['enabled' => true,  'locked' => true],
                // ── Configurable Engineering & Utility Specs ────────────────────
                'total_floors'           => ['enabled' => true,  'locked' => false],
                'basement_floors'        => ['enabled' => true,  'locked' => false],
                'water_utility_id'       => ['enabled' => true,  'locked' => false],
                'electricity_utility_id' => ['enabled' => true,  'locked' => false],
            ],
            'stakeholder_identity' => [
                // ── Mandatory Statutory Representative Identity ──────────────────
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
                'work_email'              => ['enabled' => true, 'locked' => true],
                'designation'             => ['enabled' => true, 'locked' => true],
                'organization_name'       => ['enabled' => true, 'locked' => true],
                // ── Mandatory Institutional Uploads ─────────────────────────────
                'appointment_letter_doc'  => ['enabled' => true, 'locked' => true],
                'id_card_doc'             => ['enabled' => true, 'locked' => true],
                'title_deed_doc'           => ['enabled' => true, 'locked' => true],
                // ── Configurable Profile Field ──────────────────────────────────
                'employee_id'             => ['enabled' => true, 'locked' => false],
            ],
        ];
    }
}
