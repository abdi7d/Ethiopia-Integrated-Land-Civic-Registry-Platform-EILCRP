<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnforcePinChange
{
    /**
     * Handle an incoming request.
     * 
     * Checks if the authenticated property owner has a default PIN.
     * If PIN has not been changed, returns 403 Forbidden.
     * Otherwise, allows the request to proceed.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Only apply to authenticated requests
        if (!$request->user()) {
            return $next($request);
        }

        $property = $request->user();

        // Check if PIN has been changed
        $pinChanged = $property->metadata['pin_changed'] ?? false;

        if (!$pinChanged) {
            return response()->json([
                'message' => 'PIN change is required before accessing this resource.',
                'requires_pin_change' => true,
            ], 403);
        }

        return $next($request);
    }
}
