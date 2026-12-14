<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\Person;
use App\Models\DigitalIdentity;
use App\Models\ResidentRequest;
use App\Services\PropertyMembershipApprovalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Services\QrCodeService;

class VerificationController extends Controller
{
    protected PropertyMembershipApprovalService $membershipApprovalService;
    protected QrCodeService $qrCodeService;

    public function __construct(
        PropertyMembershipApprovalService $membershipApprovalService,
        QrCodeService $qrCodeService
    ) {
        $this->membershipApprovalService = $membershipApprovalService;
        $this->qrCodeService = $qrCodeService;
    }

    /**
     * Fetch the crosscheck queue.
     * Returns both pending/draft properties awaiting verification AND verified properties (underneath).
     */
    public function getCrosscheckPending(): JsonResponse
    {
        // 1. Properties in draft or pending status awaiting verification with residency ledger enabled
        $pendingProperties = Property::whereIn('status', ['draft', 'pending', 'submitted'])
            ->whereHas('propertyType', function ($query) {
                $query->where('generates_residency_ledger', true);
            })
            ->with(['propertyType', 'residentRequests', 'draftOwners', 'verifiedBy'])
            ->orderBy('id', 'desc')
            ->get()
            ->map(function ($p) {
                $p->is_verified = false;
                $p->verification_state = 'pending';
                return $p;
            });

        // 2. Verified properties (already approved/active)
        $verifiedProperties = Property::where('status', 'active')
            ->whereHas('propertyType', function ($query) {
                $query->where('generates_residency_ledger', true);
            })
            ->with([
                'propertyType',
                'residentRequests',
                'draftOwners',
                'verifiedBy',
                'primaryMembershipFk.person',
                'primaryMembership.person',
                'propertyOwnerships.person',
                'residencyRecords.person'
            ])
            ->orderBy('verified_at', 'desc')
            ->orderBy('updated_at', 'desc')
            ->get()
            ->map(function ($p) {
                $p->is_verified = true;
                $p->verification_state = 'verified';
                return $p;
            });

        // Combined: Pending/Draft first (latest first), then Verified underneath (latest first)
        $allProperties = $pendingProperties->concat($verifiedProperties);

        // 3. Independent submitted resident requests (from Resident ID Office)
        $allRequests = ResidentRequest::where('status', 'submitted')
            ->where(function ($query) {
                $query->whereNull('request_data->is_property_draft')
                      ->orWhere('request_data->is_property_draft', '!=', true);
            })
            ->with(['property'])
            ->get();

        return response()->json([
            'properties' => $allProperties,
            'pending_count' => $pendingProperties->count(),
            'verified_count' => $verifiedProperties->count(),
            'resident_requests' => $allRequests,
        ], 200, [], JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /**
     * Approve the crosscheck.
     * This will approve the resident request (generating the ID),
     * link it to the property, and activate the property.
     */
    public function crosscheckApprove(Request $request, Property $property): JsonResponse
    {
        $validated = $request->validate([
            'resident_request_id' => 'nullable|exists:resident_requests,id',
            'comments' => 'nullable|string'
        ]);

        $residentRequestId = $validated['resident_request_id'] ?? null;
        $residentRequest = null;

        if ($residentRequestId) {
            $residentRequest = ResidentRequest::find($residentRequestId);
        }

        if (!$residentRequest) {
            // Find submitted request linked to property
            $residentRequest = ResidentRequest::where('property_id', $property->id)
                ->where('status', 'submitted')
                ->latest()
                ->first();
        }

        if (!$residentRequest && $property->draftOwners()->exists()) {
            // Convert draft owner entry into a submitted request for approval pipeline
            $draftOwner = $property->draftOwners()->first();
            $residentRequest = ResidentRequest::create([
                'property_id' => $property->id,
                'request_type' => 'add_owner',
                'status' => 'submitted',
                'requested_by' => $draftOwner->submitted_by ?? auth()->id(),
                'request_data' => $draftOwner->owner_data,
            ]);
        }

        if (!$residentRequest) {
            return response()->json([
                'message' => 'No active owner or stakeholder registration request found for this property.'
            ], 422);
        }

        $statusVal = is_object($property->status) ? $property->status->value : $property->status;
        if (!in_array($statusVal, ['draft', 'pending', 'submitted'])) {
            return response()->json(['message' => 'Property is not in a pending verification status.'], 422);
        }

        try {
            $generatedPin = null;
            $portalUsername = null;
            $digitalIdentityId = null;

            DB::transaction(function () use ($property, $residentRequest, $validated, &$generatedPin, &$portalUsername, &$digitalIdentityId) {
                // 1. Approve via new PropertyMembershipApprovalService (single source of truth).
                $result = $this->membershipApprovalService->approve($residentRequest);

                // 2. Read credentials from result (set by approval service)
                $generatedPin   = $result['portal_pin'] ?? null;
                $portalUsername = $result['portal_username'] ?? $property->full_code;
                $digitalIdentityId = $result['digital_identity']?->id;

                // 3. Activate the property after refreshing model state from approval service
                $property->refresh();
                $property->update(['status' => 'active']);

                // 4. Store review comments
                $residentRequest->update([
                    'review_notes' => $validated['comments'] ?? 'Approved via Crosscheck Dashboard',
                ]);
            });

            return response()->json([
                'message' => 'Property ownership verified and Cadastre record activated successfully.',
                'property' => $property->fresh(),
                'credentials' => [
                    'username' => $portalUsername,
                    'pin' => $generatedPin
                ],
                'digital_identity_id' => $digitalIdentityId,
            ], 200, [], JSON_INVALID_UTF8_SUBSTITUTE);
        } catch (\Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Reject the crosscheck / Return for Amendment.
     */
    public function crosscheckReject(Request $request, Property $property): JsonResponse
    {
        $validated = $request->validate([
            'resident_request_id' => 'nullable|exists:resident_requests,id',
            'rejection_reason' => 'required|string|max:1000',
        ]);

        DB::transaction(function () use ($property, $validated) {
            if (!empty($validated['resident_request_id'])) {
                $residentRequest = ResidentRequest::find($validated['resident_request_id']);
                if ($residentRequest) {
                    $residentRequest->update([
                        'status' => 'rejected',
                        'rejection_reason' => $validated['rejection_reason'],
                        'reviewed_at' => now(),
                    ]);
                }
            }
            
            $property->update([
                'remarks' => 'Verification rejected: ' . $validated['rejection_reason'],
            ]);
        });

        return response()->json([
            'message' => 'Verification rejected and recorded successfully.',
            'property' => $property->fresh(),
        ]);
    }

    /**
     * Get full detail of a single draft property for verification.
     * Returns the property with its owner registration data (from property draft)
     * and all resident requests linked to this property.
     */
    public function getPropertyDetail(Property $property): JsonResponse
    {
        // Load property with all relationships
        $property->load([
            'propertyType.category',
            'draftOwners',
            'verifiedBy',
            'primaryMembershipFk.person.digitalIdentity',
            'primaryMembership.person.digitalIdentity',
            'propertyOwnerships.person.digitalIdentity',
            'residencyRecords.person.digitalIdentity',
        ]);

        // Fetch resident requests linked to THIS property (submitted or approved)
        $draftCode = 'APP-' . str_pad($property->id, 6, '0', STR_PAD_LEFT);
        $residentRequests = ResidentRequest::where('request_type', 'add_owner')
            ->whereIn('status', ['submitted', 'approved', 'verified'])
            ->where(function ($q) use ($property, $draftCode) {
                $q->where('property_id', $property->id)
                  ->orWhereRaw("LOWER(JSON_UNQUOTE(JSON_EXTRACT(request_data, '$.draft_application_code'))) = ?",
                      [strtolower($draftCode)])
                  ->orWhereRaw("LOWER(JSON_UNQUOTE(JSON_EXTRACT(request_data, '$.draft_application_code'))) = ?",
                      [strtolower($property->full_code ?? '')]);
            })
            ->latest()
            ->get();

        // ── Look up linked master resident profile for Intra-City (Scenario 2) residents ──
        $linkedProfile = null;
        $attachedId = null;

        foreach ($property->draftOwners as $d) {
            if (!empty($d->owner_data['attached_resident_id'])) {
                $attachedId = trim($d->owner_data['attached_resident_id']);
                break;
            }
        }

        if (!$attachedId) {
            foreach ($residentRequests as $r) {
                if (!empty($r->request_data['attached_resident_id'])) {
                    $attachedId = trim($r->request_data['attached_resident_id']);
                    break;
                }
            }
        }

        if ($attachedId) {
            $identity = \App\Models\DigitalIdentity::whereRaw('UPPER(resident_id_number) = UPPER(?)', [$attachedId])
                ->with(['person', 'residencyRecord.property.draftOwners', 'residencyRecord.property.residentRequests'])
                ->first();

            if ($identity && $identity->person) {
                $person = $identity->person;
                $primaryProp = $identity->residencyRecord->property ?? null;
                $primaryDraftData = $primaryProp?->draftOwners?->first()?->owner_data ?? [];
                $primaryReqData = $primaryProp?->residentRequests?->where('status', 'approved')->first()?->request_data ?? [];
                $mergedMasterData = array_merge($primaryDraftData, $primaryReqData);

                $linkedProfile = [
                    'resident_id_number' => $identity->resident_id_number,
                    'person_id' => $person->id,
                    'first_name' => $person->first_name,
                    'middle_name' => $person->middle_name,
                    'last_name' => $person->last_name,
                    'fayda_fin' => $person->fayda_fin,
                    'phone' => $person->phone,
                    'photo_path' => $person->photo_path ?: ($mergedMasterData['photo_path'] ?? null),
                    'id_card_path' => $mergedMasterData['id_card_path'] ?? null,
                    'title_deed_path' => $mergedMasterData['title_deed_path'] ?? null,
                    'marital_status_path' => $mergedMasterData['marital_status_path'] ?? $mergedMasterData['marital_proof_path'] ?? null,
                    'sales_contract_path' => $mergedMasterData['sales_contract_path'] ?? $mergedMasterData['acquisition_method_path'] ?? null,
                    'primary_property_code' => $primaryProp?->full_code,
                    'primary_property_id' => $primaryProp?->id,
                    'has_primary_domicile' => true,
                ];
            }
        }

        // ── Fallback: Look up by Fayda National ID (FIN) ─────────────────────
        if (!$linkedProfile) {
            $ownerFayda = null;
            foreach ($property->draftOwners as $d) {
                if (!empty($d->owner_data['fayda_fin'])) {
                    $ownerFayda = trim($d->owner_data['fayda_fin']);
                    break;
                }
            }
            if (!$ownerFayda) {
                foreach ($residentRequests as $r) {
                    if (!empty($r->request_data['fayda_fin'])) {
                        $ownerFayda = trim($r->request_data['fayda_fin']);
                        break;
                    }
                }
            }

            if ($ownerFayda) {
                $person = Person::with([
                    'digitalIdentity',
                    'residencyRecords.property',
                    'ownerships.property'
                ])->where('fayda_fin', $ownerFayda)->first();

                if ($person) {
                    $primaryProp = $person->residencyRecords->where('is_primary', true)->first()?->property
                        ?? $person->ownerships->where('is_primary', true)->first()?->property
                        ?? $person->ownerships->first()?->property;

                    // Ensure this property being verified isn't counted as its own prior primary home
                    if ($primaryProp && $primaryProp->id !== $property->id) {
                        $primaryDraftData = $primaryProp->draftOwners?->first()?->owner_data ?? [];
                        $primaryReqData = $primaryProp->residentRequests?->where('status', 'approved')->first()?->request_data ?? [];
                        $mergedMasterData = array_merge($primaryDraftData, $primaryReqData);

                        $linkedProfile = [
                            'resident_id_number' => $person->digitalIdentity?->resident_id_number,
                            'person_id' => $person->id,
                            'first_name' => $person->first_name,
                            'middle_name' => $person->middle_name,
                            'last_name' => $person->last_name,
                            'fayda_fin' => $person->fayda_fin,
                            'phone' => $person->phone,
                            'photo_path' => $person->photo_path ?: ($mergedMasterData['photo_path'] ?? null),
                            'id_card_path' => $mergedMasterData['id_card_path'] ?? null,
                            'title_deed_path' => $mergedMasterData['title_deed_path'] ?? null,
                            'marital_status_path' => $mergedMasterData['marital_status_path'] ?? null,
                            'sales_contract_path' => $mergedMasterData['sales_contract_path'] ?? null,
                            'primary_property_code' => $primaryProp->full_code,
                            'primary_property_id' => $primaryProp->id,
                            'has_primary_domicile' => true,
                        ];
                    }
                }
            }
        }

        return response()->json([
            'property' => $property,
            'draft_owners' => $property->draftOwners,
            'resident_requests' => $residentRequests,
            'linked_resident_profile' => $linkedProfile,
        ], 200, [], JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /**
     * Fetch institutional properties queue (educational, commercial, etc. in 'draft' status).
     */
    public function getInstitutionalPending(): JsonResponse
    {
        // Fetch institutional properties (types where generates_residency_ledger is false) with pending status
        $properties = Property::where('status', 'pending')
            ->whereHas('propertyType', function ($query) {
                $query->where('generates_residency_ledger', false);
            })
            ->with([
                'propertyType.category',
                'residentRequests' => function ($q) {
                    // Fetch ALL submitted resident requests for this property
                    // (principal/manager data submitted during property registration)
                    $q->where('status', 'submitted');
                },
            ])
            ->get();

        $linkService = app(\App\Services\LinkResidentialInstitutionService::class);

        $properties->each(function ($property) use ($linkService) {
            $req = $property->residentRequests->first();
            if ($req) {
                $data = $req->request_data ?? [];
                $isLocalRaw = $data['is_local_resident'] ?? false;
                $isLocal = $isLocalRaw === 'yes' || $isLocalRaw === true || $isLocalRaw === 'true' || $isLocalRaw === 1;

                if ($isLocal && !empty(trim($data['attached_resident_id'] ?? ''))) {
                    $identity = $linkService->link($req);
                    if ($identity) {
                        $identity->load(['person', 'residencyRecord.property', 'residencyRecord.unit']);
                        $req->setRelation('linked_residential_identity', $identity);
                    }
                }
            }
        });

        return response()->json([
            'properties' => $properties,
        ], 200, [], JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /**
     * Approve institutional property (educational, commercial, government, healthcare, etc.)
     *
     * Sprint 6.5A/D — Replaced old manual implementation with PropertyMembershipApprovalService.
     *
     * Key differences from residential:
     * - NO ResidencyRecord created (school ≠ residence)
     * - NO HouseholdMember created
     * - NO PropertyOwnership created (principal/manager does not own the property)
     * - membership_type derived from designation field, not hardcoded 'owner'
     * - residential_membership_id linked if principal is a local resident
     *
     * Designation → membership_type mapping (Sprint 6.5D):
     *   Principal            → principal
     *   Vice Principal       → vice_principal
     *   Administrative Director → administrator
     *   Legal Representative → administrator
     *   Registrar            → administrator
     *   Manager              → manager
     *   Operator             → operator
     *   Director             → director
     *   Office Head          → office_head
     *   Head Doctor          → head_doctor
     *   (default)            → principal
     */
    public function crosscheckInstitutionalApprove(Request $request, Property $property): JsonResponse
    {
        if ($property->status->value !== 'pending') {
            return response()->json(['message' => 'Property is not in pending status.'], 422);
        }

        $validated = $request->validate(['comments' => 'nullable|string']);

        // Find the submitted principal/owner request for this property
        // BUG 9 fix: use latest() so a retried registration picks the most recent request,
        // not the oldest failed one
        $residentRequest = ResidentRequest::where('property_id', $property->id)
            ->where('status', 'submitted')
            ->latest()
            ->first();

        if (!$residentRequest) {
            return response()->json([
                'message' => 'No active principal registration request found for this property.'
            ], 422);
        }

        // Sprint 6.5D: Derive canonical membership_type from designation field
        $data        = $residentRequest->request_data ?? [];
        $designation = $data['designation'] ?? 'Principal';

        $membershipType = $this->designationToMembershipType($designation, $property);

        // Inject canonical membership_type into the request so the approval service uses it
        $residentRequest->membership_type = $membershipType;

        // Sprint 6.5A: Check local resident linkage (keep the validation from old flow)
        $isLocalRaw = $data['is_local_resident'] ?? false;
        $isLocal    = $isLocalRaw === 'yes' || $isLocalRaw === true || $isLocalRaw === 'true';
        $attachedId = $data['attached_resident_id'] ?? null;

        if ($isLocal && $attachedId) {
            // Try to link — but don't block if not found (commuters are valid)
            $linkService = app(\App\Services\LinkResidentialInstitutionService::class);
            $linked      = $linkService->link($residentRequest);

            if ($isLocal && !$linked) {
                return response()->json([
                    'message' => 'Unable to locate a matching residential Digital ID. Verify before approving.'
                ], 422);
            }
        }

        try {
            $result = DB::transaction(function () use ($property, $residentRequest, $validated) {
                // Sprint 6.5A: Use canonical approval service — same as residential path
                // PropertyMembershipApprovalService::approvePrimary() will:
                //   - createOrLinkPerson()
                //   - createPrimaryMembership(membership_type=principal/manager/etc.)
                //   - NO ownership (membershipType != 'owner')
                //   - NO residency/household (categoryCode != 'residential')
                //   - issue DigitalIdentity with correct type code (ET-ED-2026-PR, etc.)
                //   - generate portal credentials
                $result = $this->membershipApprovalService->approve($residentRequest);

                // Activate property
                $property->update(['status' => 'active']);

                $residentRequest->update([
                    'review_notes' => $validated['comments'] ?? 'Approved via Institutional Verification Dashboard',
                ]);

                return $result;
            });

            return response()->json([
                'message'            => 'Institutional property verified and activated successfully.',
                'property'           => $property->fresh(),
                'membership_type'    => $membershipType,
                'credentials'        => [
                    'username' => $result['portal_username'] ?? $property->full_code,
                    'pin'      => $result['portal_pin'] ?? null,
                ],
                'digital_identity_id'=> $result['digital_identity']?->id,
                'digital_id_number'  => $result['digital_identity']?->resident_id_number,
            ]);

        } catch (\App\Exceptions\BusinessRuleException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (\Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Sprint 6.5D — Map institutional designation string to canonical membership_type.
     *
     * Falls back to category-appropriate default if designation doesn't match.
     * This ensures the correct digital ID type code is generated:
     *   principal   → ET-ED-2026-PR-000001
     *   manager     → ET-CM-2026-MG-000001
     *   office_head → ET-GV-2026-OH-000001
     *   head_doctor → ET-HC-2026-HD-000001
     */
    private function designationToMembershipType(string $designation, Property $property): string
    {
        $categoryCode = $property->propertyType?->category?->code ?? 'educational';

        $map = [
            'Principal'              => 'principal',
            'Vice Principal'         => 'principal',     // maps to same DB type
            'Registrar'              => 'administrator',
            'Administrative Director'=> 'administrator',
            'Legal Representative'   => 'administrator',
            'Director'               => 'director',
            'Manager'                => 'manager',
            'Operator'               => 'operator',
            'Head of Office'         => 'office_head',
            'Office Head'            => 'office_head',
            'Head Doctor'            => 'head_doctor',
            'Medical Director'       => 'head_doctor',
            'Chief Doctor'           => 'head_doctor',
            'Administrator'          => 'administrator',
        ];

        // Try exact match first, then case-insensitive partial match
        if (isset($map[$designation])) {
            return $map[$designation];
        }

        foreach ($map as $key => $type) {
            if (stripos($designation, $key) !== false || stripos($key, $designation) !== false) {
                return $type;
            }
        }

        // Category-appropriate default when designation doesn't match anything
        return match($categoryCode) {
            'educational'    => 'principal',
            'commercial'     => 'manager',
            'government'     => 'office_head',
            'healthcare'     => 'head_doctor',
            'religious'      => 'administrator',
            'industrial'     => 'manager',
            'agricultural'   => 'manager',
            'infrastructure' => 'operator',
            default          => 'principal',
        };
    }
}
