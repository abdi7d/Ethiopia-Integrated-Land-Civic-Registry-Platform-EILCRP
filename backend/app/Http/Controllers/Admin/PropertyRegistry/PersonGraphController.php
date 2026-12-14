<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Models\Person;
use App\Services\PersonGraphService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

/**
 * PersonGraphController — Sprint 6C
 *
 * Exposes the national citizen graph for a person.
 * Used by PersonDetailEnhanced and cross-agency lookup.
 *
 * Endpoint: GET /api/admin/persons/{person}/graph
 */
class PersonGraphController extends Controller
{
    use ApiResponse;

    public function __construct(
        private PersonGraphService $graphService
    ) {}

    /**
     * GET /api/admin/persons/{person}/graph
     *
     * Returns the complete person graph:
     *   - person basics
     *   - residential root identity
     *   - all property memberships (all categories, historical + current)
     *   - all property ownerships
     *   - all digital identities
     *   - workflow / verification history
     */
    public function show(Person $person): JsonResponse
    {
        $graph = $this->graphService->build($person);

        return $this->sendResponse($graph);
    }

    /**
     * GET /api/admin/persons/{person}/graph/summary
     *
     * Lightweight summary — just counts and flags.
     * Used for person list table badges.
     */
    public function summary(Person $person): JsonResponse
    {
        // Minimal queries — counts only
        $activeMemberships = \App\Models\PropertyMembership::where('person_id', $person->id)
            ->where('status', 'active')
            ->whereNull('ended_at')
            ->count();

        $activeOwnerships = \App\Models\PropertyOwnership::where('person_id', $person->id)
            ->where('status', 'active')
            ->count();

        $activeDigitalIds = \App\Models\DigitalIdentity::where('person_id', $person->id)
            ->where('status', 'active')
            ->count();

        $hasResidentialRoot = \App\Models\PropertyMembership::where('person_id', $person->id)
            ->where('status', 'active')
            ->whereNull('ended_at')
            ->whereHas('property.propertyType.category', fn($q) => $q->where('code', 'residential'))
            ->exists();

        return $this->sendResponse([
            'person_id'             => $person->id,
            'full_name'             => $person->full_name,
            'has_residential_root'  => $hasResidentialRoot,
            'active_memberships'    => $activeMemberships,
            'active_ownerships'     => $activeOwnerships,
            'active_digital_ids'    => $activeDigitalIds,
            'is_flagged'            => $person->is_flagged,
            'verification_level'    => $person->verification_level,
        ]);
    }
}
