<?php

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\ApplicationFieldValue;
use App\Models\ApplicationNotification;
use App\Models\ApplicationStatusLog;
use App\Models\ApplicationStep;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceIntakeField;
use App\Models\ServiceStep;
use App\Models\User;
use App\Services\ApplicationSubmissionService;
use App\Services\FileUploadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildServiceWithFields(): array
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

    $category = ServiceCategory::create(['name' => 'Test Cat', 'is_active' => true]);
    $service  = Service::create([
        'category_id' => $category->id,
        'name'        => 'Test Service',
        'slug'        => 'test-svc-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
        'days_max'    => 10,
    ]);

    // Add intake fields
    ServiceIntakeField::create([
        'service_id' => $service->id,
        'field_key'  => 'full_name',
        'label'      => 'Full Name',
        'field_type' => 'text',
        'is_required' => true,
        'sort_order'  => 1,
    ]);

    // Add a service step
    ServiceStep::create([
        'service_id' => $service->id,
        'step_order' => 1,
        'title'      => 'Document Submission',
        'step_type'  => 'document_upload',
    ]);

    $user = User::create([
        'name'     => 'Test Citizen',
        'email'    => 'citizen-' . uniqid() . '@test.com',
        'username' => 'citizen-' . uniqid(),
        'password' => bcrypt('password'),
    ]);

    return compact('service', 'user');
}

// ─── Tests ────────────────────────────────────────────────────────────────────

test('ApplicationSubmissionService happy path creates all expected rows', function () {
    Storage::fake('local');

    ['service' => $service, 'user' => $user] = buildServiceWithFields();

    $request = Request::create('/test', 'POST');
    $request->server->set('REMOTE_ADDR', '127.0.0.1');

    $validatedData = [
        'intake_fields' => [
            'full_name' => 'John Doe',
        ],
        'step_documents' => [],
    ];

    $submissionService = app(ApplicationSubmissionService::class);
    $application = $submissionService->submit($service, $user, $validatedData, $request);

    // Application row created
    expect($application)->toBeInstanceOf(Application::class);
    expect($application->status)->toBe(ApplicationStatus::Submitted);
    expect($application->submitted_at)->not->toBeNull();
    expect($application->reference_no)->toStartWith('GS-');

    // Field values created
    expect(ApplicationFieldValue::where('application_id', $application->id)->count())->toBe(1);

    // Application steps created (one per service step)
    expect(ApplicationStep::where('application_id', $application->id)->count())->toBe(1);

    // Status log created
    expect(ApplicationStatusLog::where('application_id', $application->id)->count())->toBe(1);
    $log = ApplicationStatusLog::where('application_id', $application->id)->first();
    expect($log->new_status)->toBe('submitted');
    expect($log->old_status)->toBeNull();

    // Notification created
    expect(ApplicationNotification::where('application_id', $application->id)->count())->toBe(1);
});

test('ApplicationSubmissionService generates unique reference number', function () {
    Storage::fake('local');

    ['service' => $service, 'user' => $user] = buildServiceWithFields();

    $request = Request::create('/test', 'POST');
    $request->server->set('REMOTE_ADDR', '127.0.0.1');

    $validatedData = ['intake_fields' => ['full_name' => 'Jane Doe'], 'step_documents' => []];

    $submissionService = app(ApplicationSubmissionService::class);
    $app1 = $submissionService->submit($service, $user, $validatedData, $request);
    $app2 = $submissionService->submit($service, $user, $validatedData, $request);

    expect($app1->reference_no)->not->toBe($app2->reference_no);
    expect($app1->reference_no)->toMatch('/^GS-\d{8}-\d{5}$/');
});
