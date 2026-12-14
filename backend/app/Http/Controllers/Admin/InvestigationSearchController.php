<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\Property;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * InvestigationSearchController — Sprint 7
 *
 * Global investigation search across the entire registry.
 *
 * Accepts a query string and searches:
 *   - Persons: by name, Fayda ID, phone number
 *   - Properties: by full_code
 *   - Digital IDs: by resident_id_number
 *
 * Each result links directly to the Person 360 or Property 360 profile.
 *
 * Endpoint: GET /api/admin/investigation/search?q=...&type=person|property|all
 */
class InvestigationSearchController extends Controller
{
    use ApiResponse;

    public function search(Request $request): JsonResponse
    {
        $query = trim($request->input('q', ''));
        $type  = $request->input('type', 'all'); // person | property | digital_id | all

        if (strlen($query) < 2) {
            return $this->sendError('Query must be at least 2 characters.', [], 422);
        }

        $results = [];

        // ── Search Persons ─────────────────────────────────────────────────
        if (in_array($type, ['person', 'all'])) {
            $persons = Person::query()
                ->where(function ($q) use ($query) {
                    $q->where('first_name', 'like', "%{$query}%")
                      ->orWhere('last_name', 'like', "%{$query}%")
                      ->orWhere('middle_name', 'like', "%{$query}%")
                      ->orWhere('fayda_fin', 'like', "%{$query}%")
                      ->orWhere('phone', 'like', "%{$query}%")
                      ->orWhere('kebele_id_number', 'like', "%{$query}%");
                })
                ->select([
                    'id', 'first_name', 'middle_name', 'last_name',
                    'phone', 'fayda_fin', 'kebele_id_number',
                    'status', 'verification_level', 'is_flagged', 'photo_path',
                    'gender', 'date_of_birth',
                ])
                ->limit(20)
                ->get()
                ->map(fn($p) => [
                    'type'               => 'person',
                    'id'                 => $p->id,
                    'title'              => trim(implode(' ', array_filter([$p->first_name, $p->middle_name, $p->last_name]))),
                    'subtitle'           => implode(' · ', array_filter([$p->fayda_fin ? 'Fayda: ' . $p->fayda_fin : null, $p->phone])),
                    'meta'               => $p->verification_level,
                    'status'             => $p->status,
                    'is_flagged'         => (bool) $p->is_flagged,
                    'photo_url'          => $p->photo_path ? '/storage/' . $p->photo_path : null,
                    'navigate_to'        => "/la/dashboard/persons/{$p->id}",
                    'profile_link'       => "/la/dashboard/persons/{$p->id}",
                ]);
            $results = array_merge($results, $persons->toArray());
        }

        // ── Search by Digital ID number ────────────────────────────────────
        if (in_array($type, ['digital_id', 'all'])) {
            $digitalIds = DigitalIdentity::where('resident_id_number', 'like', "%{$query}%")
                ->with(['person:id,first_name,middle_name,last_name,fayda_fin,photo_path,status,verification_level,is_flagged'])
                ->select(['id', 'person_id', 'resident_id_number', 'digital_id_type', 'status', 'issued_at'])
                ->limit(10)
                ->get()
                ->map(fn($d) => [
                    'type'         => 'digital_id',
                    'id'           => $d->id,
                    'title'        => $d->resident_id_number,
                    'subtitle'     => $d->person
                        ? trim(implode(' ', array_filter([$d->person->first_name, $d->person->middle_name, $d->person->last_name])))
                        : 'Unknown person',
                    'meta'         => ucfirst(str_replace('_', ' ', $d->digital_id_type ?? '')),
                    'status'       => $d->status,
                    'is_flagged'   => (bool) ($d->person?->is_flagged),
                    'photo_url'    => $d->person?->photo_path ? '/storage/' . $d->person->photo_path : null,
                    'navigate_to'  => $d->person_id ? "/la/dashboard/persons/{$d->person_id}" : null,
                    'profile_link' => $d->person_id ? "/la/dashboard/persons/{$d->person_id}" : null,
                    'person_id'    => $d->person_id,
                ]);
            $results = array_merge($results, $digitalIds->toArray());
        }

        // ── Search Properties ─────────────────────────────────────────────
        if (in_array($type, ['property', 'all'])) {
            $properties = Property::where('full_code', 'like', "%{$query}%")
                ->with(['propertyType.category'])
                ->select(['id', 'full_code', 'status', 'property_type_id', 'jurisdiction_public_id', 'jurisdiction_snapshot'])
                ->limit(15)
                ->get()
                ->map(fn($p) => [
                    'type'         => 'property',
                    'id'           => $p->id,
                    'title'        => $p->full_code,
                    'subtitle'     => implode(' · ', array_filter([
                        $p->propertyType?->category?->name,
                        $p->jurisdiction_snapshot['jurisdiction_name_at_registration'] ?? null,
                    ])),
                    'meta'         => $p->propertyType?->name,
                    'status'       => $p->status instanceof \BackedEnum ? $p->status->value : $p->status,
                    'is_flagged'   => false,
                    'photo_url'    => null,
                    'navigate_to'  => "/la/dashboard/properties/{$p->id}?tab=profile",
                    'profile_link' => "/la/dashboard/properties/{$p->id}?tab=profile",
                ]);
            $results = array_merge($results, $properties->toArray());
        }

        // Sort: persons first, then digital IDs, then properties
        $order = ['person' => 0, 'digital_id' => 1, 'property' => 2];
        usort($results, fn($a, $b) => ($order[$a['type']] ?? 9) <=> ($order[$b['type']] ?? 9));

        return $this->sendResponse([
            'query'   => $query,
            'count'   => count($results),
            'results' => $results,
        ]);
    }
}
