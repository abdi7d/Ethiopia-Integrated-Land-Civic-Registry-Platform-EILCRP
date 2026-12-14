<?php

namespace App\Http\Middleware;

use App\Models\Jurisdiction;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureJurisdictionSubtreeAccess
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // If unauthenticated or no subtree scope assigned (or super admin), grant access
        if (!$user || empty($user->scope_root_jurisdiction_public_id)) {
            return $next($request);
        }

        if (method_exists($user, 'hasRole') && $user->hasRole('super_admin')) {
            return $next($request);
        }

        // Identify target jurisdiction from route parameter or request body
        $target = $request->route('jurisdiction');
        $targetJurisdiction = null;

        if ($target instanceof Jurisdiction) {
            $targetJurisdiction = $target;
        } elseif (is_numeric($target)) {
            $targetJurisdiction = Jurisdiction::find($target);
        } elseif (is_string($target)) {
            $targetJurisdiction = Jurisdiction::where('public_id', $target)->first();
        } elseif ($request->has('jurisdiction_id')) {
            $targetJurisdiction = Jurisdiction::find($request->input('jurisdiction_id'));
        } elseif ($request->has('parent_id')) {
            $targetJurisdiction = Jurisdiction::find($request->input('parent_id'));
        }

        if ($targetJurisdiction) {
            $scopeRootPublicId = $user->scope_root_jurisdiction_public_id;
            if (!$targetJurisdiction->isDescendantOf($scopeRootPublicId)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden: Targeted jurisdiction is outside your assigned administrative subtree scope.',
                    'scope_root' => $scopeRootPublicId,
                ], 403);
            }
        }

        return $next($request);
    }
}
