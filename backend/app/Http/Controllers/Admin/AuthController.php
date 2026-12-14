<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Auth\AdminLoginRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    use ApiResponse;

    /**
     * Authenticate admin and return a Sanctum token.
     * Only users with the superadmin role should reach this endpoint.
     */
    public function login(AdminLoginRequest $request): JsonResponse
    {
        if (!Auth::attempt($request->only('email', 'password'))) {
            return $this->sendError('Invalid email or password.', [], 401);
        }

        $user  = Auth::user();
        $token = $user->createToken('la_token')->plainTextToken;

        return $this->sendResponse(
            [
                'token' => $token,
                'user'  => [
                    'id'       => $user->id,
                    'name'     => $user->name,
                    'email'    => $user->email,
                    'username' => $user->username ?? null,
                    'role'     => $user->getRoleNames()->first() ?? null,
                ],
            ],
            'Login successful'
        );
    }

    /**
     * Revoke the current admin token (logout).
     */
    public function logout(): JsonResponse
    {
        Auth::user()->currentAccessToken()->delete();

        return $this->sendResponse(null, 'Logged out successfully');
    }
}
