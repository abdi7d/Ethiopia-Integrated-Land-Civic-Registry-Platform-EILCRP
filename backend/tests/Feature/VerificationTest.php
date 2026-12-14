<?php

use App\Enums\PropertyStatus;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyType;
use App\Models\User;
use App\Models\Person;
use App\Models\ResidencyRecord;
use App\Models\DigitalIdentity;
use App\Models\PropertyMembershipRule;
use App\Models\PropertyTypeDefinition;
use App\Models\ResidentRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeVerificationAdmin(): User
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole('superadmin');
    return $admin;
}

function createSetupJurisdiction(): Jurisdiction
{
    return Jurisdiction::create([
        'name' => 'Test Woreda',
        'type' => 'woreda',
        'code' => 'W' . Str::random(3),
        'level' => 4,
        'is_active' => true,
    ]);
}

function createInstitutionalProperty(Jurisdiction $jurisdiction): Property
{
    $cat = PropertyCategory::create([
        'code' => 'educational',
        'name' => 'Educational',
        'sort_order' => 2,
        'is_active' => true,
    ]);
    $type = PropertyType::create([
        'property_category_id' => $cat->id,
        'code' => 'school',
        'name' => 'School',
        'generates_residency_ledger' => false,
        'is_active' => true,
        'sort_order' => 1,
        'schema_version' => 1,
    ]);

    $def = PropertyTypeDefinition::firstOrCreate(
        ['id' => $type->id],
        [
            'code' => 'school',
            'name' => 'School',
            'category' => 'educational',
        ]
    );

    PropertyMembershipRule::firstOrCreate(
        [
            'property_type_definition_id' => $def->id,
            'resident_type'               => 'principal',
        ],
        [
            'description'                 => 'School Principal',
            'requires_approval'           => true,
            'is_primary_role'             => true,
            'generates_digital_id'        => true,
            'digital_id_type_code'        => 'PR',
            'property_category_code'      => 'educational',
        ]
    );

    return Property::create([
        'jurisdiction_public_id' => $jurisdiction->public_id,
        'jurisdiction_snapshot'  => [
            'jurisdiction_name_at_registration' => $jurisdiction->name,
            'parent_name_at_registration'       => $jurisdiction->name,
            'jurisdiction_code_at_registration' => $jurisdiction->code,
        ],
        'property_number'   => 1,
        'full_code'         => 'ET-' . $jurisdiction->code . '-000001',
        'property_type_id'  => $type->id,
        'schema_version_id' => $type->schema_version,
        'status'            => PropertyStatus::Pending,
        'qr_token'          => (string) Str::uuid(),
    ]);
}

function createResidentialDigitalIdentity(Jurisdiction $jurisdiction, string $residentIdNumber): DigitalIdentity
{
    $cat = PropertyCategory::create([
        'code' => 'residential',
        'name' => 'Residential',
        'sort_order' => 1,
        'is_active' => true,
    ]);
    $type = PropertyType::create([
        'property_category_id' => $cat->id,
        'code' => 'house',
        'name' => 'House',
        'is_active' => true,
        'sort_order' => 1,
        'schema_version' => 1,
    ]);

    $property = Property::create([
        'jurisdiction_public_id' => $jurisdiction->public_id,
        'jurisdiction_snapshot'  => [
            'jurisdiction_name_at_registration' => $jurisdiction->name,
            'parent_name_at_registration'       => $jurisdiction->name,
            'jurisdiction_code_at_registration' => $jurisdiction->code,
        ],
        'property_number'   => 2,
        'full_code'         => 'ET-' . $jurisdiction->code . '-000002',
        'property_type_id'  => $type->id,
        'schema_version_id' => $type->schema_version,
        'status'            => PropertyStatus::Active,
        'qr_token'          => (string) Str::uuid(),
    ]);

    $person = Person::create([
        'first_name' => 'John',
        'middle_name' => 'Doe',
        'last_name' => 'Smith',
        'gender' => 'male',
        'fayda_fin' => 'FIN-' . Str::random(5),
        'status' => 'active',
        'verification_level' => 'document_verified',
    ]);

    $residency = ResidencyRecord::create([
        'person_id' => $person->id,
        'property_id' => $property->id,
        'residency_type' => 'owner_occupant',
        'started_at' => now()->toDateString(),
        'status' => 'active',
        'verification_level' => 'document_verified',
    ]);

    return DigitalIdentity::create([
        'person_id' => $person->id,
        'residency_record_id' => $residency->id,
        'resident_id_number' => $residentIdNumber,
        'qr_token' => (string) Str::uuid(),
        'status' => 'active',
        'issued_at' => now(),
    ]);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

it('links residential identity to institutional pending requests', function () {
    $admin = makeVerificationAdmin();
    $jurisdiction = createSetupJurisdiction();
    $property = createInstitutionalProperty($jurisdiction);

    // Create the residential identity
    $residentIdNumber = 'DI-12345';
    createResidentialDigitalIdentity($jurisdiction, $residentIdNumber);

    // Create the resident request for institutional property
    $req = ResidentRequest::create([
        'property_id' => $property->id,
        'status' => 'submitted',
        'request_type' => 'add_owner',
        'request_data' => [
            'is_property_draft' => true,
            'is_local_resident' => 'yes',
            'attached_resident_id' => $residentIdNumber,
            'first_name' => 'John',
            'middle_name' => 'Doe',
            'last_name' => 'Smith',
            'gender' => 'male',
        ],
    ]);

    $response = $this->actingAs($admin)
        ->getJson('/api/admin/verification/institutional');

    $response->assertOk();
    $data = $response->json('properties');
    
    // Check that properties list has the property, request is linked, and relation is set
    expect($data)->not->toBeEmpty();
    $propertyData = collect($data)->firstWhere('id', $property->id);
    expect($propertyData)->not->toBeNull();
    
    $reqData = collect($propertyData['resident_requests'])->firstWhere('id', $req->id);
    expect($reqData)->not->toBeNull();
    expect($reqData['linked_residential_id'])->toBe($residentIdNumber);
    expect($reqData['linked_residential_identity'])->not->toBeNull();
    expect($reqData['linked_residential_identity']['resident_id_number'])->toBe($residentIdNumber);
});

it('succeeds institutional verification when request is not local (commuter)', function () {
    $admin = makeVerificationAdmin();
    $jurisdiction = createSetupJurisdiction();
    $property = createInstitutionalProperty($jurisdiction);

    $req = ResidentRequest::create([
        'property_id' => $property->id,
        'status' => 'submitted',
        'request_type' => 'add_owner',
        'request_data' => [
            'is_property_draft' => true,
            'is_local_resident' => 'no',
            'first_name' => 'Commuter',
            'middle_name' => 'User',
            'last_name' => 'Test',
            'gender' => 'female',
            'fayda_fin' => 'FIN-COMMUTER',
        ],
    ]);

    $response = $this->actingAs($admin)
        ->postJson("/api/admin/verification/institutional/{$property->id}/approve", [
            'comments' => 'Approve commuter',
        ]);

    $response->assertOk();
    $property->refresh();
    expect($property->status->value)->toBe('active');

    $req->refresh();
    expect($req->status)->toBe('approved');
    expect($req->linked_residential_id)->toBeNull();
});

it('succeeds institutional verification when request is local and has valid linked residential ID', function () {
    $admin = makeVerificationAdmin();
    $jurisdiction = createSetupJurisdiction();
    $property = createInstitutionalProperty($jurisdiction);

    // Create the residential identity
    $residentIdNumber = 'DI-67890';
    $identity = createResidentialDigitalIdentity($jurisdiction, $residentIdNumber);

    $req = ResidentRequest::create([
        'property_id' => $property->id,
        'status' => 'submitted',
        'request_type' => 'add_owner',
        'request_data' => [
            'is_property_draft' => true,
            'is_local_resident' => 'yes',
            'attached_resident_id' => $residentIdNumber,
            'first_name' => 'John',
            'middle_name' => 'Doe',
            'last_name' => 'Smith',
            'gender' => 'male',
        ],
    ]);

    $response = $this->actingAs($admin)
        ->postJson("/api/admin/verification/institutional/{$property->id}/approve", [
            'comments' => 'Approve local resident',
        ]);

    $response->assertOk();
    $property->refresh();
    expect($property->status->value)->toBe('active');

    $req->refresh();
    expect($req->status)->toBe('approved');
    expect($req->linked_residential_id)->toBe($residentIdNumber);
});

it('fails institutional verification with 422 when request is local but has no valid linked residential ID', function () {
    $admin = makeVerificationAdmin();
    $jurisdiction = createSetupJurisdiction();
    $property = createInstitutionalProperty($jurisdiction);

    $req = ResidentRequest::create([
        'property_id' => $property->id,
        'status' => 'submitted',
        'request_type' => 'add_owner',
        'request_data' => [
            'is_property_draft' => true,
            'is_local_resident' => 'yes',
            'attached_resident_id' => 'NON-EXISTENT-DI',
            'first_name' => 'John',
            'middle_name' => 'Doe',
            'last_name' => 'Smith',
            'gender' => 'male',
        ],
    ]);

    $response = $this->actingAs($admin)
        ->postJson("/api/admin/verification/institutional/{$property->id}/approve", [
            'comments' => 'Approve should fail',
        ]);

    $response->assertStatus(422);
    expect($response->json('message'))->toContain('Unable to locate a matching residential Digital ID');

    $property->refresh();
    expect($property->status->value)->toBe('pending');

    $req->refresh();
    expect($req->status)->toBe('submitted');
});
