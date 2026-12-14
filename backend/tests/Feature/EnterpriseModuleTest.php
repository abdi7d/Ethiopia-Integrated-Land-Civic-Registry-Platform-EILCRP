<?php

use App\Models\Enterprise;
use App\Models\EnterpriseDocument;
use App\Models\EnterpriseNotification;
use App\Models\EnterprisePropertyAssociation;
use App\Models\EnterpriseRepresentative;
use App\Models\EnterpriseUser;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $this->admin = User::factory()->create(['jurisdiction_id' => null]);
    $this->admin->assignRole('superadmin');
    $this->jurisdiction = Jurisdiction::factory()->create();
});

function enterprisePayload(Jurisdiction $jurisdiction, array $overrides = []): array
{
    return array_merge([
        'name' => 'Sample enterprise',
        'jurisdiction_public_id' => $jurisdiction->public_id,
        'registration_number' => 'REG-001',
        'registration_authority' => 'Federal Registrar',
    ], $overrides);
}

it('creates an enterprise draft with generated identifiers', function () {
    $response = $this->actingAs($this->admin, 'sanctum')
        ->postJson('/api/admin/enterprises', enterprisePayload($this->jurisdiction));

    $response->assertCreated()
        ->assertJsonPath('data.status', 'draft')
        ->assertJsonPath('data.name', 'Sample enterprise');

    expect($response->json('data.public_id'))->not->toBeEmpty()
        ->and($response->json('data.enterprise_number'))->toStartWith('ENT-');
});

it('rejects duplicate registration references within one jurisdiction', function () {
    $this->actingAs($this->admin, 'sanctum')
        ->postJson('/api/admin/enterprises', enterprisePayload($this->jurisdiction))
        ->assertCreated();

    $this->actingAs($this->admin, 'sanctum')
        ->postJson('/api/admin/enterprises', enterprisePayload($this->jurisdiction, ['name' => 'Duplicate']))
        ->assertUnprocessable()
        ->assertJsonPath('message', 'An enterprise with this registration reference already exists in this jurisdiction.');
});

it('returns displayable jurisdiction names for associated properties', function () {
    $enterprise = Enterprise::create(enterprisePayload($this->jurisdiction));
    $property = Property::factory()->create([
        'property_number' => 1001,
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
        'jurisdiction_snapshot' => [
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'jurisdiction_name_at_registration' => $this->jurisdiction->name,
            'captured_at' => now()->toIso8601String(),
        ],
    ]);
    EnterprisePropertyAssociation::create([
        'enterprise_id' => $enterprise->getKey(),
        'property_id' => $property->getKey(),
        'relationship_type' => 'other',
        'status' => 'active',
    ]);

    $this->actingAs($this->admin, 'sanctum')
        ->getJson("/api/admin/enterprises/{$enterprise->id}/properties")
        ->assertOk()
        ->assertJsonPath('data.0.property.jurisdiction', $this->jurisdiction->name)
        ->assertJsonPath('data.0.property.id', $property->id);
});

it('requires a representative before submitting and enforces the verification checklist', function () {
    $enterprise = Enterprise::create([
        ...enterprisePayload($this->jurisdiction),
        'registered_by' => $this->admin->id,
    ]);

    $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$enterprise->id}/submit")
        ->assertUnprocessable();

    EnterpriseRepresentative::create([
        'enterprise_id' => $enterprise->id,
        'name' => 'Authorized Officer',
        'representative_type' => 'authorized_representative',
        'is_primary' => true,
        'is_active' => true,
    ]);

    $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$enterprise->id}/submit")
        ->assertOk()
        ->assertJsonPath('data.status', 'pending_verification');

    $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$enterprise->id}/verification-decision", [
            'decision' => 'approve',
            'checklist' => [
                'documents' => true,
                'legal_information' => true,
                'representatives' => false,
            ],
        ])
        ->assertUnprocessable();

    $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$enterprise->id}/verification-decision", [
            'decision' => 'approve',
            'checklist' => [
                'documents' => true,
                'legal_information' => true,
                'representatives' => true,
            ],
        ])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Review and accept all current supporting documents before approval.');

    EnterpriseDocument::create([
        'enterprise_id' => $enterprise->id,
        'document_type' => 'registration_certificate',
        'original_name' => 'registration.pdf',
        'storage_path' => 'enterprise-documents/test/registration.pdf',
        'mime_type' => 'application/pdf',
        'size_bytes' => 100,
        'status' => 'accepted',
        'uploaded_by' => $this->admin->id,
    ]);

    $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$enterprise->id}/verification-decision", [
            'decision' => 'approve',
            'checklist' => [
                'documents' => true,
                'legal_information' => true,
                'representatives' => true,
            ],
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'verified');
});

it('limits scoped enterprise users to their assigned jurisdiction and role permissions', function () {
    $otherJurisdiction = Jurisdiction::factory()->create();
    $enterprise = Enterprise::create([
        ...enterprisePayload($this->jurisdiction, ['registration_number' => 'REG-SCOPED']),
        'registered_by' => $this->admin->id,
    ]);
    Enterprise::create([
        ...enterprisePayload($otherJurisdiction, ['name' => 'Outside jurisdiction', 'registration_number' => 'REG-OUTSIDE']),
        'registered_by' => $this->admin->id,
    ]);

    $officer = User::factory()->create(['jurisdiction_id' => $this->jurisdiction->id]);
    EnterpriseUser::create([
        'enterprise_id' => $enterprise->id,
        'user_id' => $officer->id,
        'role' => 'registration_officer',
        'is_active' => true,
    ]);

    $response = $this->actingAs($officer, 'sanctum')
        ->getJson('/api/admin/enterprises');

    $response->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $enterprise->id);

    $this->getJson('/api/admin/enterprises/permissions')
        ->assertOk()
        ->assertJsonPath('data.register', true)
        ->assertJsonPath('data.verify', false);
});

it('assigns a scoped registering officer to enterprise drafts they create', function () {
    $existingEnterprise = Enterprise::create([
        ...enterprisePayload($this->jurisdiction, ['registration_number' => 'REG-EXISTING']),
        'registered_by' => $this->admin->id,
    ]);
    $officer = User::factory()->create(['jurisdiction_id' => $this->jurisdiction->id]);
    EnterpriseUser::create([
        'enterprise_id' => $existingEnterprise->id,
        'user_id' => $officer->id,
        'role' => 'registration_officer',
        'is_active' => true,
    ]);

    $response = $this->actingAs($officer, 'sanctum')
        ->postJson('/api/admin/enterprises', enterprisePayload($this->jurisdiction, [
            'name' => 'New scoped enterprise',
            'registration_number' => 'REG-NEW',
        ]));

    $response->assertCreated()->assertJsonPath('data.status', 'draft');
    $enterpriseId = $response->json('data.id');

    $this->getJson("/api/admin/enterprises/{$enterpriseId}")
        ->assertOk()
        ->assertJsonPath('data.permissions.submit', true);

    EnterpriseRepresentative::create([
        'enterprise_id' => $enterpriseId,
        'name' => 'Authorized Officer',
        'representative_type' => 'authorized_representative',
        'is_primary' => true,
        'is_active' => true,
    ]);

    $this->postJson("/api/admin/enterprises/{$enterpriseId}/submit")
        ->assertOk()
        ->assertJsonPath('data.status', 'pending_verification');

    $notification = $this->getJson('/api/admin/enterprises/notifications')
        ->assertOk()
        ->assertJsonFragment(['event_type' => 'submitted'])
        ->json('data.0');

    $this->postJson("/api/admin/enterprises/notifications/{$notification['id']}/read")
        ->assertOk();

    expect(EnterpriseNotification::find($notification['id'])->read_at)->not->toBeNull();
});

it('does not expose enterprise endpoints to unauthenticated or unassigned users', function () {
    $this->getJson('/api/admin/enterprises')->assertUnauthorized();

    $user = User::factory()->create();
    $this->actingAs($user, 'sanctum')
        ->getJson('/api/admin/enterprises')
        ->assertForbidden();
});
