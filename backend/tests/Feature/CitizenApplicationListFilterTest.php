<?php

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeFilterTestCitizen(): User
{
    return User::create([
        'name'     => 'Filter Citizen',
        'email'    => 'filter' . uniqid() . '@test.com',
        'username' => 'filter' . uniqid(),
        'password' => bcrypt('password'),
    ]);
}

function makeFilterTestService(): Service
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $category = ServiceCategory::create(['name' => 'Cat', 'is_active' => true]);
    return Service::create([
        'category_id' => $category->id,
        'name'        => 'Filter Service',
        'slug'        => 'filter-svc-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
    ]);
}

function makeFilterApp(User $citizen, Service $service, ApplicationStatus $status, ?string $submittedAt = null): Application
{
    return Application::create([
        'service_id'                    => $service->id,
        'user_id'                       => $citizen->id,
        'reference_no'                  => 'GS-FILTER-' . uniqid(),
        'service_version_at_submission' => 1,
        'status'                        => $status,
        'submitted_at'                  => $submittedAt ?? now()->toDateTimeString(),
    ]);
}

// ─── Status filter tests ──────────────────────────────────────────────────────

it('returns only submitted applications when status=submitted filter is applied', function () {
    $citizen = makeFilterTestCitizen();
    $service = makeFilterTestService();

    $submitted   = makeFilterApp($citizen, $service, ApplicationStatus::Submitted);
    $inProgress  = makeFilterApp($citizen, $service, ApplicationStatus::InProgress);
    $approved    = makeFilterApp($citizen, $service, ApplicationStatus::Approved);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/applications?status=submitted');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($submitted->id);
    expect($ids)->not->toContain($inProgress->id);
    expect($ids)->not->toContain($approved->id);
});

it('returns only approved applications when status=approved filter is applied', function () {
    $citizen = makeFilterTestCitizen();
    $service = makeFilterTestService();

    $submitted = makeFilterApp($citizen, $service, ApplicationStatus::Submitted);
    $approved  = makeFilterApp($citizen, $service, ApplicationStatus::Approved);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/applications?status=approved');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($approved->id);
    expect($ids)->not->toContain($submitted->id);
});

it('returns all applications when no status filter is applied', function () {
    $citizen = makeFilterTestCitizen();
    $service = makeFilterTestService();

    $app1 = makeFilterApp($citizen, $service, ApplicationStatus::Submitted);
    $app2 = makeFilterApp($citizen, $service, ApplicationStatus::Approved);
    $app3 = makeFilterApp($citizen, $service, ApplicationStatus::Rejected);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/applications');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($app1->id);
    expect($ids)->toContain($app2->id);
    expect($ids)->toContain($app3->id);
});

// ─── Date range filter tests ──────────────────────────────────────────────────

it('returns only applications submitted within date_from range', function () {
    $citizen = makeFilterTestCitizen();
    $service = makeFilterTestService();

    $old  = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-01-15 10:00:00');
    $new  = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-06-15 10:00:00');

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/applications?date_from=2024-06-01');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($new->id);
    expect($ids)->not->toContain($old->id);
});

it('returns only applications submitted within date_to range', function () {
    $citizen = makeFilterTestCitizen();
    $service = makeFilterTestService();

    $old  = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-01-15 10:00:00');
    $new  = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-06-15 10:00:00');

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/applications?date_to=2024-03-01');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($old->id);
    expect($ids)->not->toContain($new->id);
});

it('returns only applications within date_from and date_to range', function () {
    $citizen = makeFilterTestCitizen();
    $service = makeFilterTestService();

    $before = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-01-01 10:00:00');
    $within = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-05-15 10:00:00');
    $after  = makeFilterApp($citizen, $service, ApplicationStatus::Submitted, '2024-12-01 10:00:00');

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/applications?date_from=2024-04-01&date_to=2024-06-30');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($within->id);
    expect($ids)->not->toContain($before->id);
    expect($ids)->not->toContain($after->id);
});

it('does not return other citizens applications', function () {
    $citizen1 = makeFilterTestCitizen();
    $citizen2 = makeFilterTestCitizen();
    $service  = makeFilterTestService();

    $app1 = makeFilterApp($citizen1, $service, ApplicationStatus::Submitted);
    $app2 = makeFilterApp($citizen2, $service, ApplicationStatus::Submitted);

    $response = $this->actingAs($citizen1, 'sanctum')
        ->getJson('/api/citizen/applications');

    $response->assertStatus(200);
    $ids = collect($response->json('data'))->pluck('id')->toArray();

    expect($ids)->toContain($app1->id);
    expect($ids)->not->toContain($app2->id);
});
