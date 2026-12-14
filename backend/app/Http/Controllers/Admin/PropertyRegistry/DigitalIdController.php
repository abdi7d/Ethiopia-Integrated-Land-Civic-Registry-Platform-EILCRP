<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\DigitalIdResource;
use App\Models\DigitalIdentity;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class DigitalIdController extends Controller
{
    use ApiResponse;

    public function index(): JsonResponse
    {
        $identities = DigitalIdentity::with('person')
            ->orderByDesc('issued_at')
            ->paginate(15);

        return $this->sendPaginated($identities, DigitalIdResource::collection($identities->items()));
    }
}
