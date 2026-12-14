<?php

namespace App\Http\Controllers\PropertyPortal;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Services\DashboardResolverService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Login using Property Code + PIN.
     *
     * Sprint 6A: Returns complete portal identity context so the frontend
     * never needs extra API calls after login.
     *
     * Response includes:
     *   - token
     *   - property basics
     *   - primary_member (person behind this portal login)
     *   - category + dashboard_type (drives category-aware UI)
     *   - labels (UI strings: "Residents" vs "Students" vs "Employees")
     *   - allowed_membership_types (populates registration form)
     *   - requires_pin_change
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'username' => 'required|string',
            'pin'      => 'required|string',
        ]);

        $property = Property::where(function ($query) use ($request) {
                $query->where('portal_username', $request->username)
                      ->orWhere('full_code', $request->username);
            })
            ->where('status', 'active')
            ->with([
                'jurisdiction.parent',
                'propertyType.category',
                'primaryMembershipFk.person',
                'primaryMembershipFk.digitalIdentity',
            ])
            ->first();

        if (!$property || !Hash::check($request->pin, $property->portal_password)) {
            return response()->json([
                'message' => 'Invalid Property Code or PIN.',
            ], 401);
        }

        $token   = $property->createToken('property-portal-' . $property->id, ['property-owner'])
                            ->plainTextToken;

        $context = DashboardResolverService::resolve($property);

        return response()->json([
            'message' => 'Logged in successfully.',
            'token'   => $token,
            ...$context,   // Spreads: property, primary_member, category, dashboard_type, labels, allowed_membership_types, requires_pin_change
        ]);
    }

    /**
     * Logout property owner — revokes current token.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    /**
     * Change the property portal PIN.
     * Validates old PIN, enforces format, issues a new token.
     */
    public function changePIN(Request $request): JsonResponse
    {
        $request->validate([
            'old_pin'              => 'required|string|min:6|max:8',
            'new_pin'              => 'required|string|min:6|max:8|regex:/^[a-zA-Z0-9]+$/',
            'new_pin_confirmation' => 'required|string|same:new_pin',
        ], [
            'new_pin.regex'              => 'PIN must contain only letters and numbers.',
            'new_pin_confirmation.same'  => 'PIN confirmation does not match.',
        ]);

        $token = $this->getBearerToken($request);
        if (!$token) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $pat = \Laravel\Sanctum\PersonalAccessToken::findToken($token);
        if (!$pat || !($pat->tokenable instanceof Property)) {
            return response()->json(['message' => 'Invalid token.'], 401);
        }

        $property = $pat->tokenable;

        if (!Hash::check($request->old_pin, $property->portal_password)) {
            return response()->json(['message' => 'Current PIN is incorrect.'], 422);
        }

        if ($request->old_pin === $request->new_pin) {
            return response()->json(['message' => 'New PIN must be different from current PIN.'], 422);
        }

        $property->portal_password = Hash::make($request->new_pin);
        $metadata                  = $property->metadata ?? [];
        $metadata['pin_changed']   = true;
        $metadata['pin_changed_at']= now()->toIso8601String();
        unset($metadata['initial_pin']); // Clear initial PIN once owner changes it
        $property->metadata        = $metadata;
        $property->save();

        $newToken = $property->createToken('property-portal-' . $property->id, ['property-owner'])
                             ->plainTextToken;

        return response()->json([
            'message' => 'PIN changed successfully.',
            'token'   => $newToken,
        ]);
    }

    private function getBearerToken(Request $request): ?string
    {
        if (preg_match('/Bearer\s+(.+)/i', $request->header('Authorization', ''), $m)) {
            return $m[1];
        }
        return null;
    }
}
