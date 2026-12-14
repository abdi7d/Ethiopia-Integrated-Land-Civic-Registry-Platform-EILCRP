<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Http\Resources\DigitalIdResource;
use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Services\DigitalIdentityService;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Contracts\View\View as ViewContract;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

class DigitalIdentityController extends Controller
{
    use ApiResponse;

    public function __construct(
        protected DigitalIdentityService $identityService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = DigitalIdentity::with(['person.activeResidency.property', 'person.activeResidency.unit']);

        if ($request->has('status') && $request->input('status') !== '') {
            $query->where('status', $request->input('status'));
        }

        if ($request->has('type') && $request->input('type') !== '') {
            $query->where('digital_id_type', $request->input('type'));
        }

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('resident_id_number', 'like', "%{$search}%")
                  ->orWhereHas('person', function ($pq) use ($search) {
                      $pq->where('first_name', 'like', "%{$search}%")
                         ->orWhere('middle_name', 'like', "%{$search}%")
                         ->orWhere('last_name', 'like', "%{$search}%");
                  });
            });
        }

        $paginated = $query->latest()->paginate(20);

        return response()->json([
            'data'         => DigitalIdResource::collection($paginated->items()),
            'current_page' => $paginated->currentPage(),
            'last_page'    => $paginated->lastPage(),
            'total'        => $paginated->total(),
            'per_page'     => $paginated->perPage(),
        ]);
    }

    public function listResidential(): JsonResponse
    {
        $identities = DigitalIdentity::where('digital_id_type', 'owner_residential')
            ->with(['person'])
            ->paginate(15);
        return $this->sendPaginated($identities, DigitalIdResource::collection($identities->items()));
    }

    public function listInstitutional(): JsonResponse
    {
        $identities = DigitalIdentity::where('digital_id_type', 'owner_institutional')
            ->with(['person'])
            ->paginate(15);
        return $this->sendPaginated($identities, DigitalIdResource::collection($identities->items()));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'person_id' => 'required|exists:persons,id',
        ]);

        try {
            $person   = Person::findOrFail($validated['person_id']);
            $identity = $this->identityService->issue($person);

            return response()->json([
                'message' => 'Digital Identity issued successfully',
                'data'    => new DigitalIdResource($identity),
            ], 201);
        } catch (\Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function revoke(DigitalIdentity $digitalIdentity): JsonResponse
    {
        $digitalIdentity->update(['status' => 'revoked']);

        return response()->json([
            'message' => 'Digital Identity revoked successfully',
            'data'    => $digitalIdentity,
        ]);
    }

    public function lookup(string $residentIdNumber): JsonResponse
    {
        $identity = DigitalIdentity::with('person')
            ->where('resident_id_number', $residentIdNumber)
            ->first();

        if (! $identity) {
            return response()->json(['message' => 'No active Digital Identity found with this number.'], 404);
        }

        return response()->json([
            'valid'               => true,
            'resident_id_number'  => $identity->resident_id_number,
            'person'              => $identity->person,
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $identity = DigitalIdentity::with(['person'])->findOrFail($id);
        return response()->json(new DigitalIdResource($identity));
    }

    /**
     * Get Digital ID preview data for rendering.
     * GET /admin/digital-identities/{id}/preview
     */
    public function preview(DigitalIdentity $digitalIdentity): JsonResponse
    {
        $digitalIdentity->load([
            'person',
            'residencyRecord.property.propertyType.category',
        ]);

        $jurisdictionName = $digitalIdentity->residencyRecord?->property?->jurisdiction_snapshot['parent_name_at_registration']
            ?? ($digitalIdentity->residencyRecord?->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? 'Unknown');
        $issuedDate       = $digitalIdentity->issued_at?->format('d/m/Y') ?? '—';
        $expiryDate       = $digitalIdentity->expires_at?->format('d/m/Y') ?? '—';
        $qrImageUrl       = $this->storageUrl($digitalIdentity->qr_image_path);

        return response()->json([
            'id'                 => $digitalIdentity->id,
            'resident_id_number' => $digitalIdentity->resident_id_number ?? '—',
            'template_code'      => $digitalIdentity->template_code ?? '—',
            'qr_image_url'       => $qrImageUrl,
            'issued_at'          => $issuedDate,
            'expires_at'         => $expiryDate,
            'jurisdiction_name'  => $jurisdictionName,
            'person'             => $this->formatPerson($digitalIdentity->person),
            'property' => [
                'id'            => $digitalIdentity->residencyRecord?->property?->id,
                'full_code'     => $digitalIdentity->residencyRecord?->property?->full_code ?? '—',
                'property_type' => $digitalIdentity->residencyRecord?->property?->propertyType?->name ?? '—',
                'category'      => $digitalIdentity->residencyRecord?->property?->propertyType?->category?->name ?? '—',
            ],
        ]);
    }

    /**
     * Get Digital ID card data for rendering.
     * GET /admin/digital-identities/{id}/card
     */
    public function card(DigitalIdentity $digitalIdentity): JsonResponse
    {
        $digitalIdentity->load([
            'person',
            'residencyRecord.property.propertyType.category',
        ]);

        $jurisdictionName = $digitalIdentity->residencyRecord?->property?->jurisdiction_snapshot['parent_name_at_registration']
            ?? ($digitalIdentity->residencyRecord?->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? 'Unknown');
        $issuedDate       = $digitalIdentity->issued_at?->format('d/m/Y') ?? '—';
        $expiryDate       = $digitalIdentity->expires_at?->format('d/m/Y') ?? '—';
        $qrImageUrl       = $this->storageUrl($digitalIdentity->qr_image_path);

        return response()->json([
            'id'                 => $digitalIdentity->id,
            'resident_id_number' => $digitalIdentity->resident_id_number ?? '—',
            'template_code'      => $digitalIdentity->template_code ?? '—',
            'qr_image_url'       => $qrImageUrl,
            'issued_at'          => $issuedDate,
            'expires_at'         => $expiryDate,
            'jurisdiction_name'  => $jurisdictionName,
            'person'             => $this->formatPerson($digitalIdentity->person),
            'property' => [
                'id'            => $digitalIdentity->residencyRecord?->property?->id,
                'full_code'     => $digitalIdentity->residencyRecord?->property?->full_code ?? '—',
                'property_type' => $digitalIdentity->residencyRecord?->property?->propertyType?->name ?? '—',
                'category'      => $digitalIdentity->residencyRecord?->property?->propertyType?->category?->name ?? '—',
            ],
        ]);
    }

    /**
     * Get Digital ID print template HTML.
     * GET /admin/digital-identities/{id}/print-template
     */
    public function printTemplate(DigitalIdentity $digitalIdentity): ViewContract|Response
    {
        $digitalIdentity->load([
            'person',
            'residencyRecord.property.propertyType.category',
        ]);

        $person = $digitalIdentity->person;
        if (! $person) {
            abort(404, 'Person not found for this Digital ID');
        }

        $jurisdictionName = $digitalIdentity->residencyRecord?->property?->jurisdiction_snapshot['parent_name_at_registration']
            ?? ($digitalIdentity->residencyRecord?->property?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? 'Gelan City');
        $issuedDate       = $digitalIdentity->issued_at?->format('d/m/Y') ?? '—';
        $expiryDate       = $digitalIdentity->expires_at?->format('d/m/Y') ?? '—';
        $qrImageUrl       = $this->storageUrl($digitalIdentity->qr_image_path);
        $personPhotoUrl   = $person->photo_url ? Storage::url($person->photo_url) : null;
        $fullName         = trim("{$person->first_name} {$person->middle_name} {$person->last_name}");
        $dateOfBirth      = $person->date_of_birth
            ? Carbon::parse($person->date_of_birth)->format('d/m/Y')
            : '—';

        return view('digital-id-print-template', [
            'identity'      => $digitalIdentity,
            'person'        => $person,
            'fullName'      => $fullName,
            'jurisdiction'  => $jurisdictionName,
            'issuedDate'    => $issuedDate,
            'expiryDate'    => $expiryDate,
            'qrImageUrl'    => $qrImageUrl,
            'personPhotoUrl'=> $personPhotoUrl,
            'qrToken'       => $digitalIdentity->qr_token ?? '—',
            'idNumber'      => $digitalIdentity->resident_id_number ?? '—',
            'templateCode'  => $digitalIdentity->template_code ?? 'residential_owner_occupant_v1',
            'digitalIdType' => $digitalIdentity->digital_id_type ?? 'owner_residential',
            'gender'        => ucfirst($person->gender ?? '—'),
            'nationality'   => $person->nationality ?? 'Ethiopian',
            'dateOfBirth'   => $dateOfBirth,
            'motherName'    => $person->mother_name ?? '—',
            'birthPlace'    => $person->birth_place ?? '—',
            'propertyCode'  => $digitalIdentity->residencyRecord?->property?->full_code ?? '—',
            'propertyType'  => $digitalIdentity->residencyRecord?->property?->propertyType?->name ?? '—',
            'fayda'         => $person->fayda_fin ?? '—',
            'occupation'    => $person->occupation ?? '—',
            'maritalStatus' => ucfirst($person->marital_status ?? '—'),
            'portalUsername'=> $digitalIdentity->portal_username ?? '—',
            'portalPassword'=> $digitalIdentity->portal_password ?? '—',
            'status'        => strtoupper($digitalIdentity->status ?? 'ACTIVE'),
            'propertyCategory' => $digitalIdentity->residencyRecord?->property?->propertyType?->category?->name ?? '—',
            'fullAddress'   => $digitalIdentity->residencyRecord?->property?->full_address ?? '—',
        ]);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /** Build a public storage URL from a relative path, or return null. */
    private function storageUrl(?string $path): ?string
    {
        return $path ? Storage::url($path) : null;
    }

    /** Format a Person model into the standard card array. */
    private function formatPerson(?Person $person): array
    {
        if (! $person) {
            return [];
        }

        return [
            'id'             => $person->id,
            'first_name'     => $person->first_name ?? '—',
            'middle_name'    => $person->middle_name ?? '—',
            'last_name'      => $person->last_name ?? '—',
            'full_name'      => $person->full_name ?? '—',
            'phone'          => $person->phone ?? '—',
            'gender'         => $person->gender ?? '—',
            'date_of_birth'  => $person->date_of_birth ?? '—',
            'photo_url'      => $person->photo_url ?? null,
            'nationality'    => $person->nationality ?? '—',
            'fayda_fin'      => $person->fayda_fin ?? '—',
        ];
    }
}
