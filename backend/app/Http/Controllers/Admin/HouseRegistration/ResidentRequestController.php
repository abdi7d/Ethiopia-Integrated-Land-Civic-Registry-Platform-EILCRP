<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\ResidentRequest;
use App\Services\PropertyMembershipApprovalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResidentRequestController extends Controller
{
    public function __construct(
        private PropertyMembershipApprovalService $approvalService
    ) {}

    /**
     * List all resident requests with optional filtering.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ResidentRequest::with(['requester', 'property', 'targetPerson']);

        if ($request->has('status')) {
            $query->where('status', $request->get('status'));
        }

        if ($request->has('property_id')) {
            $query->where('property_id', $request->get('property_id'));
        }

        return response()->json($query->paginate(15));
    }

    /**
     * Show a single resident request with all details.
     */
    public function show(ResidentRequest $residentRequest): JsonResponse
    {
        return response()->json([
            'data' => $residentRequest->load(['requester', 'property', 'unit', 'targetPerson', 'documents'])
        ]);
    }

    /**
     * Store a single resident request using the SubmitResidentRequestAction.
     * Used by /la/dashboard/residents (owner self-registration from Resident ID Office).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type'                                     => 'required|in:owner,family_member,relative,tenant,domestic_worker,caretaker',
            'first_name'                               => 'required|string',
            'middle_name'                              => 'nullable|string',
            'last_name'                                => 'nullable|string',
            'gender'                                   => 'required|in:male,female',
            'date_of_birth'                            => 'nullable|date',
            'phone'                                    => 'nullable|string',
            'fayda_fin'                                => 'nullable|string|max:50',
            'property_id'                              => 'nullable|exists:properties,id',
            'unit_id'                                  => 'nullable|exists:property_units,id',
            'photo'                                    => 'nullable|image|mimes:jpeg,png,jpg|max:5120',
            'nationality'                              => 'nullable|string|max:100',
            'mother_name'                              => 'nullable|string|max:255',
            'birth_place'                              => 'nullable|string|max:255',
            'occupation'                               => 'nullable|string|max:255',
            'marital_status'                           => 'nullable|string|max:50',
            'emergency_contact_name'                   => 'nullable|string|max:255',
            'emergency_contact_phone'                  => 'nullable|string|max:30',
            'ownership_type'                           => 'nullable|string|max:50',
            'ownership_share'                          => 'nullable|numeric|min:0.0001|max:1',
            'title_deed_number'                        => 'nullable|string|max:255',
            'land_holding_certificate_number'          => 'nullable|string|max:255',
            'acquisition_method'                       => 'nullable|string|max:50',
            'residency_scenario'                       => 'nullable|string|max:50',
            'is_local_resident'                        => 'nullable|string|in:yes,no',
            'attached_resident_id'                     => 'nullable|string|max:100',
            'external_kebele_id'                       => 'nullable|string|max:100',
            'commuter_home_city'                       => 'nullable|string|max:150',
            'work_email'                               => 'nullable|string|max:150',
            'employee_id'                              => 'nullable|string|max:100',
            'designation'                              => 'nullable|string|max:100',
            'id_card'                                  => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'title_deed_file'                          => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'acquisition_method_file'                  => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'marital_status_file'                      => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'blood_group'                              => 'nullable|string|max:10',
            'disability_status'                        => 'nullable|string|max:50',
            'tenancy_type'                             => 'nullable|string|max:50',
            'draft_application_code'                   => 'nullable|string|max:50',
            'kebele_id_number'                         => 'nullable|string|max:100',
            'previous_kebele_name'                     => 'nullable|string|max:150',
            'kebele_clearance_file'                    => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'kebele_id_doc'                            => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
        ]);

        // ── Store uploaded files before passing to action ───────────────────
        unset(
            $validated['photo'],
            $validated['id_card'],
            $validated['kebele_clearance_file'],
            $validated['kebele_id_doc'],
            $validated['title_deed_file'],
            $validated['acquisition_method_file'],
            $validated['marital_status_file']
        );

        if ($request->hasFile('photo')) {
            $validated['photo_path'] = $request->file('photo')
                ->store('residents/photos', 'public');
        }
        if ($request->hasFile('id_card')) {
            $validated['id_card_path'] = $request->file('id_card')
                ->store('residents/id_cards', 'public');
        }
        if ($request->hasFile('kebele_clearance_file')) {
            $validated['kebele_clearance_path'] = $request->file('kebele_clearance_file')
                ->store('residents/documents', 'public');
        } elseif ($request->hasFile('kebele_id_doc')) {
            $validated['kebele_clearance_path'] = $request->file('kebele_id_doc')
                ->store('residents/documents', 'public');
        }
        if ($request->hasFile('title_deed_file')) {
            $validated['title_deed_path'] = $request->file('title_deed_file')
                ->store('residents/documents', 'public');
        }
        if ($request->hasFile('acquisition_method_file')) {
            $validated['acquisition_method_path'] = $request->file('acquisition_method_file')
                ->store('residents/documents', 'public');
        }
        if ($request->hasFile('marital_status_file')) {
            $validated['marital_status_path'] = $request->file('marital_status_file')
                ->store('residents/documents', 'public');
        }

        $action = new \App\Actions\Resident\SubmitResidentRequestAction();
        $residentRequest = $action->execute($validated);

        return response()->json([
            'message' => 'Resident request submitted for review',
            'data'    => $residentRequest,
        ], 201);
    }

    /**
     * Register primary owner for a property (admin/kebele flow only).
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
     * 
     * @param Request $request
     * @param Property $property
     * @return JsonResponse
     */
    public function storeOwner(Request $request, Property $property): JsonResponse
    {
        // Validate: ONLY owner type allowed, with all owner-specific fields
        $validated = $request->validate([
            'persons'                                   => 'required|array|min:1|max:20',
            'persons.*.type'                            => 'required|in:owner', // ONLY owner
            'persons.*.first_name'                      => 'required|string|max:100',
            'persons.*.middle_name'                     => 'nullable|string|max:100',
            'persons.*.last_name'                       => 'nullable|string|max:100',
            'persons.*.gender'                          => 'required|in:male,female',
            'persons.*.date_of_birth'                   => 'nullable|date',
            'persons.*.phone'                           => 'nullable|string|max:20',
            'persons.*.fayda_fin'                       => 'nullable|string|max:50',
            'persons.*.nationality'                     => 'nullable|string|max:100',
            'persons.*.marital_status'                  => 'nullable|string|max:50',
            'persons.*.occupation'                      => 'nullable|string|max:255',
            'persons.*.mother_name'                     => 'nullable|string|max:255',
            'persons.*.birth_place'                     => 'nullable|string|max:255',
            'persons.*.place_of_birth'                  => 'nullable|string|max:255',
            'persons.*.blood_group'                     => 'nullable|string|max:10',
            'persons.*.disability_status'               => 'nullable|string|max:50',
            'persons.*.kebele'                          => 'nullable|string|max:255',
            'persons.*.emergency_contact_name'          => 'nullable|string|max:255',
            'persons.*.emergency_contact_phone'         => 'nullable|string|max:20',
            'persons.*.ownership_type'                  => 'required|in:sole,joint,co_ownership,government_assigned',
            'persons.*.ownership_share'                 => 'required|numeric|min:0.0001|max:1',
            'persons.*.title_deed_number'               => 'nullable|string|max:100',
            'persons.*.land_holding_certificate_number' => 'nullable|string|max:100',
            'persons.*.acquisition_method'              => 'nullable|string|max:50',
            'persons.*.residency_scenario'              => 'nullable|string|max:50',
            // ── Institutional / Identity Alignment fields ────────────────────
            // These are critical for the institutional verification flow.
            // Without them, the verification dashboard cannot determine
            // local resident vs commuter status.
            'persons.*.work_email'                      => 'nullable|string|max:150',
            'persons.*.employee_id'                     => 'nullable|string|max:100',
            'persons.*.designation'                     => 'nullable|string|max:100',
            'persons.*.is_local_resident'               => 'nullable|string|in:yes,no',
            'persons.*.attached_resident_id'            => 'nullable|string|max:100',
            'persons.*.external_kebele_id'              => 'nullable|string|max:100',
            'persons.*.kebele_id_number'                => 'nullable|string|max:100',
            'persons.*.previous_kebele_name'            => 'nullable|string|max:150',
            'persons.*.commuter_home_city'              => 'nullable|string|max:150',
            // ── File uploads ─────────────────────────────────────────────────
            'persons.*.photo'                           => 'nullable|image|mimes:jpeg,png,jpg|max:5120',
            'persons.*.id_card'                         => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'persons.*.kebele_clearance_file'           => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'persons.*.kebele_id_doc'                   => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'persons.*.title_deed'                      => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'persons.*.marital_status_doc'              => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'persons.*.ownership_type_doc'              => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
            'persons.*.acquisition_method_doc'          => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
        ]);

        // Check property type category
        $property->load('propertyType.category');
        $isResidential = $property->propertyType->category->code === 'residential';

        $results = [];
        DB::transaction(function () use ($validated, $property, $isResidential, &$results, $request) {
            foreach ($validated['persons'] as $index => $personData) {
                // Handle file uploads
                if ($request->hasFile("persons.$index.photo")) {
                    $personData['photo_path'] = $request->file("persons.$index.photo")->store('residents/photos', 'public');
                }

                if ($request->hasFile("persons.$index.id_card")) {
                    $personData['id_card_path'] = $request->file("persons.$index.id_card")->store('residents/id_cards', 'public');
                }

                if ($request->hasFile("persons.$index.kebele_clearance_file")) {
                    $personData['kebele_clearance_path'] = $request->file("persons.$index.kebele_clearance_file")->store('residents/documents', 'public');
                } elseif ($request->hasFile("persons.$index.kebele_id_doc")) {
                    $personData['kebele_clearance_path'] = $request->file("persons.$index.kebele_id_doc")->store('residents/documents', 'public');
                }

                if ($request->hasFile("persons.$index.title_deed")) {
                    $personData['title_deed_path'] = $request->file("persons.$index.title_deed")->store('residents/title_deeds', 'public');
                }

                if ($request->hasFile("persons.$index.marital_status_doc")) {
                    $personData['marital_status_path'] = $request->file("persons.$index.marital_status_doc")->store('residents/documents', 'public');
                    $personData['marital_proof_path'] = $personData['marital_status_path'];
                }

                if ($request->hasFile("persons.$index.ownership_type_doc")) {
                    $personData['ownership_type_path'] = $request->file("persons.$index.ownership_type_doc")->store('residents/documents', 'public');
                }

                if ($request->hasFile("persons.$index.acquisition_method_doc")) {
                    $personData['acquisition_method_path'] = $request->file("persons.$index.acquisition_method_doc")->store('residents/documents', 'public');
                    $personData['sales_contract_path'] = $personData['acquisition_method_path'];
                }

                if ($isResidential) {
                    // RESIDENTIAL: Store owner in property_draft_owners
                    $draftOwner = new \App\Models\PropertyDraftOwner([
                        'property_id' => $property->id,
                        'type' => 'owner',
                        'owner_data' => $personData,
                        'status' => 'draft',
                        'submitted_by' => auth()->id(),
                    ]);
                    $draftOwner->save();
                    $results[] = [
                        'type' => 'draft_owner',
                        'id' => $draftOwner->getKey(),
                        'data' => $draftOwner,
                    ];
                } else {
                    // INSTITUTIONAL: Store in resident_requests (old flow)
                    // Auto-resolve unit for single-unit properties
                    $unitId = null;
                    if (!$property->is_multi_unit) {
                        $mainUnit = $property->units()->where('unit_number', 'Main')->first();
                        $unitId = $mainUnit?->id;
                    }

                    $req = new ResidentRequest([
                        'request_type'     => 'add_owner',
                        'status'           => 'submitted',
                        'property_id'      => $property->id,
                        'property_unit_id' => $unitId,
                        'requested_by'     => auth()->id(),
                        'request_data'     => $personData,
                    ]);
                    $req->save();
                    $results[] = [
                        'type' => 'resident_request',
                        'id' => $req->getKey(),
                        'data' => $req,
                    ];
                }
            }
        });

        return response()->json([
            'message' => count($results) . ' owner registration request(s) submitted',
            'data'    => $results,
        ], 201);
    }

    /**
     * Approve a resident request.
     * Routes through PropertyMembershipApprovalService (canonical path).
     */
    public function approve(ResidentRequest $residentRequest): JsonResponse
    {
        if ($residentRequest->status !== 'submitted' && $residentRequest->status !== 'under_review') {
            return response()->json(['message' => 'Request cannot be approved in current status.'], 422);
        }

        try {
            $result = $this->approvalService->approve($residentRequest);
            return response()->json([
                'message'      => 'Resident request approved successfully.',
                'data'         => $residentRequest->fresh(),
                'membership_id'=> $result['membership']->id,
            ]);
        } catch (\App\Exceptions\BusinessRuleException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Approval failed: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Reject a resident request.
     */
    public function reject(Request $request, ResidentRequest $residentRequest): JsonResponse
    {
        $validated = $request->validate([
            'review_notes' => 'required|string',
        ]);

        $action = new \App\Actions\Resident\RejectResidentRequestAction();
        $action->execute($residentRequest, $validated['review_notes']);

        return response()->json([
            'message' => 'Resident request rejected successfully',
            'data'    => $residentRequest->fresh(),
        ]);
    }
}
