<?php

use App\Services\FileUploadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

test('FileUploadService rejects a PHP file renamed to jpg via server-side MIME detection', function () {
    Storage::fake('local');

    $service = app(FileUploadService::class);

    // Create a temp file with PHP content but .jpg extension
    $tmpFile = tempnam(sys_get_temp_dir(), 'test_');
    file_put_contents($tmpFile, '<?php echo "malicious"; ?>');

    $uploadedFile = new UploadedFile(
        $tmpFile,
        'photo.jpg',        // Client-supplied name (spoofed)
        'image/jpeg',       // Client-supplied MIME (spoofed)
        null,
        true                // test mode
    );

    // Server-side getMimeType() detects text/x-php or text/plain, not image/jpeg
    $allowedMimes = ['image/jpeg', 'image/png'];

    expect(fn () => $service->storeIntakeFile($uploadedFile, 'local', $allowedMimes))
        ->toThrow(\InvalidArgumentException::class);

    @unlink($tmpFile);
});

test('FileUploadService accepts all MIME types when allowedMimes is empty', function () {
    Storage::fake('local');

    $service = app(FileUploadService::class);
    $file    = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

    $result = $service->storeIntakeFile($file, 'local', []);

    expect($result)->toHaveKeys(['storage_disk', 'file_path', 'original_filename', 'mime_type', 'file_size_bytes']);
    expect($result['storage_disk'])->toBe('local');
    expect($result['original_filename'])->toBe('document.pdf');
});

test('FileUploadService returns correct metadata structure', function () {
    Storage::fake('local');

    $service = app(FileUploadService::class);
    // Use a regular fake file instead of image() which requires GD extension
    $file = UploadedFile::fake()->create('document.pdf', 50, 'application/pdf');

    $result = $service->storeDocumentFile($file, 'local', []);

    expect($result['storage_disk'])->toBe('local');
    expect($result['file_path'])->toStartWith('application-docs/');
    expect($result['original_filename'])->toBe('document.pdf');
    expect($result['file_size_bytes'])->toBeInt();
});
