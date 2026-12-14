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

function makeStatusTransitionSetup(): array
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

    $admin = User::create([
        'name'     => 'Admin',
        'email'    => 'admin' . uniqid() . '@test.com',
        'username' => 'admin' . uniqid(),
        'password' => bcrypt('password'),
    ]);
    $admin->assignRole('superadmin');

    $citizen = User::create([
        'name'     => 'Citizen',
        'email'    => 'citizen' . uniqid() . '@test.com',
        'username' => 'citizen' . uniqid(),
        'password' => bcrypt('password'),
    ]);

    $category = ServiceCategory::create(['name' => 'Cat', 'is_active' => true]);
    $service  = Service::create([
        'category_id' => $category->id,
        'name'        => 'Test Service',
        'slug'        => 'test-svc-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
    ]);

    $application = Application::create([
        'service_id'                    => $service->id,
        'user_id'                       => $citizen->id,
        'reference_no'                  => 'GS-TEST-' . uniqid(),
        'service_version_at_submission' => 1,
        'status'                        => ApplicationStatus::Submitted,
        'submitted_at'                  => now(),
    ]);

    return compact('admin', 'citizen', 'application');
}

// ─── Tests ────────────────────────────────────────────────────────────────────

it('rejects a status transition not in allowedTransitions() with HTTP 422', function () {
    ['admin' => $admin, 'application' => $application] = makeStatusTransitionSetup();

    // submitted → approved is NOT in allowedTransitions() for submitted
    // (submitted can only go to in_progress or cancelled)
    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/applications/{$application->id}/transition", [
            'status' => 'approved',
        ]);

    $response->assertStatus(422);
    $response->assertJsonValidationErrors(['status']);
});

it('rejects transition to closed from submitted with HTTP 422', function () {
    ['admin' => $admin, 'application' => $application] = makeStatusTransitionSetup();

    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/applications/{$application->id}/transition", [
            'status' => 'closed',
        ]);

    $response->assertStatus(422);
    $response->assertJsonValidationErrors(['status']);
});

it('allows a valid transition from submitted to in_progress', function () {
    ['admin' => $admin, 'application' => $application] = makeStatusTransitionSetup();

    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/applications/{$application->id}/transition", [
            'status' => 'in_progress',
        ]);

    $response->assertStatus(200);
    expect($application->fresh()->status->value)->toBe('in_progress');
});

it('allows a valid transition from submitted to cancelled', function () {
    ['admin' => $admin, 'application' => $application] = makeStatusTransitionSetup();

    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/applications/{$application->id}/transition", [
            'status' => 'cancelled',
        ]);

    $response->assertStatus(200);
    expect($application->fresh()->status->value)->toBe('cancelled');
});

it('requires rejection_reason when transitioning to rejected', function () {
    ['admin' => $admin, 'application' => $application] = makeStatusTransitionSetup();

    // First move to in_progress
    $application->update(['status' => ApplicationStatus::InProgress]);

    // Try to reject without rejection_reason
    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/applications/{$application->id}/transition", [
            'status' => 'rejected',
        ]);

    $response->assertStatus(422);
    $response->assertJsonValidationErrors(['rejection_reason']);
});

it('blocks transitions from terminal states', function () {
    ['admin' => $admin, 'application' => $application] = makeStatusTransitionSetup();

    // Set to cancelled (terminal)
    $application->update(['status' => ApplicationStatus::Cancelled]);

    $response = $this->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/applications/{$application->id}/transition", [
            'status' => 'submitted',
        ]);

    $response->assertStatus(422);
    $response->assertJsonValidationErrors(['status']);
});
