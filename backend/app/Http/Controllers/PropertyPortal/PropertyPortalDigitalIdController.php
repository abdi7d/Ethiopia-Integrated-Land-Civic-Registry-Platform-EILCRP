<?php

namespace App\Http\Controllers\PropertyPortal;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use App\Models\Property;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Contracts\View\View as ViewContract;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class PropertyPortalDigitalIdController extends Controller
{
    use ApiResponse;

    /**
     * List all digital IDs for a property (owner and all members).
     * Covers both the new membership path and the legacy residency path.
     *
     * GET /api/property-portal/properties/{property}/digital-ids
     */
    public function index(Property $property): JsonResponse
    {
        $this->authorizePropertyOwner($property);

        // ── New path: IDs linked via property_membership_id ─────────────────
        $membershipDigitalIds = DigitalIdentity::whereHas('propertyMembership', function ($q) use ($property) {
            $q->where('property_id', $property->id);
        })
        ->with([
            'person:id,first_name,middle_name,last_name,date_of_birth,gender,nationality,fayda_fin,photo_path,occupation,marital_status',
            'propertyMembership:id,property_id,membership_type,is_primary,status,started_at',
            'issuer:id,name',
        ])
        ->orderByDesc('issued_at')
        ->get();

        // ── Legacy path: IDs linked via residency_record_id ─────────────────
        $legacyDigitalIds = DigitalIdentity::whereNull('property_membership_id')
            ->whereHas('residencyRecord', function ($q) use ($property) {
                $q->where('property_id', $property->id);
            })
            ->with([
                'person:id,first_name,middle_name,last_name,date_of_birth,gender,nationality,fayda_fin,photo_path,occupation,marital_status',
                'residencyRecord:id,property_id,residency_type',
                'issuer:id,name',
            ])
            ->orderByDesc('issued_at')
            ->get();

        // Merge, removing duplicates by ID
        $all = $membershipDigitalIds->concat($legacyDigitalIds)
            ->unique('id')
            ->sortByDesc('issued_at')
            ->values();

        $formatted = $all->map(function ($d) {
            /** @var DigitalIdentity $d */
            return $this->formatListItem($d);
        });

        return $this->sendResponse([
            'property_id'   => $property->id,
            'property_code' => $property->full_code,
            'digital_ids'   => $formatted,
            'total'         => $formatted->count(),
        ]);
    }

    /**
     * Get a single digital ID with full detail for card display.
     *
     * GET /api/property-portal/properties/{property}/digital-ids/{digitalId}
     */
    public function show(Property $property, DigitalIdentity $digitalId): JsonResponse
    {
        $this->authorizePropertyOwner($property);

        if (! $this->belongsToProperty($digitalId, $property)) {
            return $this->sendError('Digital ID not found for this property', [], 404);
        }

        $digitalId->load([
            'person:id,first_name,middle_name,last_name,date_of_birth,gender,nationality,fayda_fin,photo_path,occupation,marital_status',
            'propertyMembership:id,property_id,membership_type,is_primary,status,started_at',
            'residencyRecord:id,property_id,residency_type',
            'issuer:id,name',
        ]);

        $property->loadMissing(['jurisdiction.parent']);

        $person   = $digitalId->person;
        $fullName = $this->buildFullName($person);

        return $this->sendResponse([
            'id'                 => $digitalId->id,
            'resident_id_number' => $digitalId->resident_id_number,
            'digital_id_type'    => $digitalId->digital_id_type,
            'status'             => $digitalId->status,
            'issued_at'          => $digitalId->issued_at?->toDateString(),
            'expires_at'         => $digitalId->expires_at?->toDateString(),
            'qr_image_url'       => $this->storageUrl($digitalId->qr_image_path),
            'issued_by'          => $digitalId->issuer?->name,
            'person'             => $person ? [
                'id'             => $person->id,
                'first_name'     => $person->first_name,
                'middle_name'    => $person->middle_name,
                'last_name'      => $person->last_name,
                'full_name'      => $fullName,
                'gender'         => $person->gender,
                'date_of_birth'  => $person->date_of_birth?->toDateString() ?? null,
                'nationality'    => $person->nationality,
                'fayda_fin'      => $person->fayda_fin,
                'occupation'     => $person->occupation,
                'marital_status' => $person->marital_status,
                'photo_url'      => $this->storageUrl($person->photo_path),
            ] : null,
            'membership_type'    => $digitalId->propertyMembership?->membership_type
                ?? $digitalId->residencyRecord?->residency_type ?? 'owner',
            'is_primary'         => (bool) $digitalId->propertyMembership?->is_primary,
            'jurisdiction_name'  => $property->jurisdiction_snapshot['parent_name_at_registration'] ?? ($property->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? 'Municipal Authority'),
        ]);
    }

    /**
     * Return the printable HTML template for a digital ID.
     * Portal-scoped — no admin token needed.
     *
     * GET /api/property-portal/properties/{property}/digital-ids/{digitalId}/print
     */
    public function print(Property $property, DigitalIdentity $digitalId): ViewContract|Response
    {
        $this->authorizePropertyOwner($property);

        if (! $this->belongsToProperty($digitalId, $property)) {
            abort(404, 'Digital ID not found for this property');
        }

        $digitalId->load([
            'person',
            'residencyRecord.property',
            'propertyMembership.property',
        ]);

        $person = $digitalId->person;
        if (! $person) {
            abort(404, 'Person not found for this Digital ID');
        }

        // Prefer membership path for jurisdiction, fall back to residency path
        $prop = $digitalId->propertyMembership?->property ?? $digitalId->residencyRecord?->property;
        $jurisdictionName = $prop?->jurisdiction_snapshot['parent_name_at_registration']
            ?? ($prop?->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? 'Gelan City');

        $issuedDate  = $digitalId->issued_at?->format('d/m/Y') ?? '—';
        $expiryDate  = $digitalId->expires_at?->format('d/m/Y') ?? '—';
        $qrImageUrl  = $this->storageUrl($digitalId->qr_image_path);
        $fullName    = trim("{$person->first_name} {$person->middle_name} {$person->last_name}");
        $dateOfBirth = $person->date_of_birth
            ? Carbon::parse($person->date_of_birth)->format('d/m/Y')
            : '—';

        return view('digital-id-print-template', [
            'identity'      => $digitalId,
            'person'        => $person,
            'fullName'      => $fullName,
            'jurisdiction'  => $jurisdictionName,
            'issuedDate'    => $issuedDate,
            'expiryDate'    => $expiryDate,
            'qrImageUrl'    => $qrImageUrl,
            'qrToken'       => $digitalId->qr_token ?? '—',
            'idNumber'      => $digitalId->resident_id_number ?? '—',
            'templateCode'  => $digitalId->template_code ?? 'residential_owner_occupant_v1',
            'digitalIdType' => $digitalId->digital_id_type ?? 'owner_residential',
            'gender'        => ucfirst($person->gender ?? '—'),
            'nationality'   => $person->nationality ?? 'Ethiopian',
            'dateOfBirth'   => $dateOfBirth,
            'fayda'         => $person->fayda_fin ?? '—',
            'occupation'    => $person->occupation ?? '—',
            'maritalStatus' => ucfirst($person->marital_status ?? '—'),
            'portalUsername'=> $digitalId->portal_username ?? '—',
            'portalPassword'=> $digitalId->portal_password ?? '—',
            'status'        => strtoupper($digitalId->status ?? 'ACTIVE'),
        ]);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * Build a public storage URL from a relative path, or return null.
     * Uses Storage::url() which is driven by the filesystem config —
     * no need to call ->disk('public') explicitly.
     */
    private function storageUrl(?string $path): ?string
    {
        return $path ? Storage::url($path) : null;
    }

    /** Check whether a digital ID belongs to a property (either path). */
    private function belongsToProperty(DigitalIdentity $digitalId, Property $property): bool
    {
        return $digitalId->propertyMembership?->property_id === $property->id
            || $digitalId->residencyRecord?->property_id === $property->id;
    }

    /** Build a trimmed full name from a nullable person. */
    private function buildFullName(mixed $person): string
    {
        if (! $person) {
            return '—';
        }
        return trim(implode(' ', array_filter([
            $person->first_name,
            $person->middle_name,
            $person->last_name,
        ]))) ?: '—';
    }

    /** Format a digital ID for the index list response. */
    private function formatListItem(DigitalIdentity $d): array
    {
        $person   = $d->person;
        $fullName = $this->buildFullName($person);

        $membershipType = $d->propertyMembership?->membership_type
            ?? $d->residencyRecord?->residency_type
            ?? 'owner';

        return [
            'id'                 => $d->id,
            'resident_id_number' => $d->resident_id_number,
            'digital_id_type'    => $d->digital_id_type,
            'status'             => $d->status,
            'issued_at'          => $d->issued_at?->toDateString(),
            'expires_at'         => $d->expires_at?->toDateString(),
            'qr_image_url'       => $this->storageUrl($d->qr_image_path),
            'issued_by'          => $d->issuer?->name,
            'person'             => $person ? [
                'id'             => $person->id,
                'first_name'     => $person->first_name,
                'middle_name'    => $person->middle_name,
                'last_name'      => $person->last_name,
                'full_name'      => $fullName,
                'gender'         => $person->gender,
                'date_of_birth'  => $person->date_of_birth?->toDateString() ?? null,
                'nationality'    => $person->nationality,
                'fayda_fin'      => $person->fayda_fin,
                'occupation'     => $person->occupation,
                'marital_status' => $person->marital_status,
                'photo_url'      => $this->storageUrl($person->photo_path),
            ] : null,
            'membership_type'   => $membershipType,
            'is_primary'        => (bool) $d->propertyMembership?->is_primary,
            'membership_status' => $d->propertyMembership?->status ?? 'active',
            // Legacy fields kept for backward compat
            'person_name'       => $fullName,
            'residency_type'    => $membershipType,
        ];
    }

    /**
     * Verify that the authenticated portal user owns this property.
     * The portal guard stores the Property ID as the auth ID.
     */
    private function authorizePropertyOwner(Property $property): void
    {
        /** @var \Illuminate\Contracts\Auth\Authenticatable|null $user */
        $user   = Auth::user();
        $authId = $user?->getAuthIdentifier();
        // Use getKey() — explicitly defined on Model, avoids magic-__get false positives.
        if ((int) $property->getKey() !== (int) $authId) {
            abort(403, 'You are not authorized to access this property.');
        }
    }
}
