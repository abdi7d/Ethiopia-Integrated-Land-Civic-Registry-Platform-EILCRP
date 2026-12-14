<?php

use App\Models\Enterprise;
use App\Models\EnterpriseAsset;
use App\Models\EnterpriseOrganizationalUnit;
use App\Models\EnterpriseUnitUser;
use App\Models\AuditLog;
use App\Models\Jurisdiction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $this->admin = User::factory()->create(['jurisdiction_id' => null]);
    $this->admin->assignRole('superadmin');
    $this->jurisdiction = Jurisdiction::factory()->create();
    $this->otherJurisdiction = Jurisdiction::factory()->create();
    $this->enterprise = Enterprise::create([
        'name' => 'EEU Test Enterprise',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
        'registration_number' => 'EEU-TEST-1',
        'registration_authority' => 'Test Authority',
        'registered_by' => $this->admin->id,
    ]);
});

it('creates an organizational unit with a separate physical asset and preserves the enterprise record', function () {
    $unitResponse = $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$this->enterprise->id}/organizational-units", [
            'unit_code' => 'ADDIS-01',
            'name' => 'Addis Branch',
            'unit_type' => 'regional_branch',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'latitude' => 9.02,
            'longitude' => 38.75,
        ]);

    $unitResponse->assertCreated()->assertJsonPath('data.name', 'Addis Branch');
    $unitId = $unitResponse->json('data.id');

    $assetResponse = $this->postJson("/api/admin/enterprises/{$this->enterprise->id}/assets", [
        'organizational_unit_id' => $unitId,
        'asset_number' => 'EEU-TX-001',
        'asset_type' => 'transformer',
        'name' => 'Distribution transformer',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
        'status' => 'in_service',
        'latitude' => 9.021,
        'longitude' => 38.751,
        'technical_details' => ['capacity_kva' => 250],
        'source_name' => 'Verified field record',
    ]);

    $assetResponse->assertCreated()
        ->assertJsonPath('data.organizational_unit_id', $unitId)
        ->assertJsonPath('data.asset_type', 'transformer')
        ->assertJsonPath('data.technical_details.capacity_kva', 250);

    expect($this->enterprise->fresh()->name)->toBe('EEU Test Enterprise')
        ->and(EnterpriseAsset::query()->where('asset_number', 'EEU-TX-001')->exists())->toBeTrue();

    $this->getJson('/api/admin/enterprises/dashboard')
        ->assertOk()
        ->assertJsonPath('data.totals.organizational_units', 1)
        ->assertJsonPath('data.totals.assets', 1);
});

it('limits unit users to their assigned subtree and jurisdiction-scoped asset records', function () {
    $branch = EnterpriseOrganizationalUnit::create([
        'enterprise_id' => $this->enterprise->id,
        'unit_code' => 'BRANCH-A',
        'name' => 'Branch A',
        'unit_type' => 'regional_branch',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
    ]);
    $child = EnterpriseOrganizationalUnit::create([
        'enterprise_id' => $this->enterprise->id,
        'parent_id' => $branch->id,
        'unit_code' => 'DEPT-A',
        'name' => 'Branch A Operations',
        'unit_type' => 'department',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
    ]);
    $sibling = EnterpriseOrganizationalUnit::create([
        'enterprise_id' => $this->enterprise->id,
        'unit_code' => 'BRANCH-B',
        'name' => 'Branch B',
        'unit_type' => 'regional_branch',
        'jurisdiction_public_id' => $this->otherJurisdiction->public_id,
    ]);

    $officer = User::factory()->create(['jurisdiction_id' => $this->jurisdiction->id]);
    EnterpriseUnitUser::create([
        'organizational_unit_id' => $branch->id,
        'user_id' => $officer->id,
        'role' => 'registration_officer',
        'is_active' => true,
    ]);
    AuditLog::record('enterprise.unit.updated', $branch, null, ['name' => 'Branch A']);
    AuditLog::record('enterprise.unit.updated', $sibling, null, ['name' => 'Branch B']);

    $visibleAsset = EnterpriseAsset::create([
        'enterprise_id' => $this->enterprise->id,
        'organizational_unit_id' => $child->id,
        'asset_number' => 'EEU-TX-IN-SCOPE',
        'asset_type' => 'transformer',
        'name' => 'In-scope transformer',
        'status' => 'in_service',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
        'latitude' => 9.1,
        'longitude' => 38.8,
        'technical_details' => ['capacity_kva' => 250],
    ]);
    EnterpriseAsset::create([
        'enterprise_id' => $this->enterprise->id,
        'organizational_unit_id' => $sibling->id,
        'asset_number' => 'EEU-TX-OUT-OF-SCOPE',
        'asset_type' => 'transformer',
        'name' => 'Out-of-scope transformer',
        'status' => 'in_service',
        'jurisdiction_public_id' => $this->otherJurisdiction->public_id,
        'latitude' => 10.1,
        'longitude' => 39.8,
    ]);

    $this->actingAs($officer, 'sanctum')
        ->getJson("/api/admin/enterprises/{$this->enterprise->id}/organizational-units")
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonFragment(['unit_code' => 'BRANCH-A'])
        ->assertJsonFragment(['unit_code' => 'DEPT-A'])
        ->assertJsonMissing(['unit_code' => 'BRANCH-B']);

    $this->getJson("/api/admin/enterprises/{$this->enterprise->id}/assets")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $visibleAsset->id)
        ->assertJsonPath('data.0.latitude', null)
        ->assertJsonPath('data.0.longitude', null)
        ->assertJsonPath('data.0.technical_details', null);

    $this->getJson("/api/admin/enterprises/{$this->enterprise->id}/assets/{$visibleAsset->id}")
        ->assertOk();

    $outsideAsset = EnterpriseAsset::query()->where('asset_number', 'EEU-TX-OUT-OF-SCOPE')->firstOrFail();
    $this->getJson("/api/admin/enterprises/{$this->enterprise->id}/assets/{$outsideAsset->id}")
        ->assertNotFound();

    $this->getJson("/api/admin/enterprises/{$this->enterprise->id}/activity")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonFragment(['action' => 'enterprise.unit.updated']);
});

it('rejects organizational hierarchy cycles and duplicate unit codes', function () {
    $parent = EnterpriseOrganizationalUnit::create([
        'enterprise_id' => $this->enterprise->id,
        'unit_code' => 'PARENT',
        'name' => 'Parent',
        'unit_type' => 'regional_branch',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
    ]);
    $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$this->enterprise->id}/organizational-units", [
            'parent_id' => $parent->id,
            'unit_code' => 'INVALID-HEAD',
            'name' => 'Nested head office',
            'unit_type' => 'head_office',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
        ])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'A head office must be a root organizational unit.');

    $child = EnterpriseOrganizationalUnit::create([
        'enterprise_id' => $this->enterprise->id,
        'parent_id' => $parent->id,
        'unit_code' => 'CHILD',
        'name' => 'Child',
        'unit_type' => 'department',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
    ]);

    $this->actingAs($this->admin, 'sanctum')
        ->putJson("/api/admin/enterprises/{$this->enterprise->id}/organizational-units/{$parent->id}", [
            'parent_id' => $child->id,
        ])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'An organizational unit cannot be moved under itself or one of its descendants.');

    $this->postJson("/api/admin/enterprises/{$this->enterprise->id}/organizational-units", [
        'unit_code' => 'PARENT',
        'name' => 'Duplicate Code',
        'unit_type' => 'regional_branch',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
    ])->assertUnprocessable();
});

it('allows assets in a unit served jurisdiction and requires separate location and verification permissions', function () {
    $unitResponse = $this->actingAs($this->admin, 'sanctum')
        ->postJson("/api/admin/enterprises/{$this->enterprise->id}/organizational-units", [
            'unit_code' => 'MULTI-JUR-01',
            'name' => 'Multi-jurisdiction branch',
            'unit_type' => 'regional_branch',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'served_jurisdiction_public_ids' => [$this->otherJurisdiction->public_id],
        ])
        ->assertCreated();
    $unitId = $unitResponse->json('data.id');

    $assetResponse = $this->postJson("/api/admin/enterprises/{$this->enterprise->id}/assets", [
        'organizational_unit_id' => $unitId,
        'asset_number' => 'EEU-MULTI-JUR-01',
        'asset_type' => 'transformer',
        'name' => 'Served-jurisdiction transformer',
        'jurisdiction_public_id' => $this->otherJurisdiction->public_id,
        'status' => 'in_service',
        'latitude' => 9.025,
        'longitude' => 38.825,
    ])->assertCreated();

    $assetId = $assetResponse->json('data.id');
    $dataEntry = User::factory()->create(['jurisdiction_id' => $this->jurisdiction->id]);
    EnterpriseUnitUser::create([
        'organizational_unit_id' => $unitId,
        'user_id' => $dataEntry->id,
        'role' => 'data_entry_officer',
        'is_active' => true,
    ]);

    $this->actingAs($dataEntry, 'sanctum')
        ->postJson("/api/admin/enterprises/{$this->enterprise->id}/assets", [
            'organizational_unit_id' => $unitId,
            'asset_number' => 'EEU-UNVERIFIED-01',
            'asset_type' => 'transformer',
            'name' => 'Unverified transformer',
            'jurisdiction_public_id' => $this->jurisdiction->public_id,
            'status' => 'unknown',
            'verification_status' => 'verified',
        ])
        ->assertForbidden();

    $this->postJson("/api/admin/enterprises/{$this->enterprise->id}/assets", [
        'organizational_unit_id' => $unitId,
        'asset_number' => 'EEU-LOCATION-01',
        'asset_type' => 'transformer',
        'name' => 'Restricted-location transformer',
        'jurisdiction_public_id' => $this->jurisdiction->public_id,
        'status' => 'unknown',
        'latitude' => 9.02,
        'longitude' => 38.75,
    ])->assertForbidden();

    $this->postJson("/api/admin/enterprises/{$this->enterprise->id}/assets/{$assetId}/verification", [
        'verification_status' => 'verified',
    ])->assertForbidden();

    $verifier = User::factory()->create(['jurisdiction_id' => $this->otherJurisdiction->id]);
    EnterpriseUnitUser::create([
        'organizational_unit_id' => $unitId,
        'user_id' => $verifier->id,
        'role' => 'verification_officer',
        'is_active' => true,
    ]);
    $verificationResponse = $this->actingAs($verifier, 'sanctum')
        ->postJson("/api/admin/enterprises/{$this->enterprise->id}/assets/{$assetId}/verification", [
            'verification_status' => 'verified',
        ])
        ->assertOk()
        ->assertJsonPath('data.verification_status', 'verified');

    expect(EnterpriseAsset::findOrFail($assetId)->last_reviewed_at)->not->toBeNull()
        ->and($verificationResponse->json('data.latitude'))->not->toBeNull();
});
