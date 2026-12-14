<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Household;
use App\Models\Property;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HouseholdController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Household::with(['property', 'unit', 'members.person']);

        if ($request->has('property_id')) {
            $query->where('property_id', $request->get('property_id'));
        }

        return response()->json($query->paginate(15));
    }

    public function show(Household $household): JsonResponse
    {
        return response()->json([
            'data' => $household->load(['property', 'unit', 'members.person'])
        ]);
    }

    public function verify(Household $household): JsonResponse
    {
        $household->update([
            'verified_by' => auth()->id(),
            'verified_at' => now(),
        ]);

        return response()->json([
            'message' => 'Household verified successfully',
            'data' => $household
        ]);
    }
}
