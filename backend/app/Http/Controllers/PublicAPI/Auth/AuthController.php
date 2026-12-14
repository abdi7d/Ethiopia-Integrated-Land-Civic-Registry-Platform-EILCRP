<?php

namespace App\Http\Controllers\PublicAPI\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\PublicAPI\Auth\LoginRequest;
use App\Http\Requests\PublicAPI\Auth\RegisterRequest;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    use ApiResponse;

    /**
     * Register a new public (citizen) user.
     * Assigns the 'user' role and issues a Sanctum token.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => Hash::make($request->password),
        ]);

        $user->assignRole('user');

        $token = $user->createToken('user_token')->plainTextToken;

        return $this->sendResponse(
            [
                'token' => $token,
                'user'  => [
                    'id'    => $user->id,
                    'name'  => $user->name,
                    'email' => $user->email,
                    'role'  => $user->getRoleNames()->first() ?? null,
                ],
            ],
            'Registration successful',
            201
        );
    }

    /**
     * Authenticate a public (citizen) user and return a Sanctum token.
     * Blocks admin accounts from using this endpoint.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        if (!Auth::attempt($request->only('email', 'password'))) {
            return $this->sendError('Invalid email or password.', [], 401);
        }

        $user = Auth::user();

        // Prevent admin accounts from logging in via the public endpoint
        if ($user->hasRole('superadmin')) {
            Auth::logout();
            return $this->sendError('Admin accounts must use the admin login.', [], 403);
        }

        // Track last login time for the dashboard "Last login: X hours ago" display
        $user->update(['last_login_at' => now()]);

        $token = $user->createToken('user_token')->plainTextToken;

        return $this->sendResponse(
            [
                'token' => $token,
                'user'  => [
                    'id'            => $user->id,
                    'name'          => $user->name,
                    'email'         => $user->email,
                    'role'          => $user->getRoleNames()->first() ?? null,
                    'last_login_at' => $user->last_login_at?->toIso8601String(),
                ],
            ],
            'Login successful'
        );
    }

    /**
     * Revoke the current public user token (logout).
     */
    public function logout(): JsonResponse
    {
        Auth::user()->currentAccessToken()->delete();

        return $this->sendResponse(null, 'Logged out successfully');
    }

    /**
     * Return the currently authenticated public user's profile.
     */
    public function me(): JsonResponse
    {
        $user = Auth::user();

        return $this->sendResponse(
            [
                'user' => [
                    'id'            => $user->id,
                    'name'          => $user->name,
                    'email'         => $user->email,
                    'role'          => $user->getRoleNames()->first() ?? null,
                    'last_login_at' => $user->last_login_at?->toIso8601String(),
                ],
            ],
            'User retrieved'
        );
    }
}
