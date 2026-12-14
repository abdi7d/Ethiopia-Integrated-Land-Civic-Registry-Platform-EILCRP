<?php

namespace Tests\Unit\Services;

use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\ResidencyRecord;
use App\Services\QrCodeService;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class QrCodeServiceTest extends TestCase
{
    protected QrCodeService $qrCodeService;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Use fake storage for testing
        Storage::fake('local');
        
        $this->qrCodeService = app(QrCodeService::class);
    }

    public function test_generate_qr_code_creates_file(): void
    {
        // Create a digital identity
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();
        
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000001',
            'qr_token' => 'test-qr-token-uuid',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        // Generate QR code
        $path = $this->qrCodeService->generateQrCode($identity);

        // Assert file was created
        Storage::disk('local')->assertExists('public/' . $path);
        
        // Assert path format is correct
        $this->assertStringContainsString('digital-ids/qr-codes/qr-', $path);
        $this->assertStringEndsWith('.png', $path);
    }

    public function test_generate_qr_code_returns_relative_path(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();
        
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000002',
            'qr_token' => 'test-qr-token-uuid-2',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        $path = $this->qrCodeService->generateQrCode($identity);

        // Path should not include 'public/' prefix
        $this->assertStringNotContainsString('public/', $path);
        $this->assertStringStartsWith('digital-ids/qr-codes/', $path);
    }

    public function test_regenerate_qr_code_deletes_old_file(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();
        
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000003',
            'qr_token' => 'test-qr-token-uuid-3',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        // Generate initial QR code
        $oldPath = $this->qrCodeService->generateQrCode($identity);
        Storage::disk('local')->assertExists('public/' . $oldPath);

        // Update identity with new QR token
        $identity->update(['qr_token' => 'new-qr-token-uuid']);
        $identity->qr_image_path = $oldPath;

        // Regenerate QR code
        $newPath = $this->qrCodeService->regenerateQrCode($identity);

        // Old file should be deleted
        Storage::disk('local')->assertMissing('public/' . $oldPath);
        
        // New file should exist
        Storage::disk('local')->assertExists('public/' . $newPath);
        
        // Paths should be different
        $this->assertNotEquals($oldPath, $newPath);
    }

    public function test_delete_qr_code_removes_file(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();
        
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000004',
            'qr_token' => 'test-qr-token-uuid-4',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        // Generate QR code
        $path = $this->qrCodeService->generateQrCode($identity);
        Storage::disk('local')->assertExists('public/' . $path);

        // Delete QR code
        $result = $this->qrCodeService->deleteQrCode($path);

        // Assert deletion was successful
        $this->assertTrue($result);
        Storage::disk('local')->assertMissing('public/' . $path);
    }

    public function test_delete_qr_code_returns_false_for_nonexistent_file(): void
    {
        $result = $this->qrCodeService->deleteQrCode('nonexistent/path.png');
        
        $this->assertFalse($result);
    }

    public function test_get_qr_code_url_returns_valid_url(): void
    {
        $path = 'digital-ids/qr-codes/qr-1-1234567890.png';
        
        $url = $this->qrCodeService->getQrCodeUrl($path);
        
        // URL should contain the path
        $this->assertStringContainsString($path, $url);
    }
}
