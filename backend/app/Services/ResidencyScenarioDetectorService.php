<?php

namespace App\Services;

use App\Models\Person;
use App\Models\Property;

/**
 * ResidencyScenarioDetectorService
 *
 * Automatic Backend Single Source of Truth for determining Residency & Stakeholder Scenarios:
 *
 * ── RESIDENTIAL PROPERTIES (3 Scenarios) ──────────────────────────────────────
 *   - Scenario 1 (on_site_resident): Owner lives directly on-site at this residential house.
 *   - Scenario 2 (intra_city_resident): Owner lives in another Kebele/Woreda within the city.
 *   - Scenario 3 (external_commuter): Owner lives outside the city (other region or diaspora).
 *
 * ── NON-RESIDENTIAL PROPERTIES (2 Scenarios: Commercial, School, Health, Gov) ──
 *   - Scenario 1 (intra_city_resident): In-city resident stakeholder who links their local Digital ID.
 *   - Scenario 2 (external_commuter): External representative / commuter coming from outside the city.
 *   *(Note: Non-residential properties NEVER return on_site_resident since no one resides in a facility/store).*
 */
class ResidencyScenarioDetectorService
{
    /**
     * Automatically detect residency scenario for a property and its primary owner/stakeholder.
     */
    public static function detectScenario(Property $property, ?Person $person = null): string
    {
        $dynamicData = $property->dynamic_data ?? [];

        // 1. Explicit scenario stored in property dynamic_data or ownership record
        if (!empty($dynamicData['residency_scenario'])) {
            return $dynamicData['residency_scenario'];
        }

        if (!$person) {
            // Attempt to resolve person from eager-loaded primary membership or ownership
            $person = $property->primaryMembershipFk?->person
                ?? $property->primaryMembership?->person
                ?? $property->propertyOwnerships?->first()?->person
                ?? $property->residencyRecords?->first()?->person;
        }

        // Determine if property is non-residential
        $categoryCode = $property->propertyType?->category?->code
            ?? $property->propertyTypeDefinition?->category?->code
            ?? 'residential';

        $isNonResidential = strtolower($categoryCode) !== 'residential';

        // Extract extra attributes from person
        $personExtra = is_array($person?->extra_attributes) ? $person->extra_attributes : [];
        $isLocalPerson = $person->is_local_resident ?? ($personExtra['is_local_resident'] ?? null);

        // ── NON-RESIDENTIAL BRANCH (2 Scenarios) ──────────────────────────────
        if ($isNonResidential) {
            // Non-Residential Scenario B: External Commuter
            if (
                ($isLocalPerson === false || $isLocalPerson === 'no') ||
                !empty($person?->passport_number) ||
                !empty($personExtra['commuter_home_city']) ||
                !empty($personExtra['external_kebele_id']) ||
                !empty($dynamicData['commuter_home_city']) ||
                !empty($dynamicData['external_kebele_id']) ||
                (!empty($person?->nationality) && strtolower($person->nationality) !== 'ethiopian')
            ) {
                return 'external_commuter';
            }

            // Non-Residential Scenario A: In-City Resident Stakeholder (Default for Non-Residential)
            return 'intra_city_resident';
        }

        // ── RESIDENTIAL BRANCH (3 Scenarios) ──────────────────────────────────
        if (!$person) {
            return 'on_site_resident'; // Default fallback for residential
        }

        // Residential Scenario 3: External Commuter / Diaspora
        if (
            ($isLocalPerson === false || $isLocalPerson === 'no') ||
            !empty($person->passport_number) ||
            !empty($personExtra['commuter_home_city']) ||
            !empty($personExtra['external_kebele_id']) ||
            !empty($dynamicData['passport_number']) ||
            !empty($dynamicData['commuter_home_city']) ||
            (!empty($person->nationality) && strtolower($person->nationality) !== 'ethiopian')
        ) {
            return 'external_commuter';
        }

        // Residential Scenario 2: Intra-City Absentee Owner (lives elsewhere in city)
        $propertyKebele = $property->jurisdiction_snapshot['parent_name_at_registration']
            ?? ($property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null);

        if (
            !empty($person->attached_resident_id) ||
            !empty($personExtra['attached_resident_id']) ||
            !empty($dynamicData['attached_resident_id']) ||
            (!empty($person->kebele) && $propertyKebele && strcasecmp(trim($person->kebele), trim($propertyKebele)) !== 0) ||
            (!empty($dynamicData['kebele']) && $propertyKebele && strcasecmp(trim($dynamicData['kebele']), trim($propertyKebele)) !== 0)
        ) {
            return 'intra_city_resident';
        }

        // Residential Scenario 1: On-Site Resident (Owner resides directly at this address)
        return 'on_site_resident';
    }
}

