<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthorizeApiRoute
{
    /**
     * Handle an incoming request.
     *
     * This middleware ensures that all API routes require authentication
     * and checks authorization policies for resource operations.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Ensure user is authenticated
        if (!auth('sanctum')->check()) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // Ensure user has a valid role
        $user = auth('sanctum')->user();
        if (!$user->hasRole(['super_admin', 'admin', 'officer', 'citizen'])) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        // Ensure jurisdiction scope is set for non-super_admin users
        if (!$user->hasRole('super_admin') && !$user->jurisdiction_id) {
            return response()->json(['message' => 'Jurisdiction scope not set.'], 403);
        }

        return $next($request);
    }
}
