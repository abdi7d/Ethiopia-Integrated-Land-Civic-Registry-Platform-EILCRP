<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Config;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware that redirects an authenticated property owner to the appropriate dashboard
 * based on the property's type code.
 */
class RedirectBasedOnPropertyType
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return mixed
     */
    public function handle(Request $request, Closure $next)
    {
        // If there is no authenticated user, just continue.
        if (!Auth::check()) {
            return $next($request);
        }

        $user = Auth::user();
        // Owner users have a linked property via property_id.
        $property = $user->property ?? null;
        if (!$property) {
            return $next($request);
        }

        // Determine the property type code (e.g., 'residential').
        $typeCode = optional($property->propertyType)->code;
        if (!$typeCode) {
            return $next($request);
        }

        // Resolve the route name from config/dashboard.php.
        $routeName = Config::get("dashboard.types.$typeCode.route", Config::get('dashboard.default'));

        // If the current route already matches the target, continue.
        if ($request->routeIs($routeName)) {
            return $next($request);
        }

        // Perform the redirect.
        return redirect()->route($routeName);
    }
}
