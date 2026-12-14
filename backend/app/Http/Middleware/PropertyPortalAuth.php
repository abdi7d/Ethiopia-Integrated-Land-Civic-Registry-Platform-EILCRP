<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\PersonalAccessToken;

class PropertyPortalAuth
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
        // Get the bearer token from the Authorization header
        $token = $this->getBearerToken($request);

        Log::info('PropertyPortalAuth middleware', [
            'has_token' => !!$token,
            'path' => $request->path(),
        ]);

        if (!$token) {
            Log::warning('PropertyPortalAuth: No token provided');
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // Find the personal access token
        $personalAccessToken = PersonalAccessToken::findToken($token);

        Log::info('PropertyPortalAuth: Token lookup', [
            'found' => !!$personalAccessToken,
            'token_length' => strlen($token),
        ]);

        if (!$personalAccessToken) {
            Log::warning('PropertyPortalAuth: Token not found in database');
            return response()->json(['message' => 'Invalid token.'], 401);
        }

        Log::info('PropertyPortalAuth: Token found', [
            'tokenable_type' => $personalAccessToken->tokenable_type,
            'tokenable_id' => $personalAccessToken->tokenable_id,
        ]);

        // Check if the token is for a Property model
        $tokenableType = $personalAccessToken->tokenable_type;
        if ($tokenableType !== 'App\\Models\\Property' && $tokenableType !== 'Property') {
            Log::warning('PropertyPortalAuth: Invalid token type', [
                'expected' => 'App\\Models\\Property',
                'got' => $tokenableType,
            ]);
            return response()->json(['message' => 'Invalid token type.'], 401);
        }

        // Authenticate the property
        Auth::guard('sanctum')->setUser($personalAccessToken->tokenable);
        
        // Also set on the default guard for auth() helper
        Auth::setUser($personalAccessToken->tokenable);

        Log::info('PropertyPortalAuth: Property authenticated', [
            'property_id' => $personalAccessToken->tokenable_id,
        ]);

        return $next($request);
    }

    /**
     * Extract the bearer token from the Authorization header.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return string|null
     */
    private function getBearerToken(Request $request): ?string
    {
        $header = $request->header('Authorization', '');

        if (preg_match('/Bearer\s+(.+)/i', $header, $matches)) {
            return $matches[1];
        }

        return null;
    }
}
