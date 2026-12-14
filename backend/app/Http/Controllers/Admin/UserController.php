<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    use ApiResponse;

    /**
     * Return a paginated list of users, optionally filtered by Spatie role.
     *
     * Used by:
     *  - Officer assignment dropdown in AdminApplicationDetail
     *  - Assigned officer filter in AdminApplicationList
     *
     * Query params:
     *   ?role=superadmin   — filter by role name (uses Spatie hasRole scope)
     *   ?per_page=100      — items per page (max 200)
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::query()->with('roles');

        if ($role = $request->input('role')) {
            $query->role($role); // Spatie permission scope
        }

        $perPage   = min((int) $request->input('per_page', 100), 200);
        $paginator = $query->orderBy('name')->paginate($perPage);

        $data = collect($paginator->items())->map(fn (User $u) => [
            'id'    => $u->id,
            'name'  => $u->name,
            'email' => $u->email,
            'roles' => $u->getRoleNames()->toArray(),
        ]);

        return $this->sendPaginated($paginator, $data, 'Users retrieved successfully');
    }
}
