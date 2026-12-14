<?php

namespace App\Http\Controllers;

use App\Models\Property;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class DashboardController extends Controller
{
    /**
     * Show the appropriate dashboard for the given property.
     *
     * This method performs:
     *   1️⃣ Ownership check (or admin bypass)
     *   2️⃣ Custom allowed‑roles check against the property‑type definition
     *   3️⃣ Returns the dashboard route stored on the definition
     */
    public function show(int $propertyId)
    {
        $user = Auth::user();

        // Load the property together with its type definition and the roles allowed for that type
        $property = Property::with(['propertyTypeDefinition.roles'])->findOrFail($propertyId);

        // ---------- Ownership / admin check ----------
        $isOwner = $property->owner_user_id === $user->id;
        $isAdmin = $user->hasRole('admin');
        if (! $isOwner && ! $isAdmin) {
            abort(Response::HTTP_FORBIDDEN, 'You are not the owner of this property.');
        }

        // ---------- Custom allowed‑roles check ----------
        $allowedRoles = $property->propertyTypeDefinition->roles->pluck('name')->toArray();
        // If the definition lists roles, the user must have at least one of them (or be admin)
        if (! empty($allowedRoles) && ! $user->hasAnyRole($allowedRoles)) {
            abort(Response::HTTP_FORBIDDEN, 'Your role is not permitted to view this dashboard.');
        }

        // ---------- Resolve dashboard route ----------
        $dashboardRoute = $property->propertyTypeDefinition->dashboard_route;

        // Return a tiny JSON payload; the front‑end React router will decide what to render.
        return response()->json([
            'property_id'     => $property->id,
            'dashboard_route' => $dashboardRoute,
        ]);
    }
}
