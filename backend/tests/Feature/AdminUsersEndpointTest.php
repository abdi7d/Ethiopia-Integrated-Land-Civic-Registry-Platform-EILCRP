<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

if (! function_exists('makeAdminUser')) {
    function makeAdminUser(): User
    {
        Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $admin = User::create([
            'name'     => 'Admin',
            'email'    => 'admin' . uniqid() . '@test.com',
            'username' => 'admin' . uniqid(),
            'password' => bcrypt('password'),
        ]);
        $admin->assignRole('superadmin');
        return $admin;
    }
}

if (! function_exists('makeRegularUser')) {
    function makeRegularUser(): User
    {
        return User::create([
            'name'     => 'Citizen',
            'email'    => 'citizen' . uniqid() . '@test.com',
            'username' => 'citizen' . uniqid(),
            'password' => bcrypt('password'),
        ]);
    }
}

// ─── Tests ────────────────────────────────────────────────────────────────────

it('returns 403 for unauthenticated requests', function () {
    $response = $this->getJson('/api/admin/users');
    $response->assertStatus(401);
});

it('returns 403 for non-admin (citizen) users', function () {
    $citizen = makeRegularUser();

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/admin/users');

    $response->assertStatus(403);
});

it('returns paginated list of users for admin', function () {
    $admin = makeAdminUser();

    $response = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/admin/users');

    $response->assertStatus(200);
    $response->assertJsonStructure([
        'data' => [['id', 'name', 'email', 'roles']],
        'meta' => ['current_page', 'total', 'per_page'],
    ]);
});

it('filters users by role when role param is provided', function () {
    $admin = makeAdminUser();

    // Create a regular user (no superadmin role)
    $citizen = makeRegularUser();

    $response = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/admin/users?role=superadmin');

    $response->assertStatus(200);
    $data = $response->json('data');

    // All returned users should have the superadmin role
    foreach ($data as $user) {
        expect($user['roles'])->toContain('superadmin');
    }

    // Citizen should not be in the results
    $ids = collect($data)->pluck('id')->toArray();
    expect($ids)->not->toContain($citizen->id);
});

it('returns all users when no role filter is provided', function () {
    $admin   = makeAdminUser();
    $citizen = makeRegularUser();

    $response = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/admin/users');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($admin->id);
    expect($ids)->toContain($citizen->id);
});

it('respects per_page parameter', function () {
    $admin = makeAdminUser();

    // Create several users
    for ($i = 0; $i < 5; $i++) {
        makeRegularUser();
    }

    $response = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/admin/users?per_page=3');

    $response->assertStatus(200);
    expect(count($response->json('data')))->toBeLessThanOrEqual(3);
    $response->assertJsonPath('meta.per_page', 3);
});
