<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\FaydaVerificationService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FaydaController extends Controller
{
    use ApiResponse;

    protected FaydaVerificationService $faydaService;

    public function __construct(FaydaVerificationService $faydaService)
    {
        $this->faydaService = $faydaService;
    }

    /**
     * GET /api/fayda/auth-url
     * Returns official Fayda OIDC authorization redirect URL.
     */
    public function getAuthUrl(Request $request): JsonResponse
    {
        $state = $request->query('state', 'fayda_auth_' . uniqid());
        $url = $this->faydaService->getAuthorizationUrl($state);

        return $this->sendResponse([
            'auth_url' => $url,
            'state'    => $state,
        ], 'Fayda authorization URL generated successfully');
    }

    /**
     * POST /api/fayda/callback
     * Handles OIDC code exchange & fetches verified eKYC claims.
     */
    public function callback(Request $request): JsonResponse
    {
        $code = $request->input('code');

        if (empty($code)) {
            return $this->sendError('Authorization code is required', [], 422);
        }

        $claims = $this->faydaService->handleCallback($code);

        return $this->sendResponse($claims, 'Fayda citizen identity verified successfully');
    }

    /**
     * POST /api/fayda/verify-direct
     * Instant eKYC lookup by Fayda FIN (Developer Staging & Sandbox Mode).
     */
    public function verifyDirect(Request $request): JsonResponse
    {
        $request->validate([
            'fayda_fin' => ['required', 'string', 'min:5'],
        ]);

        $fin = $request->input('fayda_fin');
        $claims = $this->faydaService->verifyFinDirect($fin);

        return $this->sendResponse($claims, 'Fayda National ID verified successfully');
    }
}
