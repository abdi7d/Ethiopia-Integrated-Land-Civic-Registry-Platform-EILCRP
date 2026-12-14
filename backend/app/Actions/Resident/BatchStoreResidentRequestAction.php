<?php

namespace App\Actions\Resident;

use App\Models\Property;
use App\Models\PropertyUnit;
use App\Models\ResidentRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

class BatchStoreResidentRequestAction
{
    /**
     * Execute batch storing of resident requests for a given property.
     * Returns an array of created ResidentRequest models.
     */
    public function execute(Request $request, Property $property): array
    {
        $validated = $request->validate([
            'persons' => 'required|array|min:1|max:20',
            'persons.*.type' => 'required|in:owner,family_member,relative,tenant,domestic_worker,caretaker',
            'persons.*.first_name' => 'required|string',
            'persons.*.middle_name' => 'nullable|string',
            'persons.*.last_name' => 'nullable|string',
            'persons.*.gender' => 'required|in:male,female',
            'persons.*.date_of_birth' => 'nullable|date',
            'persons.*.phone' => 'nullable|string',
            'persons.*.fayda_fin' => 'nullable|string|max:50',
            'persons.*.unit_id' => 'nullable|exists:property_units,id',
            // Owner fields
            'persons.*.ownership_type' => 'nullable|in:sole,joint,co_ownership,government_assigned',
            'persons.*.ownership_share' => 'nullable|numeric|min:0.0001|max:1',
            'persons.*.title_deed_number' => 'nullable|string|max:100',
            'persons.*.land_holding_certificate_number' => 'nullable|string|max:100',
            'persons.*.acquisition_method' => 'nullable|string|max:50',
            // Family member fields
            'persons.*.relationship' => 'nullable|in:spouse,child,parent,sibling,other',
            // Relative fields
            'persons.*.relationship_description' => 'nullable|string',
            'persons.*.expected_duration_months' => 'nullable|integer|min:1',
            // Tenant fields
            'persons.*.contract_number' => 'nullable|string|max:100',
            'persons.*.monthly_rent' => 'nullable|numeric|min:0',
            'persons.*.deposit_amount' => 'nullable|numeric|min:0',
            'persons.*.contract_start_date' => 'nullable|date',
            'persons.*.contract_end_date' => 'nullable|date|after:persons.*.contract_start_date',
            'persons.*.business_name' => 'nullable|string|max:200',
            // Domestic worker fields
            'persons.*.work_type' => 'nullable|in:cook,cleaner,guard,driver,other',
            // Caretaker fields
            'persons.*.assigned_by' => 'nullable|in:owner,government,association',
            'persons.*.duration_months' => 'nullable|integer|min:1',
            // Profile Photo & ID Card
            'persons.*.photo' => 'nullable|image|max:5120',
            'persons.*.id_card' => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:5120',
            'persons.*.nationality' => 'nullable|string|max:100',
            'persons.*.mother_name' => 'nullable|string|max:255',
            'persons.*.birth_place' => 'nullable|string|max:255',
            'persons.*.occupation' => 'nullable|string|max:255',
            'persons.*.marital_status' => 'nullable|string|max:50',
            // Institutional / Principal validation fields
            'persons.*.work_email' => 'nullable|string|max:150',
            'persons.*.employee_id' => 'nullable|string|max:100',
            'persons.*.designation' => 'nullable|string|max:100',
            'persons.*.attached_resident_id' => 'nullable|string|max:100',
            'persons.*.external_kebele_id' => 'nullable|string|max:100',
            'persons.*.commuter_home_city' => 'nullable|string|max:150',
            'persons.*.is_local_resident' => 'nullable|string|in:yes,no',
        ]);

        // Business rule validations – same as controller implementation
        foreach ($validated['persons'] as $index => $personData) {
            $type = $personData['type'];
            $unitId = $personData['unit_id'] ?? null;

            if ($type === 'owner' && $property->is_multi_unit && !$unitId) {
                abort(422, "Unit selection is required for multi-unit properties.");
            }

            if (!$unitId && !$property->is_multi_unit) {
                $mainUnit = $property->units()->where('unit_number', 'Main')->first();
                if ($mainUnit) {
                    $validated['persons'][$index]['unit_id'] = $mainUnit->id;
                    $unitId = $mainUnit->id;
                }
            }

            if ($unitId) {
                $unit = PropertyUnit::find($unitId);
                if ($unit && $unit->unit_type === 'commercial' && !in_array($type, ['owner', 'tenant'])) {
                    abort(422, 'Commercial units only support owner and tenant registration.');
                }
            }

            if ($type === 'tenant' && empty($personData['contract_number'])) {
                abort(422, 'Contract number is required for tenant registration.');
            }

            if ($type === 'owner' && $unitId) {
                $existingOwner = \App\Models\PropertyOwnership::where('property_unit_id', $unitId)
                    ->where('status', 'active')
                    ->where('ownership_type', 'sole')
                    ->exists();
                if ($existingOwner) {
                    abort(422, 'This unit already has a sole owner. Revoke the existing ownership before registering a new one.');
                }
            }

            if ($type === 'tenant' && $unitId) {
                $activeTenant = \App\Models\ResidencyRecord::where('property_unit_id', $unitId)
                    ->where('residency_type', 'tenant')
                    ->where('status', 'active')
                    ->exists();
                if ($activeTenant) {
                    abort(422, 'This unit already has an active tenant. End the current tenancy before registering a new one.');
                }
            }
        }

        $requests = [];
        DB::transaction(function () use ($validated, $property, $request, &$requests) {
            foreach ($validated['persons'] as $index => $personData) {
                $unitId = $personData['unit_id'] ?? null;
                if (!$unitId && !$property->is_multi_unit) {
                    $mainUnit = $property->units()->where('unit_number', 'Main')->first();
                    $unitId = $mainUnit?->id;
                }

                // Handle uploads per person
                $personPhotoPath = null;
                if ($request->hasFile("persons.{$index}.photo")) {
                    $personPhotoPath = $request->file("persons.{$index}.photo")->store('resident_photos', 'public');
                    $personData['photo_path'] = $personPhotoPath;
                }

                $personIdCardPath = null;
                if ($request->hasFile("persons.{$index}.id_card")) {
                    $personIdCardPath = $request->file("persons.{$index}.id_card")->store('id_cards', 'public');
                    $personData['id_card_path'] = $personIdCardPath;
                }

                $personData['is_property_draft'] = true;

                $req = ResidentRequest::create([
                    'request_type' => 'add_' . $personData['type'],
                    'status' => 'submitted',
                    'property_id' => $property->id,
                    'property_unit_id' => $unitId,
                    // Only store a user_id if the authenticated actor is a real User,
                    // not a Property (which also extends Authenticatable for the portal).
                    'requested_by' => (auth()->check() && auth()->user() instanceof \App\Models\User)
                        ? Auth::id()
                        : null,
                    'request_data' => $personData,
                ]);
                $requests[] = $req;
            }
        });

        return $requests;
    }
}
