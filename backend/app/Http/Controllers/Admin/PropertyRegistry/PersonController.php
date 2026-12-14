<?php

namespace App\Http\Controllers\Admin\PropertyRegistry;

use App\Http\Controllers\Controller;
use App\Http\Resources\PersonResource;
use App\Models\Person;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PersonController extends Controller
{
    use ApiResponse;

    public function index(): JsonResponse
    {
        $search = request('search');
        $query = Person::query();

        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('middle_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('fayda_fin', 'like', "%{$search}%");
            });
        }

        $persons = $query->paginate(15);
        return $this->sendPaginated($persons, PersonResource::collection($persons->items()));
    }

    public function show(Person $person): JsonResponse
    {
        $person->load(['digitalIdentity', 'residencyRecords.property', 'propertyOwnerships.property']);
        return $this->sendResponse(new PersonResource($person), 'Person retrieved successfully');
    }
}
