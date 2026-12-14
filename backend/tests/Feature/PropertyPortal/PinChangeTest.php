<?php

namespace Tests\Feature\PropertyPortal;

use App\Models\Property;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PinChangeTest extends TestCase
{
    use RefreshDatabase;

    protected Property $property;
    protected string $defaultPin = '123456';

    protected function setUp(): void
    {
        parent::setUp();

        // Create a test property with default PIN
        $this->property = Property::factory()->create([
            'portal_username' => 'test-property',
            'portal_password' => Hash::make($this->defaultPin),
            'metadata' => [
                'pin_changed' => false,
            ],
        ]);
    }

    public function test_login_returns_requires_pin_change_flag_when_pin_not_changed()
    {
        $response = $this->postJson('/api/property-portal/login', [
            'username' => 'test-property',
            'pin' => $this->defaultPin,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'requires_pin_change' => true,
        ]);
    }

    public function test_login_returns_requires_pin_change_false_when_pin_changed()
    {
        $this->property->update([
            'metadata' => [
                'pin_changed' => true,
            ],
        ]);

        $response = $this->postJson('/api/property-portal/login', [
            'username' => 'test-property',
            'pin' => $this->defaultPin,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'requires_pin_change' => false,
        ]);
    }

    public function test_change_pin_with_valid_credentials()
    {
        $token = $this->property->createToken('test')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer $token",
        ])->postJson('/api/property-portal/change-pin', [
            'old_pin' => $this->defaultPin,
            'new_pin' => 'NewPin123',
            'new_pin_confirmation' => 'NewPin123',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'message' => 'PIN changed successfully.',
        ]);
        $response->assertJsonStructure(['token']);

        // Verify PIN was updated
        $this->property->refresh();
        $this->assertTrue(Hash::check('NewPin123', $this->property->portal_password));
        $this->assertTrue($this->property->metadata['pin_changed']);
    }

    public function test_change_pin_with_incorrect_old_pin()
    {
        $token = $this->property->createToken('test')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer $token",
        ])->postJson('/api/property-portal/change-pin', [
            'old_pin' => 'WrongPin',
            'new_pin' => 'NewPin123',
            'new_pin_confirmation' => 'NewPin123',
        ]);

        $response->assertStatus(422);
        $response->assertJson([
            'message' => 'Current PIN is incorrect.',
        ]);
    }

    public function test_change_pin_with_mismatched_confirmation()
    {
        $token = $this->property->createToken('test')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer $token",
        ])->postJson('/api/property-portal/change-pin', [
            'old_pin' => $this->defaultPin,
            'new_pin' => 'NewPin123',
            'new_pin_confirmation' => 'DifferentPin',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['new_pin_confirmation']);
    }

    public function test_change_pin_with_same_as_old_pin()
    {
        $token = $this->property->createToken('test')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer $token",
        ])->postJson('/api/property-portal/change-pin', [
            'old_pin' => $this->defaultPin,
            'new_pin' => $this->defaultPin,
            'new_pin_confirmation' => $this->defaultPin,
        ]);

        $response->assertStatus(422);
        $response->assertJson([
            'message' => 'New PIN must be different from current PIN.',
        ]);
    }

    public function test_change_pin_with_invalid_format()
    {
        $token = $this->property->createToken('test')->plainTextToken;

        $response = $this->withHeaders([
            'Authorization' => "Bearer $token",
        ])->postJson('/api/property-portal/change-pin', [
            'old_pin' => $this->defaultPin,
            'new_pin' => 'New@Pin!', // Invalid characters
            'new_pin_confirmation' => 'New@Pin!',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['new_pin']);
    }

    public function test_change_pin_requires_authentication()
    {
        $response = $this->postJson('/api/property-portal/change-pin', [
            'old_pin' => $this->defaultPin,
            'new_pin' => 'NewPin123',
            'new_pin_confirmation' => 'NewPin123',
        ]);

        $response->assertStatus(401);
    }

    public function test_new_token_works_after_pin_change()
    {
        $oldToken = $this->property->createToken('test')->plainTextToken;

        $changeResponse = $this->withHeaders([
            'Authorization' => "Bearer $oldToken",
        ])->postJson('/api/property-portal/change-pin', [
            'old_pin' => $this->defaultPin,
            'new_pin' => 'NewPin123',
            'new_pin_confirmation' => 'NewPin123',
        ]);

        $newToken = $changeResponse->json('token');

        // Verify new token works
        $response = $this->withHeaders([
            'Authorization' => "Bearer $newToken",
        ])->postJson('/api/property-portal/logout');

        $response->assertStatus(200);
    }
}
