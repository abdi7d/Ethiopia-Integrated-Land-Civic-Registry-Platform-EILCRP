<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\PropertyDraftOwner;
use App\Models\ResidentRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResidentController extends Controller
{
    use ApiResponse;

    /**
     * Batch register residents for a property.
     * 
     * WORKFLOW DIFFERS BY PROPERTY TYPE:
     * 
     * RESIDENTIAL (Private House, etc.):
     *   - Owner data stored in property_draft_owners table
     *   - Owner registers separately at /la/dashboard/residents
     *   - Verification compares both registrations
     * 
     * INSTITUTIONAL (Commercial, Educational, etc.):
     *   - Owner data stored in resident_requests (old flow)
     *   - Owner links to existing Residential Digital ID
     *   - Different verification process
     */
    public function batchStore(Request $request, Property $property): JsonResponse
    {
        // Sanitize empty strings in persons array before validation
        $input = $request->all();
        if (isset($input['persons']) && is_array($input['persons'])) {
            foreach ($input['persons'] as $k => $p) {
                if (is_array($p)) {
                    foreach ($p as $field => $val) {
                        if ($val === '') {
                            $input['persons'][$k][$field] = null;
                        }
                    }
                }
            }
            $request->merge($input);
        }

        $validated = $request->validate([
            'persons'                                   => 'required|array|min:1|max:20',
            'persons.*.type'                            => 'required|in:owner,spouse,child,family_member,relative,tenant,domestic_worker,caretaker,temporary,commercial_occupant',
            'persons.*.first_name'                      => 'required|string|max:100',
            'persons.*.middle_name'                     => 'nullable|string|max:100',
            'persons.*.last_name'                       => 'nullable|string|max:100',
            'persons.*.gender'                          => 'required|in:male,female',
            'persons.*.date_of_birth'                   => 'nullable|date',
            'persons.*.phone'                           => 'nullable|string|max:20',
            'persons.*.nationality'                     => 'nullable|string|max:100',
            'persons.*.mother_name'                     => 'nullable|string|max:255',
            'persons.*.birth_place'                     => 'nullable|string|max:255',
            'persons.*.occupation'                      => 'nullable|string|max:255',
            'persons.*.marital_status'                  => 'nullable|string|max:50',
            'persons.*.fayda_fin'                       => 'nullable|string|max:50',
            'persons.*.unit_id'                         => 'nullable|exists:property_units,id',
            // Residency & emergency fields
            'persons.*.emergency_contact_name'          => 'nullable|string|max:255',
            'persons.*.emergency_contact_phone'         => 'nullable|string|max:30',
            'persons.*.residency_scenario'              => 'nullable|string|in:on_site_resident,intra_city_resident,external_commuter',
            'persons.*.is_local_resident'               => 'nullable|string|max:10',
            'persons.*.attached_resident_id'            => 'nullable|string|max:100',
            'persons.*.external_kebele_id'              => 'nullable|string|max:100',
            'persons.*.commuter_home_city'              => 'nullable|string|max:255',
            // Owner-specific fields
            'persons.*.ownership_type'                  => 'nullable|string|in:sole,joint,co_ownership,government_assigned',
            'persons.*.ownership_share'                 => 'nullable|numeric|min:0.0001|max:1',
            'persons.*.title_deed_number'               => 'nullable|string|max:100',
            'persons.*.land_holding_certificate_number' => 'nullable|string|max:100',
            'persons.*.acquisition_method'              => 'nullable|string|max:50',
        ]);

        // Load property relations for strict server-side jurisdiction inheritance
        $property->load(['propertyType.category']);
        $isResidential = $property->propertyType->category->code === 'residential';
        
        $snapshot = $property->jurisdiction_snapshot ?? [];
        $upperJurName = $snapshot['parent_name_at_registration'] ?? ($snapshot['jurisdiction_name_at_registration'] ?? null);
        $parentJurName = $snapshot['grandparent_name_at_registration'] ?? $upperJurName;

        $results = [];
        DB::transaction(function() use ($validated, $property, $isResidential, $upperJurName, $parentJurName, &$results) {
            foreach ($validated['persons'] as $personData) {
                // Server-Side Integrity: For on-site residents, strictly enforce Block's true upper jurisdiction
                $scenario = $personData['residency_scenario'] ?? 'on_site_resident';
                if ($scenario === 'on_site_resident') {
                    if ($upperJurName) {
                        $personData['kebele'] = $upperJurName;
                    }
                    if ($parentJurName) {
                        $personData['woreda'] = $parentJurName;
                    }
                    $personData['is_local_resident'] = 'yes';
                }

                if ($isResidential && $personData['type'] === 'owner') {
                    // RESIDENTIAL: Store owner in property_draft_owners
                    $draftOwner = PropertyDraftOwner::create([
                        'property_id' => $property->id,
                        'type' => 'owner',
                        'owner_data' => $personData,
                        'status' => 'draft',
                        'submitted_by' => auth()->id(),
                    ]);
                    $results[] = [
                        'type' => 'draft_owner',
                        'id' => $draftOwner->id,
                        'data' => $draftOwner,
                    ];
                } else {
                    // INSTITUTIONAL or secondary residents: Store in resident_requests (old flow)
                    $req = ResidentRequest::create([
                        'request_type'     => 'add_' . $personData['type'],
                        'status'           => 'submitted',
                        'property_id'      => $property->id,
                        'property_unit_id' => $personData['unit_id'] ?? null,
                        'requested_by'     => auth()->id(),
                        'request_data'     => $personData,
                    ]);
                    $results[] = [
                        'type' => 'resident_request',
                        'id' => $req->id,
                        'data' => $req,
                    ];
                }
            }
        });

        return $this->sendResponse(
            $results,
            count($results) . ' registrations submitted',
            201
        );
    }
}
