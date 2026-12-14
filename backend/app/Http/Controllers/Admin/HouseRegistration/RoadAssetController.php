<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\HouseRegistration\Road\StoreRoadAssetRequest;
use App\Http\Requests\Admin\HouseRegistration\Road\UpdateRoadAssetRequest;
use App\Http\Resources\RoadAssetResource;
use App\Models\Road;
use App\Models\RoadAsset;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoadAssetController extends Controller
{
    use ApiResponse;

    public function index(Request $request, Road $road): JsonResponse
    {
        $query = $road->assets()->latest('id');

        $type = $request->query('type');
        if (is_string($type) && in_array($type, RoadAsset::TYPES, true)) {
            $query->ofType($type);
        }

        $status = $request->query('status');
        if (is_string($status) && in_array($status, RoadAsset::STATUSES, true)) {
            $query->where('status', $status);
        }

        $assets = $query->get();

        return $this->sendResponse(
            RoadAssetResource::collection($assets),
            'Road assets retrieved successfully'
        );
    }

    public function store(StoreRoadAssetRequest $request, Road $road): JsonResponse
    {
        $data = $request->validated();
        $data['status'] = $data['status'] ?? 'active';

        $asset = $road->assets()->create($data);

        return $this->sendResponse(
            new RoadAssetResource($asset),
            'Road asset created successfully',
            201
        );
    }

    public function show(Road $road, RoadAsset $asset): JsonResponse
    {
        $this->assertBelongsToRoad($road, $asset);

        return $this->sendResponse(
            new RoadAssetResource($asset),
            'Road asset retrieved successfully'
        );
    }

    public function update(UpdateRoadAssetRequest $request, Road $road, RoadAsset $asset): JsonResponse
    {
        $this->assertBelongsToRoad($road, $asset);

        $asset->update($request->validated());

        return $this->sendResponse(
            new RoadAssetResource($asset->fresh()),
            'Road asset updated successfully'
        );
    }

    public function destroy(Road $road, RoadAsset $asset): JsonResponse
    {
        $this->assertBelongsToRoad($road, $asset);

        $asset->delete();

        return $this->sendResponse(null, 'Road asset deleted successfully');
    }

    private function assertBelongsToRoad(Road $road, RoadAsset $asset): void
    {
        if ((int) $asset->road_id !== (int) $road->id) {
            abort(404);
        }
    }
}
