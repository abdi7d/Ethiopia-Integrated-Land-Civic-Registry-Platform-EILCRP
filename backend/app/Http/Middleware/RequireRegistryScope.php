<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireRegistryScope
{
    /**
     * Handle an incoming request and enforce Sanctum token ability / consumer scope.
     *
     * Accepts a comma-separated list of required scopes (all-of semantics).
     * The token must possess ALL listed scopes, or a wildcard '*'.
     *
     * Usage in routes:
     *   middleware('registry.scope:jurisdictions:resolve,boundaries:read')
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @param  string  ...$scopes  One or more required scope strings
     */
    public function handle(Request $request, Closure $next, string ...$scopes): Response
    {
        // Flatten comma-separated scopes (Laravel passes middleware params as separate args,
        // but we also support a single comma-separated string for ergonomics)
        $required = [];
        foreach ($scopes as $scopeArg) {
            foreach (explode(',', $scopeArg) as $s) {
                $s = trim($s);
                if ($s !== '') {
                    $required[] = $s;
                }
            }
        }

        $user = $request->user('sanctum') ?? $request->user();

        if (!$user) {
            return response()->json([
                'error'   => 'unauthorized',
                'message' => 'Authentication required to access published registry service.',
            ], 401);
        }

        // If user is authenticated via personal access token, verify all required abilities
        if (method_exists($user, 'currentAccessToken') && $user->currentAccessToken()) {
            // Wildcard token: bypass all scope checks
            if ($user->tokenCan('*')) {
                return $next($request);
            }

            // Enforce all-of semantics
            $missing = [];
            foreach ($required as $scope) {
                if (!$user->tokenCan($scope)) {
                    $missing[] = $scope;
                }
            }

            if (!empty($missing)) {
                return response()->json([
                    'error'           => 'insufficient_scope',
                    'message'         => 'Token does not possess all required scopes: [' . implode(', ', $missing) . '].',
                    'required_scope'  => count($required) === 1 ? $required[0] : implode(',', $required),
                    'required_scopes' => $required,
                    'missing_scopes'  => $missing,
                ], 403);
            }
        }

        return $next($request);
    }
}
