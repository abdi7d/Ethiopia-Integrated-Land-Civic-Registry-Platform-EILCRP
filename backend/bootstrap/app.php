<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Behind Traefik + nginx proxy — trust forwarded proto/host headers
        // so generated URLs (signed storage links, redirects) use https.
        $middleware->trustProxies(at: '*');

        $middleware->alias([
            'role'               => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'permission'         => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
            'abilities'          => \Laravel\Sanctum\Http\Middleware\CheckAbilities::class,
            'ability'            => \Laravel\Sanctum\Http\Middleware\CheckForAnyAbility::class,
            'property.owner'     => \App\Http\Middleware\PropertyOwnerMiddleware::class,
            'property.portal'    => \App\Http\Middleware\PropertyPortalAuth::class,
            'registry.scope'     => \App\Http\Middleware\RequireRegistryScope::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Return clean JSON 403 when Spatie role/permission check fails
        $exceptions->render(function (
            \Spatie\Permission\Exceptions\UnauthorizedException $e,
            \Illuminate\Http\Request $request
        ) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'You do not have permission to access this resource.',
                ], 403);
            }
        });

        // Always return clean JSON 401 when unauthenticated on API routes
        $exceptions->render(function (
            \Illuminate\Auth\AuthenticationException $e,
            \Illuminate\Http\Request $request
        ) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'message' => 'Unauthenticated.',
                ], 401);
            }
        });
    })
    ->create();
