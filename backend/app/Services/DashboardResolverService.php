<?php

namespace App\Services;

use App\Models\Property;
use App\Models\PropertyMembership;
use App\Models\PropertyMembershipRule;

/**
 * DashboardResolverService — Sprint 6B
 *
 * Single source of truth for category-aware portal context.
 * Never scatter category logic through controllers.
 *
 * Usage:
 *   $context = DashboardResolverService::resolve($property);
 *   // Returns full portal context array used in login + /me responses
 */
class DashboardResolverService
{
    /**
     * Dashboard type → human-readable member label map.
     * Used by frontend to show "Residents", "Students", "Employees" etc.
     */
    private const CATEGORY_LABELS = [
        'residential'    => [
            'dashboard_type'    => 'residential',
            'members_label'     => 'Residents',
            'primary_label'     => 'Owner / Primary Tenant',
            'secondary_label'   => 'Household Members',
            'add_member_label'  => 'Register Resident',
        ],
        'educational'    => [
            'dashboard_type'    => 'educational',
            'members_label'     => 'Members',
            'primary_label'     => 'Principal / Director',
            'secondary_label'   => 'Students & Staff',
            'add_member_label'  => 'Register Member',
        ],
        'commercial'     => [
            'dashboard_type'    => 'commercial',
            'members_label'     => 'Staff & Contractors',
            'primary_label'     => 'Manager / Operator',
            'secondary_label'   => 'Employees & Contractors',
            'add_member_label'  => 'Register Staff Member',
        ],
        'government'     => [
            'dashboard_type'    => 'government',
            'members_label'     => 'Personnel',
            'primary_label'     => 'Office Head / Director',
            'secondary_label'   => 'Employees & Contractors',
            'add_member_label'  => 'Register Personnel',
        ],
        'healthcare'     => [
            'dashboard_type'    => 'healthcare',
            'members_label'     => 'Medical Staff',
            'primary_label'     => 'Director / Chief Doctor',
            'secondary_label'   => 'Doctors, Nurses & Staff',
            'add_member_label'  => 'Register Staff Member',
        ],
        'religious'      => [
            'dashboard_type'    => 'religious',
            'members_label'     => 'Members & Staff',
            'primary_label'     => 'Administrator',
            'secondary_label'   => 'Staff & Members',
            'add_member_label'  => 'Register Member',
        ],
        'industrial'     => [
            'dashboard_type'    => 'industrial',
            'members_label'     => 'Workers & Staff',
            'primary_label'     => 'Owner / Manager',
            'secondary_label'   => 'Workers & Contractors',
            'add_member_label'  => 'Register Worker',
        ],
        'agricultural'   => [
            'dashboard_type'    => 'agricultural',
            'members_label'     => 'Farm Workers',
            'primary_label'     => 'Owner / Manager',
            'secondary_label'   => 'Workers & Contractors',
            'add_member_label'  => 'Register Worker',
        ],
        'infrastructure' => [
            'dashboard_type'    => 'infrastructure',
            'members_label'     => 'Technical Staff',
            'primary_label'     => 'Operator',
            'secondary_label'   => 'Technicians & Contractors',
            'add_member_label'  => 'Register Staff Member',
        ],
    ];

    /**
     * Resolve the full portal context for a Property.
     *
     * Loads the primary membership and person eagerly (or uses preloaded).
     * Returns a structured array consumed by login() and /me responses.
     *
     * @param  Property $property  Must have propertyType.category loaded or loadable
     * @return array
     */
    public static function resolve(Property $property): array
    {
        // Ensure category chain is loaded
        if (!$property->relationLoaded('propertyType') || !$property->propertyType?->relationLoaded('category')) {
            $property->load('propertyType.category');
        }

        $categoryCode = $property->propertyType?->category?->code ?? 'residential';
        $categoryName = $property->propertyType?->category?->name ?? 'Residential';
        $typeName     = $property->propertyType?->name ?? 'Property';
        $labels       = self::CATEGORY_LABELS[$categoryCode] ?? self::CATEGORY_LABELS['residential'];

        // Load primary membership via the explicit FK (fast O(1) lookup)
        if (!$property->relationLoaded('primaryMembershipFk')) {
            $property->load([
                'primaryMembershipFk.person',
                'primaryMembershipFk.digitalIdentity',
            ]);
        }

        $primaryMembership = $property->primaryMembershipFk;
        $primaryPerson     = $primaryMembership?->person;
        $primaryDigitalId  = $primaryMembership?->digitalIdentity;

        // Resolve allowed membership types for this property (for portal form)
        $allowedTypes = PropertyMembershipRule::where('property_type_definition_id', $property->property_type_id)
            ->orderByDesc('is_primary_role')
            ->orderBy('resident_type')
            ->get(['resident_type', 'is_primary_role', 'generates_digital_id', 'description'])
            ->toArray();

        // PIN change required?
        $requiresPinChange = !($property->metadata['pin_changed'] ?? false);

        return [
            // Property basics
            'property' => [
                'id'                 => $property->id,
                'full_code'          => $property->full_code,
                'type_name'          => $typeName,
                'property_type_code' => $property->propertyType?->code,
                'property_type'      => [
                    'id'   => $property->propertyType?->id,
                    'code' => $property->propertyType?->code,
                    'name' => $property->propertyType?->name,
                ],
                'status'             => $property->status instanceof \App\Enums\PropertyStatus
                    ? $property->status->value
                    : (string) $property->status,
                'address'            => $property->jurisdiction_snapshot['parent_name_at_registration'] ?? ($property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
                'terminal_code'      => $property->jurisdiction_snapshot['jurisdiction_code_at_registration'] ?? null,
                'block_code'         => $property->jurisdiction_snapshot['jurisdiction_code_at_registration'] ?? null,
                'qr_token'           => $property->qr_token,
            ],

            // Primary member context
            'primary_member' => $primaryPerson ? [
                'person_id'       => $primaryPerson->id,
                'full_name'       => $primaryPerson->full_name,
                'photo_url'       => $primaryPerson->photo_url,
                'membership_type' => $primaryMembership->membership_type,
                'started_at'      => $primaryMembership->started_at?->toDateString(),
                'digital_id_number' => $primaryDigitalId?->resident_id_number,
            ] : null,

            // Category + type + scenario context
            'category'           => $categoryCode,
            'category_name'      => $categoryName,
            'dashboard_type'     => $labels['dashboard_type'],
            'residency_scenario' => \App\Services\ResidencyScenarioDetectorService::detectScenario($property, $primaryPerson),

            // UI labels — frontend uses these, never hardcodes "Residents"
            'labels' => $labels,

            // Allowed membership types for the registration form
            'allowed_membership_types' => $allowedTypes,

            // Portal session flags
            'requires_pin_change' => $requiresPinChange,
        ];
    }

    /**
     * Get just the dashboard type string for a category code.
     * Lightweight — no DB queries.
     */
    public static function dashboardType(string $categoryCode): string
    {
        return self::CATEGORY_LABELS[$categoryCode]['dashboard_type']
            ?? $categoryCode;
    }

    /**
     * Get all category label sets (for admin UI or frontend config).
     */
    public static function allLabels(): array
    {
        return self::CATEGORY_LABELS;
    }
}
