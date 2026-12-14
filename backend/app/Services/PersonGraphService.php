<?php

namespace App\Services;

use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\PropertyMembership;
use App\Models\PropertyOwnership;
use App\Models\WorkflowHistory;

/**
 * PersonGraphService — Sprint 6C
 *
 * Builds the complete national citizen graph for a person:
 *   - Residential root identity
 *   - All property memberships (across all categories)
 *   - All property ownerships
 *   - All digital identities
 *   - Verification / workflow history
 *
 * This is the most valuable admin data view in the platform.
 * Cross-agency lookup, movement analysis, and national registry
 * all depend on this service.
 */
class PersonGraphService
{
    /**
     * Build the complete person graph.
     *
     * @param  Person $person
     * @return array
     */
    public function build(Person $person): array
    {
        // ── 1. Residential root identity ──────────────────────────────────────
        // The residential membership is the foundational citizen identity.
        // Other memberships reference it via residential_membership_id.
        $residentialMemberships = PropertyMembership::where('person_id', $person->id)
            ->where('status', 'active')
            ->whereNull('ended_at')
            ->whereHas('property.propertyType.category', fn($q) =>
                $q->where('code', 'residential')
            )
            ->with([
                'property:id,full_code,jurisdiction_public_id,jurisdiction_snapshot',
                'digitalIdentity:id,resident_id_number,digital_id_type,status,issued_at,expires_at',
            ])
            ->get()
            ->map(fn($m) => $this->formatMembership($m, 'residential_root'));

        // ── 2. All property memberships (historical + current) ────────────────
        $allMemberships = PropertyMembership::where('person_id', $person->id)
            ->with([
                'property:id,full_code,property_type_id,jurisdiction_public_id,jurisdiction_snapshot',
                'property.propertyType:id,name,property_category_id',
                'property.propertyType.category:id,code,name',
                'digitalIdentity:id,resident_id_number,digital_id_type,status,issued_at',
                'residentialMembership:id,membership_type',
                'approvedBy:id,name',
            ])
            ->orderByDesc('started_at')
            ->get()
            ->map(fn($m) => $this->formatMembership($m, 'membership'));

        // ── 3. Property ownerships ────────────────────────────────────────────
        $ownerships = PropertyOwnership::where('person_id', $person->id)
            ->with([
                'property:id,full_code,property_type_id,jurisdiction_public_id,jurisdiction_snapshot,property_number,land_area_sqm,structure_type,total_floors,status,dynamic_data',
                'property.propertyType:id,name,property_category_id',
                'property.propertyType.category:id,code,name',
                'propertyUnit:id,unit_number,unit_name',
                'verifiedBy:id,name',
            ])
            ->orderByDesc('started_at')
            ->get()
            ->map(fn($o) => [
                'id'                              => $o->id,
                'property_id'                     => $o->property_id,
                'property_code'                   => $o->property?->full_code,
                'property_type'                   => $o->property?->propertyType?->name,
                'category'                        => $o->property?->propertyType?->category?->code ?? 'residential',
                'jurisdiction'                    => $o->property?->jurisdiction_snapshot['parent_name_at_registration'] ?? ($o->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
                'terminal_code'                   => $o->property?->jurisdiction_snapshot['jurisdiction_code_at_registration'] ?? null,
                'block_code'                      => $o->property?->jurisdiction_snapshot['jurisdiction_code_at_registration'] ?? null,
                'property_number'                 => $o->property?->property_number ?? $o->property?->dynamic_data['house_number'] ?? null,
                'land_area_sqm'                   => $o->property?->land_area_sqm,
                'structure_type'                  => $o->property?->structure_type,
                'total_floors'                    => $o->property?->total_floors,
                'property_status'                 => $o->property?->status instanceof \BackedEnum ? $o->property->status->value : (string)($o->property?->status ?? 'active'),
                'unit'                            => $o->property_unit_id
                    ? ($o->propertyUnit ? $o->propertyUnit->name : 'Error: Referenced unit not found')
                    : null,
                'ownership_type'                  => $o->ownership_type,
                'ownership_share_pct'             => round(($o->ownership_share ?? 0) * 100, 2),
                'title_deed_number'               => $o->title_deed_number,
                'land_holding_certificate_number' => $o->land_holding_certificate_number,
                'acquisition_method'              => $o->acquisition_method,
                'status'                          => $o->status,
                'started_at'                      => $this->toDate($o->started_at),
                'ended_at'                        => $this->toDate($o->ended_at),
                'is_active'                       => $o->status === 'active' && $o->ended_at === null,
            ]);

        // ── 4. Digital identities (all versions) ──────────────────────────────
        $digitalIds = DigitalIdentity::where('person_id', $person->id)
            ->with([
                'propertyMembership:id,membership_type,property_id',
                'propertyMembership.property:id,full_code',
                'residencyRecord:id,residency_type,property_id',
                'residencyRecord.property:id,full_code',
                'issuer:id,name',
            ])
            ->orderByDesc('issued_at')
            ->get()
            ->map(fn($d) => [
                'id'                    => $d->id,
                'resident_id_number'    => $d->resident_id_number,
                'digital_id_type'       => $d->digital_id_type,
                'status'                => $d->status,
                'version'               => $d->version,
                'issued_at'             => $this->toDate($d->issued_at),
                'expires_at'            => $this->toDate($d->expires_at),
                'issued_by'             => $d->issuer?->name,
                'qr_token'              => $d->qr_token,
                'qr_image_url'          => app(QrCodeService::class)->imageUrl($d),
                'property_id'           => $d->propertyMembership?->property_id ?? $d->residencyRecord?->property_id,
                'property_code'         => $d->propertyMembership?->property?->full_code
                    ?? $d->residencyRecord?->property?->full_code,
                'membership_type'       => $d->propertyMembership?->membership_type
                    ?? $d->residencyRecord?->residency_type,
                'linked_via'            => $d->property_membership_id
                    ? 'property_membership'
                    : 'residency_record',
            ]);

        // ── 5. Verification / workflow history ────────────────────────────────
        // Collects WorkflowHistory for all this person's PropertyMemberships
        $membershipIds = $allMemberships->pluck('id')->filter()->values()->toArray();
        $workflowHistory = WorkflowHistory::where('model_type', PropertyMembership::class)
            ->whereIn('model_id', $membershipIds)
            ->with('changedBy:id,name')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn($h) => [
                'id'           => $h->id,
                'action'       => $h->action,
                'from_status'  => $h->from_status,
                'to_status'    => $h->to_status,
                'changed_by'   => $h->changedBy?->name,
                'remarks'      => $h->remarks,
                'context'      => $h->context,
                'created_at'   => $h->created_at?->toIso8601String(),
            ]);

        // ── 6. Summary statistics ─────────────────────────────────────────────
        $activeMembershipCount    = $allMemberships->filter(fn($m) => $m['is_active'])->count();
        $activeOwnershipCount     = $ownerships->filter(fn($o) => $o['is_active'])->count();
        $activeDigitalIdCount     = $digitalIds->filter(fn($d) => $d['status'] === 'active')->count();
        $hasResidentialRoot       = $residentialMemberships->isNotEmpty();

        return [
            'person' => [
                'id'                       => $person->id,
                'full_name'                => $person->full_name,
                'first_name'               => $person->first_name,
                'middle_name'              => $person->middle_name,
                'last_name'                => $person->last_name,
                'mother_name'              => $person->mother_name ?? $person->extra_attributes['mother_name'] ?? null,
                'gender'                   => $person->gender,
                'date_of_birth'            => $person->date_of_birth?->toDateString(),
                'birth_place'              => $person->birth_place,
                'phone'                    => $person->phone,
                'alternative_phone'        => $person->alternative_phone,
                'email'                    => $person->email,
                'marital_status'           => $person->marital_status,
                'occupation'               => $person->occupation,
                'education_level'          => $person->education_level,
                'blood_group'              => $person->blood_group,
                'disability_status'        => $person->disability_status,
                'nationality'              => $person->nationality ?? 'Ethiopian',
                'fayda_fin'                => $person->fayda_fin,
                'kebele_id_number'         => $person->kebele_id_number,
                'passport_number'          => $person->passport_number,
                'driving_license_number'   => $person->driving_license_number,
                'current_residence_address'=> $person->current_residence_address,
                'region'                   => $person->region,
                'zone'                     => $person->zone,
                'woreda'                   => $person->woreda,
                'kebele'                   => $person->kebele,
                'verification_level'       => $person->verification_level,
                'status'                   => $person->status,
                'is_flagged'               => $person->is_flagged,
                'flag_reason'              => $person->flag_reason,
                'photo_url'                => $person->photo_url,
                'residency_category'       => $person->residency_category,
                'is_commuter'              => $person->is_commuter,
                'commuter_origin_city'     => $person->commuter_origin_city,
                'external_kebele_id'       => $person->external_kebele_id,
                'residency_scenario'       => $person->residency_scenario,
            ],
            'summary' => [
                'has_residential_root'      => $hasResidentialRoot,
                'active_memberships'        => $activeMembershipCount,
                'active_ownerships'         => $activeOwnershipCount,
                'active_digital_ids'        => $activeDigitalIdCount,
                'total_memberships'         => $allMemberships->count(),
                'total_digital_ids'         => $digitalIds->count(),
                // @deprecated person_type — derived from memberships below
                'legacy_person_type'        => $person->person_type,
            ],
            'residential_root'  => $residentialMemberships->values(),
            'memberships'       => $allMemberships->values(),
            'ownerships'        => $ownerships->values(),
            'digital_ids'       => $digitalIds->values(),
            'workflow_history'  => $workflowHistory->values(),
        ];
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    /**
     * Safely convert a date value to a date string.
     * Handles Carbon instances, raw date strings, and nulls.
     */
    private function toDate(mixed $value): ?string
    {
        if ($value === null) return null;
        if ($value instanceof \Carbon\Carbon || $value instanceof \Carbon\CarbonInterface) {
            return $value->toDateString();
        }
        // Raw string — try parsing it
        try {
            return \Carbon\Carbon::parse($value)->toDateString();
        } catch (\Throwable) {
            return (string) $value;
        }
    }

    private function formatMembership(PropertyMembership $m, string $context): array
    {
        return [
            'id'                        => $m->id,
            'property_id'               => $m->property_id,
            'property_code'             => $m->property?->full_code,
            'property_type'             => $m->property?->propertyType?->name,
            'category'                  => $m->property?->propertyType?->category?->code,
            'category_name'             => $m->property?->propertyType?->category?->name,
            'jurisdiction'              => $m->property?->jurisdiction_snapshot['parent_name_at_registration'] ?? ($m->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
            'membership_type'           => $m->membership_type,
            'is_primary'                => (bool) $m->is_primary,
            'status'                    => $m->status,
            'is_active'                 => $m->status === 'active' && $m->ended_at === null,
            'started_at'                => $this->toDate($m->started_at),
            'ended_at'                  => $this->toDate($m->ended_at),
            'digital_id_number'         => $m->digitalIdentity?->resident_id_number,
            'digital_id_status'         => $m->digitalIdentity?->status,
            'residential_root_type'     => $m->residentialMembership?->membership_type,
            'approved_by'               => $m->approvedBy?->name,
            'graph_context'             => $context,
        ];
    }
}
