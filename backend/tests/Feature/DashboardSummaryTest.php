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

function makeSummaryCitizen(): User
{
    return User::create([
        'name'     => 'Summary Citizen',
        'email'    => 'summary' . uniqid() . '@test.com',
        'username' => 'summary' . uniqid(),
        'password' => bcrypt('password'),
    ]);
}

function makeSummaryService(): Service
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $category = ServiceCategory::create(['name' => 'Cat', 'is_active' => true]);
    return Service::create([
        'category_id' => $category->id,
        'name'        => 'Summary Service',
        'slug'        => 'summary-svc-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
    ]);
}

function makeSummaryApp(User $citizen, Service $service, ApplicationStatus $status, ?string $decidedAt = null): Application
{
    return Application::create([
        'service_id'                    => $service->id,
        'user_id'                       => $citizen->id,
        'reference_no'                  => 'GS-SUM-' . uniqid(),
        'service_version_at_submission' => 1,
        'status'                        => $status,
        'submitted_at'                  => now()->toDateTimeString(),
        'decided_at'                    => $decidedAt,
    ]);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

it('returns correct active_count for active statuses', function () {
    $citizen = makeSummaryCitizen();
    $service = makeSummaryService();

    // Active statuses
    makeSummaryApp($citizen, $service, ApplicationStatus::Submitted);
    makeSummaryApp($citizen, $service, ApplicationStatus::InProgress);
    makeSummaryApp($citizen, $service, ApplicationStatus::AwaitingCitizen);
    makeSummaryApp($citizen, $service, ApplicationStatus::UnderReview);

    // Non-active (terminal)
    makeSummaryApp($citizen, $service, ApplicationStatus::Approved);
    makeSummaryApp($citizen, $service, ApplicationStatus::Rejected);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/dashboard/summary');

    $response->assertStatus(200);
    $response->assertJsonPath('data.active_count', 4);
});

it('returns correct pending_actions_count for awaiting_citizen status', function () {
    $citizen = makeSummaryCitizen();
    $service = makeSummaryService();

    makeSummaryApp($citizen, $service, ApplicationStatus::AwaitingCitizen);
    makeSummaryApp($citizen, $service, ApplicationStatus::AwaitingCitizen);
    makeSummaryApp($citizen, $service, ApplicationStatus::Submitted); // not pending action

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/dashboard/summary');

    $response->assertStatus(200);
    $response->assertJsonPath('data.pending_actions_count', 2);
});

it('returns correct approved_today_count for applications approved today', function () {
    $citizen = makeSummaryCitizen();
    $service = makeSummaryService();

    // Approved today
    makeSummaryApp($citizen, $service, ApplicationStatus::Approved, now()->toDateTimeString());
    makeSummaryApp($citizen, $service, ApplicationStatus::Approved, now()->toDateTimeString());

    // Approved yesterday — should NOT count
    makeSummaryApp($citizen, $service, ApplicationStatus::Approved, now()->subDay()->toDateTimeString());

    // Not approved
    makeSummaryApp($citizen, $service, ApplicationStatus::Submitted);

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/dashboard/summary');

    $response->assertStatus(200);
    $response->assertJsonPath('data.approved_today_count', 2);
});

it('returns zeros when citizen has no applications', function () {
    $citizen = makeSummaryCitizen();

    $response = $this->actingAs($citizen, 'sanctum')
        ->getJson('/api/citizen/dashboard/summary');

    $response->assertStatus(200);
    $response->assertJsonPath('data.active_count', 0);
    $response->assertJsonPath('data.pending_actions_count', 0);
    $response->assertJsonPath('data.approved_today_count', 0);
});

it('does not count other citizens applications in the summary', function () {
    $citizen1 = makeSummaryCitizen();
    $citizen2 = makeSummaryCitizen();
    $service  = makeSummaryService();

    // Citizen 2 has active applications — should not appear in citizen 1's summary
    makeSummaryApp($citizen2, $service, ApplicationStatus::Submitted);
    makeSummaryApp($citizen2, $service, ApplicationStatus::InProgress);

    $response = $this->actingAs($citizen1, 'sanctum')
        ->getJson('/api/citizen/dashboard/summary');

    $response->assertStatus(200);
    $response->assertJsonPath('data.active_count', 0);
});

it('requires authentication', function () {
    $response = $this->getJson('/api/citizen/dashboard/summary');
    $response->assertStatus(401);
});
