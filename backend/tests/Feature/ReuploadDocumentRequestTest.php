<?php

use App\Enums\ApplicationStatus;
use App\Enums\DocumentReviewStatus;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationStep;
use App\Models\Document;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceStep;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeReuploadCitizen(): User
{
    return User::create([
        'name'     => 'Citizen',
        'email'    => 'citizen' . uniqid() . '@test.com',
        'username' => 'citizen' . uniqid(),
        'password' => bcrypt('password'),
    ]);
}

function makeReuploadSetup(User $citizen, DocumentReviewStatus $reviewStatus = DocumentReviewStatus::RequiresReupload): array
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);

    $category = ServiceCategory::create(['name' => 'Cat', 'is_active' => true]);
    $service  = Service::create([
        'category_id' => $category->id,
        'name'        => 'Test Service',
        'slug'        => 'test-svc-' . uniqid(),
        'is_active'   => true,
        'version'     => 1,
    ]);

    $serviceStep = ServiceStep::create([
        'service_id'  => $service->id,
        'title'       => 'Step 1',
        'step_type'   => 'submission',
        'step_order'  => 1,
        'is_optional' => false,
    ]);

    $document = Document::create([
        'name'               => 'ID Document',
        'code'               => 'ID-' . uniqid(),
        'allowed_file_types' => ['pdf', 'jpg'],
        'max_file_size_kb'   => 2048,
        'is_active'          => true,
        'is_uploadable'      => true,
    ]);

    $application = Application::create([
        'service_id'                    => $service->id,
        'user_id'                       => $citizen->id,
        'reference_no'                  => 'GS-TEST-' . uniqid(),
        'service_version_at_submission' => 1,
        'status'                        => ApplicationStatus::AwaitingCitizen,
        'submitted_at'                  => now(),
    ]);

    $appStep = ApplicationStep::create([
        'application_id'  => $application->id,
        'service_step_id' => $serviceStep->id,
        'status'          => \App\Enums\ApplicationStepStatus::AwaitingCitizen,
    ]);

    $appDocument = ApplicationDocument::create([
        'application_id'      => $application->id,
        'document_id'         => $document->id,
        'application_step_id' => $appStep->id,
        'storage_disk'        => 'local',
        'file_path'           => 'test/original.pdf',
        'original_filename'   => 'original.pdf',
        'mime_type'           => 'application/pdf',
        'file_size_bytes'     => 1024,
        'review_status'       => $reviewStatus,
    ]);

    return compact('application', 'appDocument', 'document');
}

// ─── Tests ────────────────────────────────────────────────────────────────────

it('rejects a PHP file renamed to .jpg via server-side MIME check', function () {
    Storage::fake('local');

    $citizen = makeReuploadCitizen();
    ['appDocument' => $appDocument] = makeReuploadSetup($citizen);

    // Create a PHP file with .jpg extension using a real temp file
    // getMimeType() reads actual file bytes and should detect text/plain or text/x-php
    $tmpFile = tempnam(sys_get_temp_dir(), 'phptest_');
    file_put_contents($tmpFile, '<?php echo "malicious"; ?>');
    $fakeFile = new \Illuminate\Http\UploadedFile(
        $tmpFile,
        'malicious.jpg',
        'image/jpeg',
        null,
        true
    );

    $response = $this->actingAs($citizen, 'sanctum')
        ->call('PUT', "/api/citizen/application-documents/{$appDocument->id}/reupload", [], [], [
            'file' => $fakeFile,
        ], ['HTTP_ACCEPT' => 'application/json']);

    // The server-side getMimeType() detects text/plain or text/x-php
    // which doesn't match allowed types [pdf, jpg] → should be 422
    $response->assertStatus(422);
    $data = $response->json();
    expect($data)->toHaveKey('errors');
});

it('returns 403 when citizen tries to re-upload a document they do not own', function () {
    Storage::fake('local');

    $citizen  = makeReuploadCitizen();
    $otherCitizen = makeReuploadCitizen();
    ['appDocument' => $appDocument] = makeReuploadSetup($citizen);

    $validFile = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

    // Other citizen tries to re-upload citizen's document
    $response = $this->actingAs($otherCitizen, 'sanctum')
        ->putJson("/api/citizen/application-documents/{$appDocument->id}/reupload", [
            'file' => $validFile,
        ]);

    $response->assertStatus(403);
});

it('returns 403 when document is not in requires_reupload status', function () {
    Storage::fake('local');

    $citizen = makeReuploadCitizen();
    // Create document with 'pending' status instead of 'requires_reupload'
    ['appDocument' => $appDocument] = makeReuploadSetup($citizen, DocumentReviewStatus::Pending);

    $validFile = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

    $response = $this->actingAs($citizen, 'sanctum')
        ->putJson("/api/citizen/application-documents/{$appDocument->id}/reupload", [
            'file' => $validFile,
        ]);

    $response->assertStatus(403);
});

it('returns 403 when document is in accepted status', function () {
    Storage::fake('local');

    $citizen = makeReuploadCitizen();
    ['appDocument' => $appDocument] = makeReuploadSetup($citizen, DocumentReviewStatus::Accepted);

    $validFile = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

    $response = $this->actingAs($citizen, 'sanctum')
        ->putJson("/api/citizen/application-documents/{$appDocument->id}/reupload", [
            'file' => $validFile,
        ]);

    $response->assertStatus(403);
});

it('returns 422 when no file is provided', function () {
    $citizen = makeReuploadCitizen();
    ['appDocument' => $appDocument] = makeReuploadSetup($citizen);

    $response = $this->actingAs($citizen, 'sanctum')
        ->putJson("/api/citizen/application-documents/{$appDocument->id}/reupload", []);

    $response->assertStatus(422);
    $response->assertJsonValidationErrors(['file']);
});
