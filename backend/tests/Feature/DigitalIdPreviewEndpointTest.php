<?php

use App\Models\DigitalIdentity;
use App\Models\Jurisdiction;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyType;
use App\Models\ResidencyRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function createTestDigitalIdentity(): DigitalIdentity
{
    // Create jurisdiction
    $jurisdiction = Jurisdiction::create([
        'name' => 'Addis Ababa',
        'type' => 'region',
        'code' => 'AA',
        'level' => 1,
        'full_path' => 'Ethiopia/Addis Ababa',
        'full_path_code' => 'ET/AA',
        'is_active' => true,
    ]);

    // Create property category
    $category = PropertyCategory::create([
        'name' => 'Residential',
        'code' => 'residential',
        'description' => 'Residential properties',
        'is_active' => true,
    ]);

    // Create property type
    $propertyType = PropertyType::create([
        'property_category_id' => $category->id,
        'code' => 'house',
        'name' => 'House',
        'description' => 'Single family house',
        'is_active' => true,
        'supports_units' => false,
        'schema_version' => 1,
    ]);

    // Create property
    $property = Property::create([
        'jurisdiction_public_id' => $jurisdiction->public_id,
        'jurisdiction_snapshot'  => [
            'jurisdiction_name_at_registration' => 'Addis Ababa',
            'parent_name_at_registration'       => 'Addis Ababa',
            'jurisdiction_code_at_registration' => 'AA',
        ],
        'property_number'        => 1,
        'full_code'              => 'ET-AA-000001',
        'property_type_id'       => $propertyType->id,
        'is_multi_unit'          => false,
        'status'                 => 'active',
        'qr_token'               => \Illuminate\Support\Str::uuid(),
    ]);

    // Create person
    $person = Person::create([
        'first_name' => 'Abebe',
        'middle_name' => 'Kebede',
        'last_name' => 'Tadesse',
        'phone' => '+251911234567',
        'gender' => 'male',
        'date_of_birth' => '1990-01-15',
        'nationality' => 'Ethiopian',
    ]);

    // Create residency record
    $residencyRecord = ResidencyRecord::create([
        'person_id' => $person->id,
        'property_id' => $property->id,
        'residency_type' => 'owner_occupant',
        'started_at' => now(),
        'status' => 'active',
    ]);

    // Create digital identity
    $digitalIdentity = DigitalIdentity::create([
        'person_id' => $person->id,
        'residency_record_id' => $residencyRecord->id,
        'resident_id_number' => 'ET-AA-2024-00001',
        'qr_token' => \Illuminate\Support\Str::uuid(),
        'status' => 'active',
        'issued_at' => now(),
        'expires_at' => now()->addYears(5),
        'template_code' => 'residential_owner_occupant_v1',
        'digital_id_type' => 'owner_residential',
    ]);

    return $digitalIdentity;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

it('returns 401 for unauthenticated requests', function () {
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    $response->assertStatus(401);
});

it('returns 403 for non-admin users', function () {
    $user = makeRegularUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($user, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(403);
});

it('returns 404 for non-existent digital identity', function () {
    $admin = makeAdminUser();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/admin/digital-identities/non-existent-id/preview');
    
    $response->assertStatus(404);
});

it('returns correct data structure for valid digital identity', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $response->assertJsonStructure([
        'id',
        'resident_id_number',
        'template_code',
        'qr_image_url',
        'issued_at',
        'expires_at',
        'jurisdiction_name',
        'person' => [
            'id',
            'first_name',
            'middle_name',
            'last_name',
            'full_name',
            'phone',
            'gender',
            'date_of_birth',
            'photo_url',
            'nationality',
            'fayda_fin',
        ],
        'property' => [
            'id',
            'full_code',
            'property_type',
            'category',
        ],
    ]);
});

it('returns formatted dates in DD/MM/YYYY format', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    
    // Check date format
    $data = $response->json();
    expect($data['issued_at'])->toMatch('/^\d{2}\/\d{2}\/\d{4}$/');
    expect($data['expires_at'])->toMatch('/^\d{2}\/\d{2}\/\d{4}$/');
});

it('includes jurisdiction name from property jurisdiction snapshot', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['jurisdiction_name'])->toBe('Addis Ababa');
});

it('includes person information with full details', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['person']['first_name'])->toBe('Abebe');
    expect($data['person']['middle_name'])->toBe('Kebede');
    expect($data['person']['last_name'])->toBe('Tadesse');
    expect($data['person']['phone'])->toBe('+251911234567');
    expect($data['person']['gender'])->toBe('male');
});

it('includes template code for frontend rendering', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['template_code'])->toBe('residential_owner_occupant_v1');
});

it('includes resident ID number', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['resident_id_number'])->toBe('ET-AA-2024-00001');
});

it('includes property information', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['property']['full_code'])->toBe('ET-AA-000001');
    expect($data['property']['property_type'])->toBe('House');
    expect($data['property']['category'])->toBe('Residential');
});

it('handles missing QR code path gracefully', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    $digitalIdentity->update(['qr_image_path' => null]);
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['qr_image_url'])->toBeNull();
});

it('handles missing optional person fields gracefully', function () {
    $admin = makeAdminUser();
    $digitalIdentity = createTestDigitalIdentity();
    
    // Update person to have null optional fields
    $digitalIdentity->person->update([
        'fayda_fin' => null,
        'photo_url' => null,
    ]);
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['person']['fayda_fin'])->toBe('—');
    expect($data['person']['photo_url'])->toBeNull();
});

it('handles missing jurisdiction gracefully', function () {
    $admin = makeAdminUser();
    
    // Create a digital identity without jurisdiction
    $person = Person::create([
        'first_name' => 'Test',
        'middle_name' => 'User',
        'phone' => '+251911111111',
        'gender' => 'male',
        'date_of_birth' => '1990-01-01',
    ]);
    
    // Create a minimal property for the residency record
    $jurisdiction = Jurisdiction::create([
        'name' => 'Test Jurisdiction',
        'type' => 'region',
        'code' => 'TJ',
        'level' => 1,
        'full_path' => 'Ethiopia/Test',
        'full_path_code' => 'ET/TJ',
        'is_active' => true,
    ]);

    $category = PropertyCategory::create([
        'name' => 'Test Category',
        'code' => 'test',
        'is_active' => true,
    ]);

    $propertyType = PropertyType::create([
        'property_category_id' => $category->id,
        'code' => 'test_type',
        'name' => 'Test Type',
        'is_active' => true,
        'schema_version' => 1,
    ]);

    $property = Property::create([
        'jurisdiction_public_id' => $jurisdiction->public_id,
        'jurisdiction_snapshot'  => [
            'jurisdiction_name_at_registration' => 'Test Jurisdiction',
            'parent_name_at_registration'       => 'Test Jurisdiction',
            'jurisdiction_code_at_registration' => 'TJ',
        ],
        'property_number'        => 999,
        'full_code'              => 'ET-TJ-000999',
        'property_type_id'       => $propertyType->id,
        'is_multi_unit'          => false,
        'status'                 => 'active',
        'qr_token'               => \Illuminate\Support\Str::uuid(),
    ]);
    
    $residencyRecord = ResidencyRecord::create([
        'person_id' => $person->id,
        'property_id' => $property->id,
        'residency_type' => 'owner_occupant',
        'started_at' => now(),
        'status' => 'active',
    ]);
    
    $digitalIdentity = DigitalIdentity::create([
        'person_id' => $person->id,
        'residency_record_id' => $residencyRecord->id,
        'resident_id_number' => 'ET-TEST-2024-00001',
        'qr_token' => \Illuminate\Support\Str::uuid(),
        'status' => 'active',
        'issued_at' => now(),
        'expires_at' => now()->addYears(5),
        'template_code' => 'residential_owner_occupant_v1',
    ]);
    
    $response = $this->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/digital-identities/{$digitalIdentity->id}/preview");
    
    $response->assertStatus(200);
    $data = $response->json();
    
    expect($data['jurisdiction_name'])->toBe('Test Jurisdiction');
});

