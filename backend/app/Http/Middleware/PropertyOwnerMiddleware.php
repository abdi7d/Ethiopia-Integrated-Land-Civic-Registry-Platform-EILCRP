<?php

namespace App\Http\Middleware;

use App\Models\Property;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PropertyOwnerMiddleware
{
    /**
     * Handle an incoming request.
     * Verifies that the authenticated user is the owner of the property being accessed.
     *
     * Usage in routes:
     * Route::middleware('property.owner')->group(function () {
     *     Route::apiResource('properties.residents', ResidentController::class);
     * });
     *
     * @param Request $request
     * @param Closure $next
     * @return Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Get the property from route parameters
        $property = $request->route('property');

        // If no property in route, allow the request to proceed
        if (!$property instanceof Property) {
            return $next($request);
        }

        // Verify user is authenticated
        if (!auth()->check()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated',
            ], 401);
        }

        // Verify user is the property owner
        if ($property->owner_user_id !== auth()->id()) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to access this property.',
            ], 403);
        }

        return $next($request);
    }
}
