<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\BoundaryLandmarkType;
use App\Models\BoundaryLegalStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BoundaryTypeController extends Controller
{
    public function index(): JsonResponse
    {
        $landmarks = BoundaryLandmarkType::where('is_active', true)->get();
        $statuses = BoundaryLegalStatus::where('is_active', true)->get();

        return response()->json([
            'success' => true,
            'data' => [
                'landmark_types' => $landmarks,
                'legal_statuses' => $statuses,
            ],
        ]);
    }

    public function storeLandmarkType(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:150',
            'code'        => 'nullable|string|max:50|unique:boundary_landmark_types,code',
            'icon'        => 'nullable|string|max:50',
            'description' => 'nullable|string|max:255',
        ]);

        if (empty($validated['code'])) {
            $validated['code'] = Str::slug($validated['name'], '_');
        }

        $landmark = BoundaryLandmarkType::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Boundary landmark type created',
            'data'    => $landmark,
        ], 201);
    }

    public function updateLandmarkType(Request $request, int $id): JsonResponse
    {
        $landmark = BoundaryLandmarkType::findOrFail($id);

        $validated = $request->validate([
            'name'        => 'required|string|max:150',
            'code'        => 'nullable|string|max:50|unique:boundary_landmark_types,code,' . $id,
            'icon'        => 'nullable|string|max:50',
            'description' => 'nullable|string|max:255',
        ]);

        if (empty($validated['code'])) {
            $validated['code'] = Str::slug($validated['name'], '_');
        }

        $landmark->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Boundary landmark type updated',
            'data'    => $landmark,
        ]);
    }

    public function destroyLandmarkType(int $id): JsonResponse
    {
        $landmark = BoundaryLandmarkType::findOrFail($id);
        $landmark->delete();

        return response()->json([
            'success' => true,
            'message' => 'Landmark type deleted',
        ]);
    }

    public function updateLegalStatus(Request $request, int $id): JsonResponse
    {
        $status = BoundaryLegalStatus::findOrFail($id);

        $validated = $request->validate([
            'name'        => 'required|string|max:150',
            'code'        => 'nullable|string|max:50|unique:boundary_legal_statuses,code,' . $id,
            'color'       => 'nullable|string|max:20',
            'description' => 'nullable|string|max:255',
        ]);

        if (empty($validated['code'])) {
            $validated['code'] = Str::slug($validated['name'], '_');
        }

        $status->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Boundary legal status updated',
            'data'    => $status,
        ]);
    }

    public function storeLegalStatus(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:150',
            'code'        => 'nullable|string|max:50|unique:boundary_legal_statuses,code',
            'color'       => 'nullable|string|max:20',
            'description' => 'nullable|string|max:255',
        ]);

        if (empty($validated['code'])) {
            $validated['code'] = Str::slug($validated['name'], '_');
        }

        $status = BoundaryLegalStatus::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Boundary legal status created',
            'data'    => $status,
        ], 201);
    }

    public function destroyLegalStatus(int $id): JsonResponse
    {
        $status = BoundaryLegalStatus::findOrFail($id);
        $status->delete();

        return response()->json([
            'success' => true,
            'message' => 'Legal status deleted',
        ]);
    }
}
