<?php

namespace App\Http\Resources;

use App\Enums\PropertyStatus;
use App\Services\QrCodeService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyDetailResource extends JsonResource
{
    /**
     * Full detail view — used on the property show endpoint.
     * Includes dynamic_data, metadata, QR image URL, allowed status transitions,
     * and recent scan history.
     */
    public function toArray(Request $request): array
    {
        return [
            'id'                         => $this->id,
            'jurisdiction_public_id'     => $this->jurisdiction_public_id,
            'boundary_version_public_id' => $this->boundary_version_public_id,
            'jurisdiction_snapshot'      => $this->jurisdiction_snapshot,
            'property_number'            => $this->property_number,
            'property_number_formatted'  => $this->formatted_property_number,
            'full_code'                  => $this->full_code,
            'is_multi_unit'              => (bool) $this->is_multi_unit,

            // Property type with category — only when eager-loaded
            'property_type' => $this->whenLoaded(
                'propertyType',
                fn () => [
                    'id'            => $this->propertyType->id,
                    'code'          => $this->propertyType->code,
                    'name'          => $this->propertyType->name,
                    'schema_version'=> $this->propertyType->schema_version,
                    'supports_units' => (bool) $this->propertyType->supports_units,
                    'category_name' => $this->propertyType->category?->name,
                    'category' => $this->propertyType->relationLoaded('category') && $this->propertyType->category ? [
                        'id'   => $this->propertyType->category->id,
                        'code' => $this->propertyType->category->code,
                        'name' => $this->propertyType->category->name,
                    ] : null,
                ]
            ),

            'status'       => $this->status?->value ?? PropertyStatus::Pending->value,
            'status_label' => $this->status?->label() ?? PropertyStatus::Pending->label(),

            // What statuses this property can legally transition to
            'allowed_status_transitions' => array_map(
                fn ($s) => ['value' => $s->value, 'label' => $s->label()],
                ($this->status ?? PropertyStatus::Pending)->allowedTransitions()
            ),

            'schema_version_id' => $this->schema_version_id,

            // Primary owner resolution
            'primary_owner' => $this->resolvePrimaryOwnerData(),
            'owners'        => $this->resolveOwnersData(),

            // Dynamic type-specific field values — flat key-value object
            'dynamic_data' => $this->dynamic_data ?? [],

            'portal_username' => $this->portal_username ?? $this->full_code,
            'initial_pin'     => (function () {
                $isPinChanged = (bool) ($this->metadata['pin_changed'] ?? false);
                if ($isPinChanged) {
                    return null;
                }
                $existingPin = $this->metadata['initial_pin'] ?? null;
                if (!empty($existingPin)) {
                    return (string) $existingPin;
                }
                // If property is active, generate and persist initial PIN for citizen portal access
                $isActive = $this->status === PropertyStatus::Active || (is_string($this->status) && $this->status === 'active');
                if ($isActive) {
                    $generatedPin = (string) mt_rand(100000, 999999);
                    $metadata = array_merge($this->metadata ?? [], [
                        'pin_changed' => false,
                        'initial_pin' => $generatedPin,
                    ]);
                    $this->resource->update([
                        'portal_username' => $this->portal_username ?: $this->full_code,
                        'portal_password' => \Illuminate\Support\Facades\Hash::make($generatedPin),
                        'metadata'        => $metadata,
                    ]);
                    return $generatedPin;
                }
                return null;
            })(),
            'pin_changed'     => (bool) ($this->metadata['pin_changed'] ?? false),

            'qr_token'      => $this->qr_token,
            'qr_image_url'  => app(QrCodeService::class)->imageUrl($this->resource),

            'latitude'  => $this->latitude,
            'longitude' => $this->longitude,
            'land_area_sqm' => $this->land_area_sqm,
            'total_floors' => $this->total_floors,
            'basement_floors' => $this->basement_floors,
            'year_of_construction' => $this->year_of_construction,
            'structure_type' => $this->structure_type,
            'physical_condition' => $this->physical_condition,
            'construction_status' => $this->construction_status,
            'water_utility_id' => $this->water_utility_id,
            'electricity_utility_id' => $this->electricity_utility_id,
            'boundary_map_path' => $this->boundary_map_path,
            'boundary_map_url'  => $this->boundary_map_path
                ? asset('storage/' . $this->boundary_map_path)
                : null,
            'units' => $this->whenLoaded(
                'propertyUnits',
                fn () => $this->propertyUnits->map(fn ($u) => [
                    'id'                     => $u->id,
                    'unit_number'            => $u->unit_number,
                    'unit_name'              => $u->unit_name,
                    'unit_type'              => $u->unit_type,
                    'floor_number'           => $u->floor_number,
                    'area_sqm'               => $u->area_sqm,
                    'room_count'             => $u->room_count,
                    'bathroom_count'         => $u->bathroom_count,
                    'sub_meter_water'        => $u->sub_meter_water,
                    'sub_meter_electricity'  => $u->sub_meter_electricity,
                    'status'                 => $u->status,
                ])
            ),

            // Draft owners (from Step 1 property registration)
            'draft_owners' => $this->whenLoaded(
                'draftOwners',
                fn () => $this->draftOwners->map(fn ($do) => [
                    'id'         => $do->id,
                    'type'       => $do->type,
                    'status'     => $do->status,
                    'owner_data' => $do->owner_data,
                ])
            ),

            // Verification info
            'verified_by' => $this->whenLoaded(
                'verifiedBy',
                fn () => $this->verifiedBy ? [
                    'id'   => $this->verifiedBy->id,
                    'name' => $this->verifiedBy->name,
                ] : null
            ),
            'verified_at' => $this->verified_at?->toDateTimeString(),

            // Officer who registered — only when eager-loaded
            'registered_by' => $this->whenLoaded(
                'registeredBy',
                fn () => [
                    'id'   => $this->registeredBy->id,
                    'name' => $this->registeredBy->name,
                ]
            ),

            // Recent QR scans — only when eager-loaded
            'recent_scans' => $this->whenLoaded(
                'qrScans',
                fn () => $this->qrScans->map(fn ($scan) => [
                    'id'          => $scan->id,
                    'scan_source' => $scan->scan_source,
                    'ip_address'  => $scan->ip_address,
                    'scanned_at'  => $scan->scanned_at->toDateTimeString(),
                    'scanned_by'  => $scan->scanned_by
                        ? ['id' => $scan->scannedBy->id, 'name' => $scan->scannedBy->name]
                        : null,
                ])
            ),

            'created_at' => $this->created_at->toDateTimeString(),
            'updated_at' => $this->updated_at->toDateTimeString(),
        ];
    }

    private function resolvePrimaryOwnerData(): ?array
    {
        $person = null;
        if ($this->relationLoaded('primaryMembershipFk') && $this->primaryMembershipFk?->person) {
            $person = $this->primaryMembershipFk->person;
        } elseif ($this->relationLoaded('primaryMembership') && $this->primaryMembership?->person) {
            $person = $this->primaryMembership->person;
        } elseif ($this->relationLoaded('propertyOwnerships') && $this->propertyOwnerships->first()?->person) {
            $person = $this->propertyOwnerships->first()->person;
        } elseif ($this->relationLoaded('residencyRecords') && $this->residencyRecords->first()?->person) {
            $person = $this->residencyRecords->first()->person;
        }

        if ($person) {
            return [
                'id'            => $person->id,
                'first_name'    => $person->first_name,
                'middle_name'   => $person->middle_name,
                'last_name'     => $person->last_name,
                'full_name'     => trim("{$person->first_name} {$person->middle_name} {$person->last_name}"),
                'phone'         => $person->phone,
                'fayda_fin'     => $person->fayda_fin,
                'gender'        => $person->gender,
                'date_of_birth' => $person->date_of_birth,
                'mother_name'   => $person->mother_name,
            ];
        }

        // Check draft owners (from Step 1 registration)
        if ($this->relationLoaded('draftOwners') && $this->draftOwners->isNotEmpty()) {
            $do = $this->draftOwners->first();
            $data = $do->owner_data ?? [];
            return [
                'id'            => $do->id,
                'first_name'    => $data['first_name'] ?? null,
                'middle_name'   => $data['middle_name'] ?? null,
                'last_name'     => $data['last_name'] ?? null,
                'full_name'     => trim(($data['first_name'] ?? '') . ' ' . ($data['middle_name'] ?? '') . ' ' . ($data['last_name'] ?? '')),
                'phone'         => $data['phone'] ?? null,
                'fayda_fin'     => $data['fayda_fin'] ?? null,
                'gender'        => $data['gender'] ?? null,
                'date_of_birth' => $data['date_of_birth'] ?? null,
                'mother_name'   => $data['mother_name'] ?? null,
                'ownership_type'=> $data['ownership_type'] ?? null,
                'ownership_share'=> $data['ownership_share'] ?? 100,
                'title_deed_number'=> $data['title_deed_number'] ?? null,
            ];
        }

        // Check resident requests (e.g. pending/draft owner request)
        if ($this->relationLoaded('residentRequests') && $this->residentRequests->first()) {
            $rr = $this->residentRequests->first();
            $rd = $rr->request_data ?? [];
            return [
                'id'            => $rr->id,
                'first_name'    => $rr->first_name ?: ($rd['first_name'] ?? null),
                'middle_name'   => $rr->middle_name ?: ($rd['middle_name'] ?? null),
                'last_name'     => $rr->last_name ?: ($rd['last_name'] ?? null),
                'full_name'     => trim(($rr->first_name ?: ($rd['first_name'] ?? '')) . ' ' . ($rr->middle_name ?: ($rd['middle_name'] ?? '')) . ' ' . ($rr->last_name ?: ($rd['last_name'] ?? ''))),
                'phone'         => $rr->phone ?: ($rd['phone'] ?? null),
                'fayda_fin'     => $rr->fayda_fin ?: ($rd['fayda_fin'] ?? null),
                'gender'        => $rr->gender ?: ($rd['gender'] ?? null),
                'date_of_birth' => $rr->date_of_birth ?: ($rd['date_of_birth'] ?? null),
                'mother_name'   => $rr->mother_name ?: ($rd['mother_name'] ?? null),
            ];
        }

        return null;
    }

    private function resolveOwnersData(): array
    {
        if ($this->relationLoaded('draftOwners') && $this->draftOwners->isNotEmpty()) {
            return $this->draftOwners->map(function ($do) {
                $data = $do->owner_data ?? [];
                return [
                    'id'            => $do->id,
                    'first_name'    => $data['first_name'] ?? null,
                    'middle_name'   => $data['middle_name'] ?? null,
                    'last_name'     => $data['last_name'] ?? null,
                    'full_name'     => trim(($data['first_name'] ?? '') . ' ' . ($data['middle_name'] ?? '') . ' ' . ($data['last_name'] ?? '')),
                    'phone'         => $data['phone'] ?? null,
                    'fayda_fin'     => $data['fayda_fin'] ?? null,
                    'gender'        => $data['gender'] ?? null,
                    'date_of_birth' => $data['date_of_birth'] ?? null,
                    'mother_name'   => $data['mother_name'] ?? null,
                    'ownership_type'=> $data['ownership_type'] ?? null,
                    'ownership_share'=> $data['ownership_share'] ?? 100,
                    'title_deed_number'=> $data['title_deed_number'] ?? null,
                ];
            })->all();
        }

        $primary = $this->resolvePrimaryOwnerData();
        return $primary ? [$primary] : [];
    }
}
