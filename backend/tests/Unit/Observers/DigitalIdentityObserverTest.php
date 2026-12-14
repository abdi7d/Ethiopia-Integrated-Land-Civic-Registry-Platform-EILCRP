<?php

namespace Tests\Unit\Observers;

use App\Models\DigitalIdentity;
use App\Models\Person;
use App\Models\ResidencyRecord;
use App\Services\QrCodeService;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DigitalIdentityObserverTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        
        // Use fake storage for testing
        Storage::fake('local');
    }

    public function test_qr_code_is_generated_on_digital_identity_creation(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();

        // Create digital identity
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000001',
            'qr_token' => 'test-qr-token-uuid',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        // Refresh to get the updated qr_image_path
        $identity->refresh();

        // Assert QR code path was set
        $this->assertNotNull($identity->qr_image_path);
        $this->assertStringContainsString('digital-ids/qr-codes/qr-', $identity->qr_image_path);
        
        // Assert file exists in storage
        Storage::disk('local')->assertExists('public/' . $identity->qr_image_path);
    }

    public function test_qr_code_is_regenerated_when_qr_token_changes(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();

        // Create digital identity
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000002',
            'qr_token' => 'test-qr-token-uuid',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        $identity->refresh();
        $oldPath = $identity->qr_image_path;

        // Update QR token
        $identity->update(['qr_token' => 'new-qr-token-uuid']);
        $identity->refresh();

        // Assert new QR code was generated
        $this->assertNotNull($identity->qr_image_path);
        $this->assertNotEquals($oldPath, $identity->qr_image_path);
        
        // Old file should be deleted
        Storage::disk('local')->assertMissing('public/' . $oldPath);
        
        // New file should exist
        Storage::disk('local')->assertExists('public/' . $identity->qr_image_path);
    }

    public function test_qr_code_is_deleted_when_digital_identity_is_deleted(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();

        // Create digital identity
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000003',
            'qr_token' => 'test-qr-token-uuid',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        $identity->refresh();
        $qrPath = $identity->qr_image_path;

        // Verify file exists
        Storage::disk('local')->assertExists('public/' . $qrPath);

        // Delete digital identity
        $identity->delete();

        // Assert QR code file was deleted
        Storage::disk('local')->assertMissing('public/' . $qrPath);
    }

    public function test_digital_identity_creation_continues_if_qr_generation_fails(): void
    {
        $person = Person::factory()->create();
        $residencyRecord = ResidencyRecord::factory()->create();

        // Mock the QrCodeService to throw an exception
        $this->mock(QrCodeService::class, function ($mock) {
            $mock->shouldReceive('generateQrCode')
                ->andThrow(new \Exception('QR generation failed'));
        });

        // Digital identity creation should still succeed
        $identity = DigitalIdentity::create([
            'person_id' => $person->id,
            'residency_record_id' => $residencyRecord->id,
            'resident_id_number' => 'ET-AA-2024-00000004',
            'qr_token' => 'test-qr-token-uuid',
            'status' => 'active',
            'issued_at' => now(),
            'expires_at' => now()->addYears(5),
        ]);

        // Identity should be created even if QR generation fails
        $this->assertNotNull($identity->id);
    }
}
