<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Person;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PersonController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Person::with(['digitalIdentity:id,person_id,resident_id_number,digital_id_type,status']);

        if ($request->has('search') && $request->get('search')) {
            $search = trim($request->get('search'));
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('middle_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('kebele_id_number', 'like', "%{$search}%")
                  ->orWhere('fayda_fin', 'like', "%{$search}%")
                  ->orWhereHas('digitalIdentity', function ($dq) use ($search) {
                      $dq->where('resident_id_number', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->has('person_type') && $request->get('person_type')) {
            $query->where('person_type', $request->get('person_type'));
        }

        // Newest first so recently approved persons appear at top of list
        $query->orderByDesc('id');

        $paginated = $query->paginate(15);

        return response()->json([
            'data'         => $paginated->items(),
            'current_page' => $paginated->currentPage(),
            'last_page'    => $paginated->lastPage(),
            'total'        => $paginated->total(),
            'per_page'     => $paginated->perPage(),
        ]);
    }



    /**
     * GET /api/admin/persons/lookup-by-resident-id?resident_id=ET-RS-2026-OW-000029
     * Backend-driven resident lookup: searches DigitalIdentity, Fayda FIN, or Person ID,
     * extracts demographic data and resolves actual primary residential jurisdiction!
     */
    public function lookupByResidentId(Request $request): JsonResponse
    {
        $residentId = trim($request->input('resident_id', ''));
        if (empty($residentId)) {
            return response()->json(['message' => 'resident_id parameter is required'], 422);
        }

        // Search DigitalIdentity table first (e.g. resident_id_number = 'ET-RS-2026-OW-000029')
        $digitalIdentity = \App\Models\DigitalIdentity::with([
            'person.residencyRecords.property.propertyTypeDefinition',
            'person.ownerships.property.propertyTypeDefinition',
        ])
            ->where('resident_id_number', $residentId)
            ->orWhere('id', intval($residentId))
            ->first();

        $person = null;
        if ($digitalIdentity && $digitalIdentity->person) {
            $person = $digitalIdentity->person;
        } else {
            // Search Person by fayda_fin, kebele_id_number, or ID
            $person = Person::with([
                'residencyRecords.property.propertyTypeDefinition',
                'ownerships.property.propertyTypeDefinition',
                'digitalIdentity'
            ])
                ->where('id', intval($residentId))
                ->orWhere('fayda_fin', $residentId)
                ->orWhere('kebele_id_number', $residentId)
                ->first();
        }

        if (!$person) {
            return response()->json([
                'message' => "No registered citizen found matching ID \"{$residentId}\"",
            ], 404);
        }

        // Determine actual primary residential jurisdiction from person's primary residency record or profile
        $primaryResidency = $person->residencyRecords->where('is_primary', true)->first()
            ?? $person->residencyRecords->first();

        $primaryKebele = 'Gelan Kebele 02 (Primary Home)';
        if ($primaryResidency && $primaryResidency->property) {
            $name = $primaryResidency->property->jurisdiction_snapshot['parent_name_at_registration']
                ?? ($primaryResidency->property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null);
            if ($name) {
                $primaryKebele = $name . ' (Primary Home)';
            } elseif (!empty($person->kebele_id_number)) {
                $primaryKebele = $person->kebele_id_number;
            }
        } elseif (!empty($person->kebele_id_number)) {
            $primaryKebele = $person->kebele_id_number;
        }

        // Resolve all existing properties registered to this citizen in the city
        $existingProperties = collect();
        if ($person->ownerships) {
            foreach ($person->ownerships as $ownership) {
                if ($ownership->property) {
                    $isPrimary = (bool) $ownership->is_primary || ($primaryResidency && $ownership->property_id == $primaryResidency->property_id);
                    $existingProperties->push([
                        'id'                  => $ownership->property_id,
                        'code'                => $ownership->property->full_code,
                        'property_type'       => $ownership->property->propertyTypeDefinition?->name ?? 'Residential House',
                        'is_primary_domicile' => $isPrimary,
                        'address'             => trim(($ownership->property->jurisdiction_snapshot['parent_name_at_registration'] ?? ($ownership->property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? '')) . ' ' . ($ownership->property->full_code ?? '')),
                        'share'               => $ownership->ownership_share ?? 1.0,
                    ]);
                }
            }
        }
        if ($person->residencyRecords) {
            foreach ($person->residencyRecords as $rr) {
                if ($rr->property && !$existingProperties->contains('id', $rr->property_id)) {
                    $existingProperties->push([
                        'id'                  => $rr->property_id,
                        'code'                => $rr->property->full_code,
                        'property_type'       => $rr->property->propertyTypeDefinition?->name ?? 'Residential House',
                        'is_primary_domicile' => (bool) $rr->is_primary,
                        'address'             => trim(($rr->property->jurisdiction_snapshot['parent_name_at_registration'] ?? ($rr->property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? '')) . ' ' . ($rr->property->full_code ?? '')),
                        'share'               => 1.0,
                    ]);
                }
            }
        }

        $primaryProp = $existingProperties->firstWhere('is_primary_domicile', true);
        $isCommuter = (bool) ($person->is_commuter ?? false);
        $hasPrimaryDomicile = !empty($primaryProp) && !$isCommuter;

        return response()->json([
            'status' => 'SUCCESS',
            'message' => 'Citizen profile and property holdings retrieved successfully',
            'data' => [
                'id' => $person->id,
                'digital_id' => $person->digitalIdentity?->resident_id_number ?? null,
                'first_name' => $person->first_name,
                'middle_name' => $person->father_name ?? $person->middle_name ?? '',
                'last_name' => $person->grand_father_name ?? $person->last_name ?? '',
                'gender' => $person->gender ?? 'male',
                'date_of_birth' => $person->date_of_birth ? (is_string($person->date_of_birth) ? $person->date_of_birth : $person->date_of_birth->format('Y-m-d')) : '',
                'phone' => $person->phone ?? $person->phone_number ?? '',
                'fayda_fin' => $person->fayda_fin ?? '',
                'mother_name' => $person->mother_name ?? $person->mothers_name ?? '',
                'place_of_birth' => $person->place_of_birth ?? $person->birth_place ?? '',
                'marital_status' => $person->marital_status ?? 'single',
                'nationality' => $person->nationality ?? 'Ethiopian',
                'occupation' => $person->occupation ?? '',
                'blood_group' => $person->blood_group ?? '',
                'disability_status' => $person->disability_status ?? 'none',
                'photo_path' => $person->photo_path ?? '',
                'photo_url' => $person->photo_url ?? ($person->photo_path ? asset('storage/' . $person->photo_path) : ''),
                'emergency_contact_name' => $person->emergency_contact_name ?? '',
                'emergency_contact_phone' => $person->emergency_contact_phone ?? '',
                'emergency_contact_relationship' => $person->emergency_contact_relationship ?? '',
                'education_level' => $person->education_level ?? '',
                'actual_primary_jurisdiction' => $primaryKebele,
                'is_local_resident' => !$isCommuter,
                'is_commuter' => $isCommuter,
                'commuter_origin_city' => $person->commuter_origin_city,
                'has_primary_domicile' => $hasPrimaryDomicile,
                'primary_domicile_property' => $primaryProp,
                'existing_properties' => $existingProperties->values()->toArray(),
                'residency_scenario' => $hasPrimaryDomicile ? 'intra_city_resident' : ($isCommuter ? 'external_commuter' : 'on_site_resident'),
            ],
        ]);
    }

    public function show(Person $person): JsonResponse
    {
        return response()->json([
            'data' => $person->load(['residencyRecords.property', 'ownerships.property', 'digitalIdentity'])
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'middle_name' => 'nullable|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'gender' => 'required|in:male,female',
            'date_of_birth' => 'nullable|date',
            'phone' => 'nullable|string|max:20',
            'nationality' => 'sometimes|string|max:50',
            'kebele_id_number' => 'nullable|string|max:100',
        ]);

        $validated['registered_by'] = auth()->id();
        $person = Person::create($validated);

        return response()->json([
            'message' => 'Person record created successfully',
            'data' => $person
        ], 201);
    }

    public function update(Request $request, Person $person): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => 'sometimes|string|max:100',
            'middle_name' => 'nullable|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'gender' => 'sometimes|in:male,female',
            'date_of_birth' => 'nullable|date',
            'phone' => 'nullable|string|max:20',
            'nationality' => 'sometimes|string|max:50',
            'kebele_id_number' => 'nullable|string|max:100',
            'status' => 'sometimes|in:active,deceased,missing',
        ]);

        $person->update($validated);

        return response()->json([
            'message' => 'Person record updated successfully',
            'data' => $person
        ]);
    }

    public function profile(Person $person): JsonResponse
    {
        $cacheKey = "person_profile_{$person->id}_" . ($person->updated_at?->timestamp ?? time());

        $data = \Illuminate\Support\Facades\Cache::remember($cacheKey, 60, function () use ($person) {
            $person->load([
                'currentResidencyRecord.property.jurisdiction.parent.parent',
                'properties.jurisdiction.parent.parent',
                'residencyRecords.property.jurisdiction.parent.parent',
            ]);
            return new \App\Http\Resources\PersonProfileResource($person);
        });

        return response()->json(['data' => $data]);
    }
}
