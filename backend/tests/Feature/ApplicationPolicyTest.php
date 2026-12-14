<?php

use App\Models\Application;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\User;
use App\Enums\ApplicationStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function createCitizen(string $suffix = ''): User
{
    return User::create([
        'name'     => 'Citizen ' . $suffix,
        'email'    => 'citizen' . $suffix . uniqid() . '@test.com',
        'username' => 'citizen' . $suffix . uniqid(),
        'password' => bcrypt('password'),
    ]);
}

function createAdmin(): User
{
    // Ensure the role exists with the correct guard (web, matching the seeder)
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

    $admin = User::create([
        'name'     => 'Admin User',
        'email'    => 'admin' . uniqid() . '@test.com',
        'username' => 'admin' . uniqid(),
        'password' => bcrypt('password'),
    ]);
    $admin->assignRole('superadmin');
    return $admin;
}

function createApplicationForUser(User $user): Application
{
    $category = ServiceCategory::create(['name' => 'Cat ' . uniqid(), 'is_active' => true]);
    $service  = Service::create([
        'category_id' => $category->id,
        'name'        => 'Svc ' . uniqid(),
        'slug'        => 'svc-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
    ]);

    return Application::create([
        'service_id'                    => $service->id,
        'user_id'                       => $user->id,
        'reference_no'                  => 'GS-TEST-' . uniqid(),
        'service_version_at_submission' => 1,
        'status'                        => ApplicationStatus::Submitted,
        'submitted_at'                  => now(),
        'due_at'                        => now()->addDays(10),
    ]);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

test('citizen can view their own application', function () {
    $citizen     = createCitizen('A');
    $application = createApplicationForUser($citizen);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson("/api/citizen/applications/{$application->id}");

    $response->assertStatus(200);
});

test('citizen cannot view another citizens application', function () {
    $citizenA    = createCitizen('A');
    $citizenB    = createCitizen('B');
    $application = createApplicationForUser($citizenA);

    $response = $this->actingAs($citizenB, 'sanctum')
        ->getJson("/api/citizen/applications/{$application->id}");

    $response->assertStatus(403);
});

test('unauthenticated user cannot access citizen applications', function () {
    $citizen     = createCitizen('A');
    $application = createApplicationForUser($citizen);

    $response = $this->getJson("/api/citizen/applications/{$application->id}");

    $response->assertStatus(401);
});

test('admin can view any application', function () {
    $citizen     = createCitizen('A');
    $admin       = createAdmin();
    $application = createApplicationForUser($citizen);

    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/applications/{$application->id}");

    $response->assertStatus(200);
});

test('citizen cannot access admin application endpoints', function () {
    $citizen     = createCitizen('A');
    $application = createApplicationForUser($citizen);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson("/api/admin/applications/{$application->id}");

    $response->assertStatus(403);
});
