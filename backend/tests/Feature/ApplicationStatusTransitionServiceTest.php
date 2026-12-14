<?php

use App\Enums\ApplicationStatus;
use App\Exceptions\InvalidStatusTransitionException;
use App\Models\Application;
use App\Models\ApplicationStatusLog;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\User;
use App\Services\ApplicationStatusTransitionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function createTestApplication(ApplicationStatus $status = ApplicationStatus::Submitted): Application
{
    $category = ServiceCategory::create([
        'name'      => 'Test Category',
        'is_active' => true,
    ]);

    $service = Service::create([
        'category_id' => $category->id,
        'name'        => 'Test Service',
        'slug'        => 'test-service-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
    ]);

    // Ensure role exists
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

    $user = User::create([
        'name'     => 'Test Citizen',
        'email'    => 'citizen-' . uniqid() . '@test.com',
        'username' => 'citizen-' . uniqid(),
        'password' => bcrypt('password'),
    ]);

    return Application::create([
        'service_id'                    => $service->id,
        'user_id'                       => $user->id,
        'reference_no'                  => 'GS-TEST-' . uniqid(),
        'service_version_at_submission' => 1,
        'status'                        => $status,
        'submitted_at'                  => now(),
        'due_at'                        => now()->addDays(10),
    ]);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

test('allowed transition submitted → in_progress succeeds', function () {
    $application = createTestApplication(ApplicationStatus::Submitted);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    $result = $service->transition($application, ApplicationStatus::InProgress, $actor);

    expect($result->status)->toBe(ApplicationStatus::InProgress);
    expect(ApplicationStatusLog::where('application_id', $application->id)->count())->toBe(1);
});

test('allowed transition in_progress → approved succeeds and sets decided_at', function () {
    $application = createTestApplication(ApplicationStatus::InProgress);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    $result = $service->transition($application, ApplicationStatus::Approved, $actor);

    expect($result->status)->toBe(ApplicationStatus::Approved);
    expect($result->decided_at)->not->toBeNull();
});

test('allowed transition approved → closed sets closed_at and closed_by', function () {
    $application = createTestApplication(ApplicationStatus::Approved);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    $result = $service->transition($application, ApplicationStatus::Closed, $actor);

    expect($result->status)->toBe(ApplicationStatus::Closed);
    expect($result->closed_at)->not->toBeNull();
    expect($result->closed_by)->toBe($actor->id);
});

test('disallowed transition submitted → approved throws InvalidStatusTransitionException', function () {
    $application = createTestApplication(ApplicationStatus::Submitted);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    expect(fn () => $service->transition($application, ApplicationStatus::Approved, $actor))
        ->toThrow(InvalidStatusTransitionException::class);
});

test('disallowed transition cancelled → in_progress throws InvalidStatusTransitionException', function () {
    $application = createTestApplication(ApplicationStatus::Cancelled);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    expect(fn () => $service->transition($application, ApplicationStatus::InProgress, $actor))
        ->toThrow(InvalidStatusTransitionException::class);
});

test('disallowed transition closed → submitted throws InvalidStatusTransitionException', function () {
    $application = createTestApplication(ApplicationStatus::Closed);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    expect(fn () => $service->transition($application, ApplicationStatus::Submitted, $actor))
        ->toThrow(InvalidStatusTransitionException::class);
});

test('status log is written on every valid transition', function () {
    $application = createTestApplication(ApplicationStatus::Submitted);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    $service->transition($application, ApplicationStatus::InProgress, $actor, 'Test note');

    $log = ApplicationStatusLog::where('application_id', $application->id)->first();

    expect($log)->not->toBeNull();
    expect($log->old_status)->toBe('submitted');
    expect($log->new_status)->toBe('in_progress');
    expect($log->note)->toBe('Test note');
    expect($log->changed_by)->toBe($actor->id);
});

test('rejection reason is stored when transitioning to rejected', function () {
    $application = createTestApplication(ApplicationStatus::InProgress);
    $actor       = User::first();
    $service     = app(ApplicationStatusTransitionService::class);

    $result = $service->transition(
        $application,
        ApplicationStatus::Rejected,
        $actor,
        'Rejection note',
        'Missing required documents'
    );

    expect($result->rejection_reason)->toBe('Missing required documents');
    expect($result->decided_at)->not->toBeNull();
});
