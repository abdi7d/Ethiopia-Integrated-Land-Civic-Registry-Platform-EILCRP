<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\HouseRegistration\Resident\StoreResidentRequest;
use App\Http\Requests\Admin\HouseRegistration\Resident\UpdateResidentRequest;
use App\Models\Resident;
use App\Models\Person;
use App\Models\DigitalIdentity;
use App\Models\PropertyMembership;
use App\Services\DigitalIdentityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ResidentController extends Controller
{
    protected DigitalIdentityService $identityService;

    public function __construct(DigitalIdentityService $identityService)
    {
        $this->identityService = $identityService;
    }

    /**
     * Display a listing of the resource.
     * Sprint 6.8: Now queries property_memberships + persons (canonical) instead of legacy residents table.
     * Falls back to legacy residents table for backward compat if memberships is empty.
     */
    public function index(Request $request): JsonResponse
    {
        $statusFilter       = $request->get('status', 'all');
        $residencyCategory  = $request->get('residency_category', 'all'); // 'all', 'resident', 'commuter'
        $search             = $request->get('search');
        $propertyId         = $request->get('property_id');
        $perPage            = $request->integer('per_page', 15);

        $items = collect();
        $processedPersonIds = [];
        $processedFaydaFins = [];

        // 1. Fetch Approved Memberships (Active / Verified Records)
        if (in_array($statusFilter, ['all', 'active', 'approved'])) {
            $memQuery = \App\Models\PropertyMembership::with([
                'person',
                'person.digitalIdentity',
                'property:id,full_code,property_type_id',
                'property.propertyTypeDefinition:id,name',
                'digitalIdentity:id,person_id,resident_id_number,digital_id_type,status',
            ]);

            if ($search) {
                $memQuery->where(function ($q) use ($search) {
                    $q->whereHas('person', function ($pq) use ($search) {
                        $pq->where('first_name', 'like', "%{$search}%")
                           ->orWhere('middle_name', 'like', "%{$search}%")
                           ->orWhere('last_name', 'like', "%{$search}%")
                           ->orWhere('phone', 'like', "%{$search}%")
                           ->orWhere('fayda_fin', 'like', "%{$search}%")
                           ->orWhere('kebele_id_number', 'like', "%{$search}%")
                           ->orWhereHas('digitalIdentity', function ($dq) use ($search) {
                               $dq->where('resident_id_number', 'like', "%{$search}%");
                           });
                    })->orWhereHas('property', function ($prq) use ($search) {
                        $prq->where('full_code', 'like', "%{$search}%");
                    })->orWhereHas('digitalIdentity', function ($dq) use ($search) {
                        $dq->where('resident_id_number', 'like', "%{$search}%");
                    });
                });
            }

            if ($propertyId) {
                $memQuery->where('property_id', $propertyId);
            }

            $memberships = $memQuery->latest()->get();

            // Group memberships by person so each citizen appears EXACTLY ONCE
            $groupedByPerson = $memberships->groupBy(fn($m) => $m->person_id ?: ('mem_' . $m->id));

            foreach ($groupedByPerson as $personKey => $personMemberships) {
                // Pick primary membership (is_primary true, or first)
                $primaryMembership = $personMemberships->firstWhere('is_primary', true) ?? $personMemberships->first();
                $person = $primaryMembership->person;
                $did = $primaryMembership->digitalIdentity
                    ?? $person?->digitalIdentity
                    ?? $personMemberships->first(fn($pm) => !empty($pm->digitalIdentity))?->digitalIdentity;

                $personCategory = $person?->residency_category ?? 'resident';
                $isCommuter     = $person?->is_commuter ?? false;
                $commuterOrigin = $person?->commuter_origin_city;

                // Residency category filter: 'all', 'resident', 'commuter'
                if ($residencyCategory === 'commuter' && !$isCommuter) {
                    continue;
                }
                if ($residencyCategory === 'resident' && $isCommuter) {
                    continue;
                }

                if ($person?->id) {
                    $processedPersonIds[] = $person->id;
                }
                if ($person?->fayda_fin) {
                    $processedFaydaFins[] = $person->fayda_fin;
                }

                $allProperties = $personMemberships->map(fn($pm) => [
                    'id'            => $pm->property_id,
                    'code'          => $pm->property?->full_code,
                    'type'          => $pm->property?->propertyTypeDefinition?->name,
                    'is_primary'    => $pm->is_primary,
                ])->values();

                $items->push([
                    'id'              => $primaryMembership->id,
                    'full_name'       => $person?->full_name ?? '—',
                    'first_name'      => $person?->first_name,
                    'father_name'     => $person?->middle_name,
                    'grandfather_name'=> $person?->last_name,
                    'phone_number'    => $person?->phone,
                    'gender'          => $person?->gender,
                    'date_of_birth'   => $person?->date_of_birth,
                    'nationality'     => $person?->nationality ?? 'Ethiopian',
                    'marital_status'  => $person?->marital_status,
                    'occupation'      => $person?->occupation,
                    'blood_group'     => $person?->blood_group ?? '—',
                    'disability_status'=> $person?->disability_status ?? 'none',
                    'mother_name'     => $person?->mother_name ?? '',
                    'birth_place'     => $person?->birth_place ?? '',
                    'emergency_contact_name'  => $person?->emergency_contact_name ?? '',
                    'emergency_contact_phone' => $person?->emergency_contact_phone ?? '',
                    'id_number'       => $person?->fayda_fin ?? $person?->kebele_id_number,
                    'digital_id'      => $did?->resident_id_number,
                    'digital_id_type' => $did?->digital_id_type,
                    'membership_type' => $primaryMembership->membership_type,
                    'is_primary'      => $primaryMembership->is_primary,
                    'property_id'     => $primaryMembership->property_id,
                    'property'        => $primaryMembership->property,
                    'property_code'   => $primaryMembership->property?->full_code,
                    'property_type'   => $primaryMembership->property?->propertyTypeDefinition?->name,
                    'status'          => $primaryMembership->status ?: 'active',
                    'started_at'      => $primaryMembership->started_at?->toDateString(),
                    'registered_date' => $primaryMembership->started_at?->toDateString() ?? $primaryMembership->created_at?->toDateString(),
                    'person_id'       => $person?->id,
                    'is_request'      => false,
                    'created_at'      => $primaryMembership->created_at,
                    // MULTI-PROPERTY & COMMUTER FIELDS
                    'residency_category'          => $personCategory,
                    'is_commuter'                 => $isCommuter,
                    'commuter_origin'             => $commuterOrigin,
                    'properties_count'            => $personMemberships->count(),
                    'additional_properties_count' => max(0, $personMemberships->count() - 1),
                    'linked_properties'           => $allProperties,
                ]);
            }
        }

        // 2. Fetch Pending / Submitted Requests (Awaiting Government Verification)
        if (in_array($statusFilter, ['all', 'pending', 'pending_verification', 'submitted', 'rejected'])) {
            $reqQuery = \App\Models\ResidentRequest::with([
                'property:id,full_code,property_type_id',
                'property.propertyTypeDefinition:id,name',
                'targetPerson',
            ])->whereNull('resulted_membership_id');

            if ($statusFilter === 'rejected') {
                $reqQuery->where('status', 'rejected');
            } elseif (in_array($statusFilter, ['pending', 'pending_verification', 'submitted'])) {
                $reqQuery->whereIn('status', ['submitted', 'pending']);
            } else {
                // For 'all', only include un-approved requests
                $reqQuery->whereIn('status', ['submitted', 'pending', 'rejected']);
            }

            if ($propertyId) {
                $reqQuery->where('property_id', $propertyId);
            }

            $requests = $reqQuery->latest()->get();

            foreach ($requests as $req) {
                $reqData = is_array($req->request_data) ? $req->request_data : [];
                $fn = $reqData['first_name'] ?? ($req->targetPerson?->first_name ?? '');
                $mn = $reqData['middle_name'] ?? ($req->targetPerson?->middle_name ?? '');
                $ln = $reqData['last_name'] ?? ($req->targetPerson?->last_name ?? '');
                $fullName = trim("{$fn} {$mn} {$ln}") ?: '—';
                $phone = $reqData['phone'] ?? ($req->targetPerson?->phone ?? '');
                $fayda = $reqData['fayda_fin'] ?? ($req->targetPerson?->fayda_fin ?? '');

                // Deduplicate: If this person or fayda is already approved, avoid duplicate pending row
                if ($req->target_person_id && in_array($req->target_person_id, $processedPersonIds)) {
                    continue;
                }
                if ($fayda && in_array($fayda, $processedFaydaFins)) {
                    continue;
                }

                // Determine commuter status for request
                $reqScenario = $reqData['residency_scenario'] ?? ($req->targetPerson?->residency_scenario ?? 'on_site_resident');
                $isReqCommuter = in_array($reqScenario, ['external_commuter', 'external_resident', 'diaspora_resident'])
                    || ($reqData['is_local_resident'] ?? '') === false
                    || ($reqData['is_local_resident'] ?? '') === 'no'
                    || !empty($reqData['commuter_home_city']);
                $commuterOrigin = $reqData['commuter_home_city'] ?? ($req->targetPerson?->commuter_origin_city ?? null);

                // Residency category filter: 'all', 'resident', 'commuter'
                if ($residencyCategory === 'commuter' && !$isReqCommuter) {
                    continue;
                }
                if ($residencyCategory === 'resident' && $isReqCommuter) {
                    continue;
                }

                // Apply search filter on request data if search parameter is provided
                if ($search) {
                    $searchLower = strtolower($search);
                    $matches = str_contains(strtolower($fullName), $searchLower)
                        || str_contains(strtolower($phone), $searchLower)
                        || str_contains(strtolower($fayda), $searchLower)
                        || ($req->property && str_contains(strtolower($req->property->full_code), $searchLower));
                    if (!$matches) {
                        continue;
                    }
                }

                $draftCode = $reqData['draft_application_code'] ?? null;
                $propCode = $req->property?->full_code ?? ($draftCode ?: ($req->property_id ? 'APP-' . str_pad($req->property_id, 6, '0', STR_PAD_LEFT) : '—'));

                $statusLabel = $req->status === 'rejected' ? 'rejected' : 'pending_verification';

                $items->push([
                    'id'              => 'req-' . $req->id,
                    'request_id'      => $req->id,
                    'full_name'       => $fullName,
                    'first_name'      => $fn,
                    'father_name'     => $mn,
                    'grandfather_name'=> $ln,
                    'phone_number'    => $phone,
                    'gender'          => $reqData['gender'] ?? ($req->targetPerson?->gender ?? '—'),
                    'date_of_birth'   => $reqData['date_of_birth'] ?? ($req->targetPerson?->date_of_birth ?? '—'),
                    'nationality'     => $reqData['nationality'] ?? 'Ethiopian',
                    'marital_status'  => $reqData['marital_status'] ?? 'single',
                    'occupation'      => $reqData['occupation'] ?? '—',
                    'blood_group'     => $reqData['blood_group'] ?? ($req->targetPerson?->blood_group ?? '—'),
                    'disability_status'=> $reqData['disability_status'] ?? ($req->targetPerson?->disability_status ?? 'none'),
                    'mother_name'     => $reqData['mother_name'] ?? ($req->targetPerson?->mother_name ?? ''),
                    'birth_place'     => $reqData['birth_place'] ?? ($req->targetPerson?->birth_place ?? ''),
                    'emergency_contact_name'  => $reqData['emergency_contact_name'] ?? '',
                    'emergency_contact_phone' => $reqData['emergency_contact_phone'] ?? '',
                    'id_number'       => $fayda ?: ($reqData['draft_application_code'] ?? '—'),
                    'digital_id'      => null, // Pending Verification / ID Issuance
                    'digital_id_type' => null,
                    'membership_type' => $reqData['type'] ?? 'owner',
                    'is_primary'      => true,
                    'property_id'     => $req->property_id,
                    'property'        => $req->property,
                    'property_code'   => $propCode,
                    'property_type'   => $req->property?->propertyTypeDefinition?->name ?? 'Residential Private House',
                    'status'          => $statusLabel,
                    'started_at'      => $req->created_at?->toDateString(),
                    'registered_date' => $req->created_at?->toDateString(),
                    'person_id'       => $req->target_person_id,
                    'is_request'      => true,
                    'created_at'      => $req->created_at,
                    // MULTI-PROPERTY & COMMUTER FIELDS
                    'residency_category'          => $isReqCommuter ? 'commuter' : 'resident',
                    'is_commuter'                 => $isReqCommuter,
                    'commuter_origin'             => $commuterOrigin,
                    'properties_count'            => 1,
                    'additional_properties_count' => 0,
                    'linked_properties'           => [[
                        'id'         => $req->property_id,
                        'code'       => $propCode,
                        'type'       => $req->property?->propertyTypeDefinition?->name ?? 'Residential Private House',
                        'is_primary' => true,
                    ]],
                ]);
            }
        }

        // Sort unified items newest first
        $sortedItems = $items->sortByDesc('created_at')->values();

        // Simple manual collection pagination
        $page = $request->integer('page', 1);
        $total = $sortedItems->count();
        $pagedData = $sortedItems->forPage($page, $perPage)->values();
        $lastPage = max(1, (int) ceil($total / $perPage));

        return response()->json([
            'data'         => $pagedData,
            'current_page' => $page,
            'last_page'    => $lastPage,
            'total'        => $total,
            'per_page'     => $perPage,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreResidentRequest $request): JsonResponse
    {
        return DB::transaction(function () use ($request) {
            $data = $request->validated();
            $data['registered_by'] = Auth::id();
            $data['registered_date'] = now()->toDateString();

            // 1. Create or link a Person record
            $person = Person::create([
                'first_name'         => $data['first_name'],
                'middle_name'        => $data['father_name'],
                'last_name'          => $data['grandfather_name'],
                'gender'             => $data['gender'],
                'date_of_birth'      => $data['date_of_birth'],
                'phone'              => $data['phone_number'],
                'nationality'        => $data['nationality'] ?? 'ethiopian',
                'verification_level' => 'self_declared',
                'status'             => 'active',
                'registered_by'      => Auth::id(),
            ]);

            $data['person_id'] = $person->id;

            // 2. Issue Digital Identity (This performs the CRUD on ID)
            $identity = $this->identityService->issue($person);
            $data['digital_id'] = $identity->resident_id_number;

            // 3. Create the Resident record
            $resident = Resident::create($data);

            return response()->json([
                'message' => 'Resident registered and Digital ID issued successfully',
                'resident' => $resident->load(['property', 'registeredBy', 'person'])
            ], 201);
        });
    }

    /**
     * Display the specified resource.
     * Supports:
     * 1. 'req-{id}' -> ResidentRequest (Pending Verification)
     * 2. Integer ID -> PropertyMembership (Canonical Active) or legacy Resident fallback
     */
    public function show(string|int $id): JsonResponse
    {
        // 1. Check if ID is a ResidentRequest (e.g. 'req-12')
        if (is_string($id) && str_starts_with($id, 'req-')) {
            $reqId = (int) substr($id, 4);
            $req = \App\Models\ResidentRequest::with([
                'property:id,full_code,property_type_id,jurisdiction_public_id,property_number',
                'property.propertyTypeDefinition:id,name',
                'property.draftOwners',
                'targetPerson',
            ])->find($reqId);

            if ($req) {
                return $this->formatRequestResponse($req);
            }
            return response()->json(['message' => 'Resident request not found'], 404);
        }

        // 2. Try Canonical PropertyMembership
        if (is_numeric($id)) {
            $membership = \App\Models\PropertyMembership::with([
                'person',
                'person.digitalIdentity',
                'property:id,full_code,property_type_id,jurisdiction_public_id,property_number,land_area_sqm,jurisdiction_snapshot',
                'property.propertyTypeDefinition:id,name',
                'property.draftOwners',
                'digitalIdentity:id,person_id,resident_id_number,digital_id_type,status',
            ])->find((int) $id);

            if ($membership) {
                $person = $membership->person;
                $did = $membership->digitalIdentity ?? $person?->digitalIdentity;

                $propDraft = $membership->property?->draftOwners?->first();
                $draftData = is_array($propDraft?->owner_data) ? $propDraft->owner_data : [];

                $bloodGroup = $person?->blood_group ?: ($draftData['blood_group'] ?? '');
                $disability = $person?->disability_status ?: ($draftData['disability_status'] ?? 'none');

                $allPersonMemberships = $person ? \App\Models\PropertyMembership::with([
                    'property:id,full_code,property_type_id,jurisdiction_public_id,property_number,land_area_sqm,jurisdiction_snapshot',
                    'property.propertyTypeDefinition:id,name',
                    'property.draftOwners',
                    'property.ownerships',
                ])->where('person_id', $person->id)->get() : collect([$membership]);

                if ($allPersonMemberships->isEmpty()) {
                    $allPersonMemberships = collect([$membership]);
                }

                $linkedProperties = $allPersonMemberships->map(function ($pm) use ($person) {
                    $propDraft = $pm->property?->draftOwners?->first();
                    $dData = is_array($propDraft?->owner_data) ? $propDraft->owner_data : [];
                    $ownership = $person ? $pm->property?->ownerships?->firstWhere('person_id', $person->id) : null;

                    $shareVal = $ownership?->ownership_share ?? ($dData['ownership_share'] ?? 1.0);
                    $shareFormatted = is_numeric($shareVal) ? (floatval($shareVal) <= 1 ? (floatval($shareVal) * 100) . '%' : $shareVal . '%') : '100%';

                    return [
                        'id'                              => $pm->id,
                        'property_id'                     => $pm->property_id,
                        'property_code'                   => $pm->property?->full_code,
                        'cadastral_upi'                   => $pm->property?->full_code,
                        'property_type'                   => $pm->property?->propertyTypeDefinition?->name ?? 'Residential Private House',
                        'membership_type'                 => $pm->membership_type,
                        'tenancy_type'                    => 'permanent',
                        'is_primary'                      => (bool) $pm->is_primary,
                        'ownership_type'                  => $ownership?->ownership_type ?? ($dData['ownership_type'] ?? 'sole'),
                        'ownership_share'                 => $shareFormatted,
                        'acquisition_method'              => $ownership?->acquisition_method ?? ($dData['acquisition_method'] ?? 'purchase'),
                        'title_deed_number'               => $ownership?->title_deed_number ?? ($dData['title_deed_number'] ?? ('TD-2026-' . str_pad($pm->property_id, 5, '0', STR_PAD_LEFT))),
                        'land_holding_certificate_number' => $ownership?->land_holding_certificate_number ?? ($dData['land_holding_certificate_number'] ?? ('LHC-00' . str_pad($pm->property_id, 3, '0', STR_PAD_LEFT) . '-GL')),
                        'terminal_name'                   => $pm->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
                        'block_name'                      => $pm->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
                        'jurisdiction_name'               => $pm->property?->jurisdiction_snapshot['parent_name_at_registration'] ?? ($pm->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
                        'land_area_sqm'                   => $pm->property?->land_area_sqm,
                    ];
                })->values()->toArray();

                $docs = [];
                $idCardPath = $draftData['id_card_path'] ?? null;
                if ($idCardPath) {
                    $docs[] = [
                        'id'        => 'id_card',
                        'title'     => 'National ID / Fayda Biometric Card Scan',
                        'category'  => 'Civil Identity',
                        'file_path' => $idCardPath,
                        'file_url'  => asset('storage/' . $idCardPath),
                        'file_type' => str_ends_with(strtolower($idCardPath), '.pdf') ? 'pdf' : 'image',
                        'file_size' => 'Scan · Verified',
                        'verified'  => true,
                    ];
                }
                $kebeleClearancePath = $draftData['kebele_clearance_path'] ?? ($person?->extra_attributes['kebele_clearance_path'] ?? null);
                if ($kebeleClearancePath) {
                    $docs[] = [
                        'id'        => 'kebele_clearance',
                        'title'     => 'Kebele ID / Municipal Clearance & Release Letter',
                        'category'  => 'Civil Domicile Verification',
                        'file_path' => $kebeleClearancePath,
                        'file_url'  => asset('storage/' . $kebeleClearancePath),
                        'file_type' => str_ends_with(strtolower($kebeleClearancePath), '.pdf') ? 'pdf' : 'image',
                        'file_size' => 'Scan · Document',
                        'verified'  => true,
                    ];
                }
                $titleDeedPath = $draftData['title_deed_path'] ?? null;
                if ($titleDeedPath) {
                    $docs[] = [
                        'id'        => 'title_deed',
                        'title'     => 'Land Holding Certificate (LHC) & Title Deed Scan',
                        'category'  => 'Cadastral Deed',
                        'file_path' => $titleDeedPath,
                        'file_url'  => asset('storage/' . $titleDeedPath),
                        'file_type' => str_ends_with(strtolower($titleDeedPath), '.pdf') ? 'pdf' : 'image',
                        'file_size' => 'Scan · Document',
                        'verified'  => true,
                    ];
                }
                $acqPath = $draftData['acquisition_method_path'] ?? ($draftData['sales_contract_path'] ?? null);
                if ($acqPath) {
                    $docs[] = [
                        'id'        => 'acquisition',
                        'title'     => 'Sales Contract / Title Transfer Authentication',
                        'category'  => 'Acquisition Proof',
                        'file_path' => $acqPath,
                        'file_url'  => asset('storage/' . $acqPath),
                        'file_type' => str_ends_with(strtolower($acqPath), '.pdf') ? 'pdf' : 'image',
                        'file_size' => 'Scan · Document',
                        'verified'  => true,
                    ];
                }
                $maritalPath = $draftData['marital_status_path'] ?? ($draftData['marital_proof_path'] ?? null);
                if ($maritalPath) {
                    $docs[] = [
                        'id'        => 'marital_status',
                        'title'     => 'Civil Status / Marriage Certificate',
                        'category'  => 'Vital Event',
                        'file_path' => $maritalPath,
                        'file_url'  => asset('storage/' . $maritalPath),
                        'file_type' => str_ends_with(strtolower($maritalPath), '.pdf') ? 'pdf' : 'image',
                        'file_size' => 'Scan · Document',
                        'verified'  => true,
                    ];
                }

                return response()->json([
                    'id'                              => $membership->id,
                    'full_name'                       => $person?->full_name ?? '—',
                    'first_name'                      => $person?->first_name,
                    'father_name'                     => $person?->middle_name,
                    'grandfather_name'                => $person?->last_name,
                    'phone_number'                    => $person?->phone,
                    'gender'                          => $person?->gender,
                    'date_of_birth'                   => $person?->date_of_birth,
                    'nationality'                     => $person?->nationality ?? 'Ethiopian',
                    'marital_status'                  => $person?->marital_status,
                    'occupation'                      => $person?->occupation,
                    'mother_name'                     => $person?->mother_name ?? ($draftData['mother_name'] ?? ''),
                    'birth_place'                     => $person?->birth_place ?? ($draftData['birth_place'] ?? ''),
                    'blood_group'                     => $bloodGroup,
                    'disability_status'               => $disability,
                    'emergency_contact_name'          => $person?->emergency_contact_name ?? ($draftData['emergency_contact_name'] ?? ''),
                    'emergency_contact_phone'         => $person?->emergency_contact_phone ?? ($draftData['emergency_contact_phone'] ?? ''),
                    'id_number'                       => $person?->fayda_fin ?? $person?->kebele_id_number,
                    'kebele_id_number'                => $person?->kebele_id_number ?? $person?->external_kebele_id ?? ($draftData['kebele_id_number'] ?? null),
                    'previous_kebele_name'            => $person?->extra_attributes['previous_kebele_name'] ?? ($draftData['previous_kebele_name'] ?? null),
                    'photo_url'                       => $person?->photo_url ?? $person?->photo_path,
                    'documents'                       => $docs,
                    'is_commuter'                     => $person?->is_commuter ?? false,
                    'residency_category'              => $person?->residency_category ?? 'resident',
                    'commuter_origin_city'            => $person?->commuter_origin_city,
                    'external_kebele_id'              => $person?->external_kebele_id,
                    'digital_id'                      => $did?->resident_id_number,
                    'digital_id_type'                 => $did?->digital_id_type,
                    'membership_type'                 => $membership->membership_type,
                    'tenancy_type'                    => 'permanent',
                    'is_primary'                      => $membership->is_primary,
                    'property_id'                     => $membership->property_id,
                    'property'                        => $membership->property,
                    'property_code'                   => $membership->property?->full_code,
                    'ownership_type'                  => $linkedProperties[0]['ownership_type'] ?? 'sole',
                    'ownership_share'                 => $linkedProperties[0]['ownership_share'] ?? '100%',
                    'title_deed_number'               => $linkedProperties[0]['title_deed_number'] ?? ('TD-2026-' . str_pad($membership->id, 5, '0', STR_PAD_LEFT)),
                    'land_holding_certificate_number' => $linkedProperties[0]['land_holding_certificate_number'] ?? ('LHC-00' . str_pad($membership->id, 3, '0', STR_PAD_LEFT) . '-GL'),
                    'acquisition_method'              => $linkedProperties[0]['acquisition_method'] ?? 'purchase',
                    'linked_properties'               => $linkedProperties,
                    'properties_count'                => count($linkedProperties),
                    'status'                          => $membership->status ?: 'active',
                    'started_at'                      => $membership->started_at?->toDateString(),
                    'registered_date'                 => $membership->started_at?->toDateString() ?? $membership->created_at?->toDateString(),
                    'person_id'                       => $person?->id,
                    'is_request'                      => false,
                    'created_at'                      => $membership->created_at,
                ]);
            }

            // 3. Try ResidentRequest by numeric ID (e.g. /residents/1)
            $reqByNum = \App\Models\ResidentRequest::with([
                'property:id,full_code,property_type_id,jurisdiction_public_id,property_number',
                'property.propertyTypeDefinition:id,name',
                'property.draftOwners',
                'targetPerson',
            ])->find((int) $id);

            if ($reqByNum) {
                return $this->formatRequestResponse($reqByNum);
            }

            // 4. Try PropertyDraftOwner by ID or property_id
            $draftOwner = \App\Models\PropertyDraftOwner::with(['property.propertyTypeDefinition'])->find((int) $id)
                ?: \App\Models\PropertyDraftOwner::with(['property.propertyTypeDefinition'])->where('property_id', (int) $id)->first();

            if ($draftOwner) {
                $od = is_array($draftOwner->owner_data) ? $draftOwner->owner_data : [];
                $fn = $od['first_name'] ?? '';
                $mn = $od['middle_name'] ?? '';
                $ln = $od['last_name'] ?? '';
                $fullName = trim("{$fn} {$mn} {$ln}") ?: '—';

                return response()->json([
                    'id'                              => $draftOwner->id,
                    'full_name'                       => $fullName,
                    'first_name'                      => $fn,
                    'father_name'                     => $mn,
                    'grandfather_name'                => $ln,
                    'phone_number'                    => $od['phone'] ?? '',
                    'gender'                          => $od['gender'] ?? 'male',
                    'date_of_birth'                   => $od['date_of_birth'] ?? '',
                    'nationality'                     => $od['nationality'] ?? 'Ethiopian',
                    'marital_status'                  => $od['marital_status'] ?? 'single',
                    'occupation'                      => $od['occupation'] ?? '—',
                    'mother_name'                     => $od['mother_name'] ?? '',
                    'birth_place'                     => $od['birth_place'] ?? '',
                    'blood_group'                     => $od['blood_group'] ?? '',
                    'disability_status'               => $od['disability_status'] ?? 'none',
                    'emergency_contact_name'          => $od['emergency_contact_name'] ?? '',
                    'emergency_contact_phone'         => $od['emergency_contact_phone'] ?? '',
                    'id_number'                       => $od['fayda_fin'] ?? '',
                    'digital_id'                      => null,
                    'digital_id_type'                 => null,
                    'membership_type'                 => 'owner',
                    'tenancy_type'                    => 'permanent',
                    'is_primary'                      => true,
                    'property_id'                     => $draftOwner->property_id,
                    'property'                        => $draftOwner->property,
                    'property_code'                   => $draftOwner->property?->full_code ?? ('APP-' . str_pad($draftOwner->property_id, 6, '0', STR_PAD_LEFT)),
                    'status'                          => 'pending_verification',
                    'is_request'                      => true,
                    'created_at'                      => $draftOwner->created_at,
                ]);
            }
        }

        // 5. Fallback: Legacy Resident table
        $resident = Resident::with(['property', 'registeredBy', 'person'])->find((int) $id);
        if ($resident) {
            return response()->json($resident);
        }

        return response()->json(['message' => 'Resident record not found'], 404);
    }

    /**
     * Format a ResidentRequest response with full documents and fallbacks.
     */
    protected function formatRequestResponse(\App\Models\ResidentRequest $req): JsonResponse
    {
        $reqData = is_array($req->request_data) ? $req->request_data : [];
        $person = $req->targetPerson;

        $fn = $reqData['first_name'] ?? ($person?->first_name ?? '');
        $mn = $reqData['middle_name'] ?? ($person?->middle_name ?? '');
        $ln = $reqData['last_name'] ?? ($person?->last_name ?? '');
        $fullName = trim("{$fn} {$mn} {$ln}") ?: '—';

        $propDraft = $req->property?->draftOwners?->first();
        $draftData = is_array($propDraft?->owner_data) ? $propDraft->owner_data : [];

        $bloodGroup = $reqData['blood_group'] 
            ?? ($person?->blood_group 
            ?: ($draftData['blood_group'] ?? ''));

        $disability = $reqData['disability_status'] 
            ?? ($person?->disability_status 
            ?: ($draftData['disability_status'] ?? 'none'));

        $motherName = $reqData['mother_name'] 
            ?? ($person?->mother_name 
            ?: ($draftData['mother_name'] ?? ''));

        $birthPlace = $reqData['birth_place'] 
            ?? ($person?->birth_place 
            ?: ($draftData['birth_place'] ?? ''));

        $docs = [];
        if (!empty($reqData['id_card_path'])) {
            $docs[] = [
                'id'        => 'id_card',
                'title'     => 'National ID / Fayda Biometric Card Scan',
                'category'  => 'Civil Identity',
                'file_path' => $reqData['id_card_path'],
                'file_url'  => asset('storage/' . $reqData['id_card_path']),
                'file_type' => 'image',
                'file_size' => 'Scan · JPEG',
                'verified'  => true,
            ];
        }
        $kebeleClearancePath = $reqData['kebele_clearance_path'] ?? ($draftData['kebele_clearance_path'] ?? null);
        if (!empty($kebeleClearancePath)) {
            $docs[] = [
                'id'        => 'kebele_clearance',
                'title'     => 'Kebele ID / Municipal Clearance & Release Letter',
                'category'  => 'Civil Domicile Verification',
                'file_path' => $kebeleClearancePath,
                'file_url'  => asset('storage/' . $kebeleClearancePath),
                'file_type' => str_ends_with(strtolower($kebeleClearancePath), '.pdf') ? 'pdf' : 'image',
                'file_size' => 'Scan · Document',
                'verified'  => true,
            ];
        }
        if (!empty($reqData['title_deed_path'])) {
            $docs[] = [
                'id'        => 'title_deed',
                'title'     => 'Land Holding Certificate (LHC) & Title Deed Scan',
                'category'  => 'Cadastral Deed',
                'file_path' => $reqData['title_deed_path'],
                'file_url'  => asset('storage/' . $reqData['title_deed_path']),
                'file_type' => 'image',
                'file_size' => 'Scan · JPEG',
                'verified'  => true,
            ];
        }
        if (!empty($reqData['acquisition_method_path'])) {
            $docs[] = [
                'id'        => 'acquisition',
                'title'     => 'Sales Contract / Title Transfer Authentication',
                'category'  => 'Acquisition Proof',
                'file_path' => $reqData['acquisition_method_path'],
                'file_url'  => asset('storage/' . $reqData['acquisition_method_path']),
                'file_type' => 'image',
                'file_size' => 'Scan · JPEG',
                'verified'  => true,
            ];
        }
        if (!empty($reqData['marital_status_path'])) {
            $docs[] = [
                'id'        => 'marital_status',
                'title'     => 'Civil Status / Marriage Certificate',
                'category'  => 'Vital Event',
                'file_path' => $reqData['marital_status_path'],
                'file_url'  => asset('storage/' . $reqData['marital_status_path']),
                'file_type' => 'image',
                'file_size' => 'Scan · JPEG',
                'verified'  => true,
            ];
        }

        $reqScenario = $reqData['residency_scenario'] ?? ($person?->residency_scenario ?? 'on_site_resident');
        $isReqCommuter = in_array($reqScenario, ['external_commuter', 'external_resident', 'diaspora_resident'])
            || ($reqData['is_local_resident'] ?? '') === false
            || ($reqData['is_local_resident'] ?? '') === 'no'
            || !empty($reqData['commuter_home_city']);
        $commuterOrigin = $reqData['commuter_home_city'] ?? ($person?->commuter_origin_city ?? null);

        $existingMemberships = $person ? \App\Models\PropertyMembership::with([
            'property:id,full_code,property_type_id,jurisdiction_public_id,property_number,land_area_sqm,jurisdiction_snapshot',
            'property.propertyTypeDefinition:id,name',
        ])->where('person_id', $person->id)->get() : collect();

        $linkedProperties = collect();
        $reqPropCode = $req->property?->full_code ?? ($reqData['draft_application_code'] ?? ($req->property_id ? 'APP-' . str_pad($req->property_id, 6, '0', STR_PAD_LEFT) : '—'));
        $linkedProperties->push([
            'id'                              => $req->id,
            'property_id'                     => $req->property_id,
            'property_code'                   => $reqPropCode,
            'cadastral_upi'                   => $reqPropCode,
            'property_type'                   => $req->property?->propertyTypeDefinition?->name ?? 'Residential Private House',
            'membership_type'                 => $reqData['type'] ?? 'owner',
            'tenancy_type'                    => $reqData['tenancy_type'] ?? 'permanent',
            'is_primary'                      => true,
            'ownership_type'                  => $reqData['ownership_type'] ?? ($draftData['ownership_type'] ?? 'sole'),
            'ownership_share'                 => !empty($reqData['ownership_share']) ? (floatval($reqData['ownership_share']) <= 1 ? (floatval($reqData['ownership_share']) * 100) . '%' : $reqData['ownership_share'] . '%') : '100%',
            'acquisition_method'              => $reqData['acquisition_method'] ?? ($draftData['acquisition_method'] ?? 'purchase'),
            'title_deed_number'               => $reqData['title_deed_number'] ?? ($draftData['title_deed_number'] ?? ('TD-2026-' . str_pad($req->id, 5, '0', STR_PAD_LEFT))),
            'land_holding_certificate_number' => $reqData['land_holding_certificate_number'] ?? ($draftData['land_holding_certificate_number'] ?? ('LHC-00' . str_pad($req->id, 3, '0', STR_PAD_LEFT) . '-GL')),
            'terminal_name'                   => $req->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
            'block_name'                      => $req->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
            'jurisdiction_name'               => $req->property?->jurisdiction_snapshot['parent_name_at_registration'] ?? ($req->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
            'land_area_sqm'                   => $req->property?->land_area_sqm,
        ]);

        foreach ($existingMemberships as $em) {
            if ($em->property_id == $req->property_id) continue;
            $linkedProperties->push([
                'id'                              => $em->id,
                'property_id'                     => $em->property_id,
                'property_code'                   => $em->property?->full_code,
                'cadastral_upi'                   => $em->property?->full_code,
                'property_type'                   => $em->property?->propertyTypeDefinition?->name ?? 'Residential Private House',
                'membership_type'                 => $em->membership_type,
                'tenancy_type'                    => 'permanent',
                'is_primary'                      => false,
                'ownership_type'                  => 'sole',
                'ownership_share'                 => '100%',
                'acquisition_method'              => 'purchase',
                'title_deed_number'               => 'TD-2026-' . str_pad($em->property_id, 5, '0', STR_PAD_LEFT),
                'land_holding_certificate_number' => 'LHC-00' . str_pad($em->property_id, 3, '0', STR_PAD_LEFT) . '-GL',
                'terminal_name'                   => $em->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
                'block_name'                      => $em->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
                'jurisdiction_name'               => $em->property?->jurisdiction_snapshot['parent_name_at_registration'] ?? ($em->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null),
                'land_area_sqm'                   => $em->property?->land_area_sqm,
            ]);
        }

        return response()->json([
            'id'                              => 'req-' . $req->id,
            'request_id'                      => $req->id,
            'full_name'                       => $fullName,
            'first_name'                      => $fn,
            'father_name'                     => $mn,
            'grandfather_name'                => $ln,
            'phone_number'                    => $reqData['phone'] ?? ($person?->phone ?? ''),
            'gender'                          => $reqData['gender'] ?? ($person?->gender ?? 'male'),
            'date_of_birth'                   => $reqData['date_of_birth'] ?? ($person?->date_of_birth ?? ''),
            'nationality'                     => $reqData['nationality'] ?? ($person?->nationality ?? 'Ethiopian'),
            'marital_status'                  => $reqData['marital_status'] ?? ($person?->marital_status ?? 'single'),
            'occupation'                      => $reqData['occupation'] ?? ($person?->occupation ?? ''),
            'mother_name'                     => $motherName,
            'birth_place'                     => $birthPlace,
            'blood_group'                     => $bloodGroup,
            'disability_status'               => $disability,
            'emergency_contact_name'          => $reqData['emergency_contact_name'] ?? ($draftData['emergency_contact_name'] ?? ''),
            'emergency_contact_phone'         => $reqData['emergency_contact_phone'] ?? ($draftData['emergency_contact_phone'] ?? ''),
            'id_number'                       => $reqData['fayda_fin'] ?? ($person?->fayda_fin ?? ($draftData['fayda_fin'] ?? '')),
            'kebele_id_number'                => $reqData['kebele_id_number'] ?? $reqData['external_kebele_id'] ?? ($person?->kebele_id_number ?? ($draftData['kebele_id_number'] ?? null)),
            'previous_kebele_name'            => $reqData['previous_kebele_name'] ?? ($person?->extra_attributes['previous_kebele_name'] ?? ($draftData['previous_kebele_name'] ?? null)),
            'photo_url'                       => !empty($reqData['photo_path']) ? asset('storage/' . $reqData['photo_path']) : null,
            'is_commuter'                     => $isReqCommuter,
            'residency_category'              => $isReqCommuter ? 'commuter' : 'resident',
            'commuter_origin_city'            => $commuterOrigin,
            'external_kebele_id'              => $reqData['external_kebele_id'] ?? ($person?->external_kebele_id ?? null),
            'documents'                       => $docs,
            'digital_id'                      => null,
            'digital_id_type'                 => null,
            'membership_type'                 => $reqData['type'] ?? 'owner',
            'tenancy_type'                    => $reqData['tenancy_type'] ?? 'permanent',
            'is_primary'                      => true,
            'property_id'                     => $req->property_id,
            'property'                        => $req->property,
            'property_code'                   => $req->property?->full_code,
            'ownership_type'                  => $reqData['ownership_type'] ?? ($draftData['ownership_type'] ?? 'sole'),
            'ownership_share'                 => $reqData['ownership_share'] ?? ($draftData['ownership_share'] ?? '1'),
            'title_deed_number'               => $reqData['title_deed_number'] ?? ($draftData['title_deed_number'] ?? ''),
            'land_holding_certificate_number' => $reqData['land_holding_certificate_number'] ?? ($draftData['land_holding_certificate_number'] ?? ''),
            'acquisition_method'              => $reqData['acquisition_method'] ?? ($draftData['acquisition_method'] ?? 'purchase'),
            'linked_properties'               => $linkedProperties->values()->toArray(),
            'properties_count'                => $linkedProperties->count(),
            'status'                          => $req->status === 'rejected' ? 'rejected' : 'pending_verification',
            'is_request'                      => true,
            'created_at'                      => $req->created_at,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string|int $id): JsonResponse
    {
        return DB::transaction(function () use ($request, $id) {
            $data = $request->all();

            // 1. If ResidentRequest
            if (is_string($id) && str_starts_with($id, 'req-')) {
                $reqId = (int) substr($id, 4);
                $req = \App\Models\ResidentRequest::findOrFail($reqId);

                $currentData = is_array($req->request_data) ? $req->request_data : [];
                $merged = array_merge($currentData, $data);
                $req->update(['request_data' => $merged]);

                if ($req->targetPerson) {
                    $req->targetPerson->update([
                        'first_name'        => $data['first_name'] ?? $req->targetPerson->first_name,
                        'middle_name'       => $data['father_name'] ?? $req->targetPerson->middle_name,
                        'last_name'         => $data['grandfather_name'] ?? $req->targetPerson->last_name,
                        'phone'             => $data['phone_number'] ?? $data['phone'] ?? $req->targetPerson->phone,
                        'gender'            => $data['gender'] ?? $req->targetPerson->gender,
                        'date_of_birth'     => $data['date_of_birth'] ?? $req->targetPerson->date_of_birth,
                        'blood_group'       => $data['blood_group'] ?? $req->targetPerson->blood_group,
                        'disability_status' => $data['disability_status'] ?? $req->targetPerson->disability_status,
                        'mother_name'       => $data['mother_name'] ?? $req->targetPerson->mother_name,
                        'birth_place'       => $data['birth_place'] ?? $req->targetPerson->birth_place,
                        'marital_status'    => $data['marital_status'] ?? $req->targetPerson->marital_status,
                        'occupation'        => $data['occupation'] ?? $req->targetPerson->occupation,
                    ]);
                }

                return response()->json([
                    'message'  => 'Resident request updated successfully',
                    'resident' => $req,
                ]);
            }

            // 2. If PropertyMembership
            $membership = is_numeric($id) ? \App\Models\PropertyMembership::find((int) $id) : null;
            if ($membership && $membership->person) {
                $membership->person->update([
                    'first_name'         => $data['first_name'] ?? $membership->person->first_name,
                    'middle_name'        => $data['father_name'] ?? $membership->person->middle_name,
                    'last_name'          => $data['grandfather_name'] ?? $membership->person->last_name,
                    'gender'             => $data['gender'] ?? $membership->person->gender,
                    'date_of_birth'      => $data['date_of_birth'] ?? $membership->person->date_of_birth,
                    'phone'              => $data['phone_number'] ?? $data['phone'] ?? $membership->person->phone,
                    'marital_status'     => $data['marital_status'] ?? $membership->person->marital_status,
                    'occupation'         => $data['occupation'] ?? $membership->person->occupation,
                    'nationality'        => $data['nationality'] ?? $membership->person->nationality,
                    'blood_group'        => $data['blood_group'] ?? $membership->person->blood_group,
                    'disability_status'  => $data['disability_status'] ?? $membership->person->disability_status,
                    'mother_name'        => $data['mother_name'] ?? $membership->person->mother_name,
                    'birth_place'        => $data['birth_place'] ?? $membership->person->birth_place,
                ]);

                return response()->json([
                    'message'  => 'Resident profile updated successfully',
                    'resident' => $membership->load('person', 'property'),
                ]);
            }

            // 3. If ResidentRequest by numeric ID
            if (is_numeric($id)) {
                $reqNum = \App\Models\ResidentRequest::find((int) $id);
                if ($reqNum) {
                    $currentData = is_array($reqNum->request_data) ? $reqNum->request_data : [];
                    $merged = array_merge($currentData, $data);
                    $reqNum->update(['request_data' => $merged]);

                    if ($reqNum->targetPerson) {
                        $reqNum->targetPerson->update([
                            'first_name'        => $data['first_name'] ?? $reqNum->targetPerson->first_name,
                            'middle_name'       => $data['father_name'] ?? $reqNum->targetPerson->middle_name,
                            'last_name'         => $data['grandfather_name'] ?? $reqNum->targetPerson->last_name,
                            'phone'             => $data['phone_number'] ?? $data['phone'] ?? $reqNum->targetPerson->phone,
                            'gender'            => $data['gender'] ?? $reqNum->targetPerson->gender,
                            'date_of_birth'     => $data['date_of_birth'] ?? $reqNum->targetPerson->date_of_birth,
                            'blood_group'       => $data['blood_group'] ?? $reqNum->targetPerson->blood_group,
                            'disability_status' => $data['disability_status'] ?? $reqNum->targetPerson->disability_status,
                            'mother_name'       => $data['mother_name'] ?? $reqNum->targetPerson->mother_name,
                            'birth_place'       => $data['birth_place'] ?? $reqNum->targetPerson->birth_place,
                            'marital_status'    => $data['marital_status'] ?? $reqNum->targetPerson->marital_status,
                            'occupation'        => $data['occupation'] ?? $reqNum->targetPerson->occupation,
                        ]);
                    }

                    return response()->json([
                        'message'  => 'Resident request updated successfully',
                        'resident' => $reqNum,
                    ]);
                }
            }

            // 4. Fallback: Legacy Resident
            $resident = is_numeric($id) ? Resident::find((int) $id) : null;
            if ($resident) {
                $resident->update($data);
                if ($resident->person) {
                    $resident->person->update([
                        'first_name'        => $data['first_name'] ?? $resident->person->first_name,
                        'middle_name'       => $data['father_name'] ?? $resident->person->middle_name,
                        'last_name'         => $data['grandfather_name'] ?? $resident->person->last_name,
                        'gender'            => $data['gender'] ?? $resident->person->gender,
                        'date_of_birth'     => $data['date_of_birth'] ?? $resident->person->date_of_birth,
                        'phone'             => $data['phone_number'] ?? $resident->person->phone,
                        'blood_group'       => $data['blood_group'] ?? $resident->person->blood_group,
                        'disability_status' => $data['disability_status'] ?? $resident->person->disability_status,
                        'mother_name'       => $data['mother_name'] ?? $resident->person->mother_name,
                        'birth_place'       => $data['birth_place'] ?? $resident->person->birth_place,
                    ]);
                }

                return response()->json([
                    'message'  => 'Resident profile updated',
                    'resident' => $resident->fresh(['property', 'registeredBy', 'person']),
                ]);
            }

            return response()->json(['message' => 'Record not found'], 404);
        });
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string|int $id): JsonResponse
    {
        return DB::transaction(function () use ($id) {
            // 1. If ResidentRequest
            if (is_string($id) && str_starts_with($id, 'req-')) {
                $reqId = (int) substr($id, 4);
                $req = \App\Models\ResidentRequest::find($reqId);
                if ($req) {
                    $req->delete();
                    return response()->json(['message' => 'Pending resident request cancelled']);
                }
            }

            // 2. Try to find as a PropertyMembership first (Sprint 6.8 canonical path)
            $membership = \App\Models\PropertyMembership::find((int) $id);

            if ($membership) {
                // Soft-end the membership (mark ended, revoke linked digital identity)
                $membership->update([
                    'status'   => 'ended',
                    'ended_at' => now(),
                ]);

                // Revoke the digital identity tied to this membership if one exists
                if ($membership->person_id) {
                    \App\Models\DigitalIdentity::where('person_id', $membership->person_id)
                        ->where('property_membership_id', $membership->id)
                        ->update(['status' => 'revoked']);
                }

                return response()->json([
                    'message' => 'Membership ended and Digital ID revoked',
                ]);
            }

            // 3. Fallback: legacy Resident record
            $resident = Resident::find((int) $id);
            if (!$resident) {
                return response()->json(['message' => 'Record not found'], 404);
            }

            if ($resident->person) {
                DigitalIdentity::where('person_id', $resident->person->id)
                    ->update(['status' => 'revoked']);
            }
            $resident->delete();

            return response()->json([
                'message' => 'Resident record removed and Digital ID revoked',
            ]);
        });
    }
}
