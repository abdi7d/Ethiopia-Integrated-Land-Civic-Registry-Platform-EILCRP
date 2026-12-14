<?php

use App\Enums\ApplicationStatus;
use App\Enums\ApplicationStepStatus;
use App\Enums\DocumentReviewStatus;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationStep;
use App\Models\Document;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceStep;
use App\Models\StepDocument;
use App\Models\User;
use App\Services\DocumentReviewService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('accepting all required documents on a step marks the step as completed', function () {
    // Setup
    $category = ServiceCategory::create(['name' => 'Cat', 'is_active' => true]);
    $service  = Service::create([
        'category_id' => $category->id, 'name' => 'Svc', 'slug' => 'svc-' . uniqid(),
        'is_active' => true, 'version' => 1,
    ]);
    $serviceStep = ServiceStep::create([
        'service_id' => $service->id, 'step_order' => 1,
        'title' => 'Step 1', 'step_type' => 'document_upload',
    ]);
    $document = Document::create([
        'name' => 'ID Card', 'code' => 'ID_' . uniqid(),
        'is_uploadable' => true, 'is_active' => true,
    ]);
    // Attach document to step as required
    StepDocument::create([
        'step_id' => $serviceStep->id, 'document_id' => $document->id, 'is_required' => true,
    ]);

    $user = User::create([
        'name' => 'Citizen', 'email' => 'c' . uniqid() . '@t.com',
        'username' => 'c' . uniqid(), 'password' => bcrypt('p'),
    ]);
    $application = Application::create([
        'service_id' => $service->id, 'user_id' => $user->id,
        'reference_no' => 'GS-TEST-' . uniqid(),
        'service_version_at_submission' => 1,
        'status' => ApplicationStatus::InProgress,
        'submitted_at' => now(), 'due_at' => now()->addDays(10),
    ]);
    $appStep = ApplicationStep::create([
        'application_id' => $application->id,
        'service_step_id' => $serviceStep->id,
        'status' => ApplicationStepStatus::InProgress,
    ]);
    $appDoc = ApplicationDocument::create([
        'application_id' => $application->id,
        'document_id' => $document->id,
        'application_step_id' => $appStep->id,
        'storage_disk' => 'local',
        'file_path' => 'test/path.pdf',
        'original_filename' => 'id.pdf',
        'review_status' => DocumentReviewStatus::Pending,
    ]);

    $reviewer = User::create([
        'name' => 'Officer', 'email' => 'o' . uniqid() . '@t.com',
        'username' => 'o' . uniqid(), 'password' => bcrypt('p'),
    ]);

    // Act
    $reviewService = app(DocumentReviewService::class);
    $reviewService->review($appDoc, DocumentReviewStatus::Accepted, $reviewer);

    // Assert step is now completed
    $appStep->refresh();
    expect($appStep->status)->toBe(ApplicationStepStatus::Completed);
    expect($appStep->completed_at)->not->toBeNull();
});

test('rejecting a document does not complete the step', function () {
    $category = ServiceCategory::create(['name' => 'Cat2', 'is_active' => true]);
    $service  = Service::create([
        'category_id' => $category->id, 'name' => 'Svc2', 'slug' => 'svc2-' . uniqid(),
        'is_active' => true, 'version' => 1,
    ]);
    $serviceStep = ServiceStep::create([
        'service_id' => $service->id, 'step_order' => 1,
        'title' => 'Step 1', 'step_type' => 'document_upload',
    ]);
    $document = Document::create([
        'name' => 'Passport', 'code' => 'PP_' . uniqid(),
        'is_uploadable' => true, 'is_active' => true,
    ]);
    StepDocument::create([
        'step_id' => $serviceStep->id, 'document_id' => $document->id, 'is_required' => true,
    ]);

    $user = User::create([
        'name' => 'Citizen2', 'email' => 'c2' . uniqid() . '@t.com',
        'username' => 'c2' . uniqid(), 'password' => bcrypt('p'),
    ]);
    $application = Application::create([
        'service_id' => $service->id, 'user_id' => $user->id,
        'reference_no' => 'GS-TEST2-' . uniqid(),
        'service_version_at_submission' => 1,
        'status' => ApplicationStatus::InProgress,
        'submitted_at' => now(), 'due_at' => now()->addDays(10),
    ]);
    $appStep = ApplicationStep::create([
        'application_id' => $application->id,
        'service_step_id' => $serviceStep->id,
        'status' => ApplicationStepStatus::InProgress,
    ]);
    $appDoc = ApplicationDocument::create([
        'application_id' => $application->id,
        'document_id' => $document->id,
        'application_step_id' => $appStep->id,
        'storage_disk' => 'local',
        'file_path' => 'test/path2.pdf',
        'original_filename' => 'passport.pdf',
        'review_status' => DocumentReviewStatus::Pending,
    ]);

    $reviewer = User::create([
        'name' => 'Officer2', 'email' => 'o2' . uniqid() . '@t.com',
        'username' => 'o2' . uniqid(), 'password' => bcrypt('p'),
    ]);

    $reviewService = app(DocumentReviewService::class);
    $reviewService->review($appDoc, DocumentReviewStatus::Rejected, $reviewer, 'Document unclear');

    $appStep->refresh();
    expect($appStep->status)->toBe(ApplicationStepStatus::InProgress); // Not completed
});
