<?php

/**
 * Property Registry — Full Hierarchy & Logic Integration Tests
 *
 * Tests the complete real-world flow:
 *
 * 1. Jurisdiction hierarchy (Ethiopia → Oromia → Sheger → Gelan → Woreda)
 *    - full_path and full_path_code are auto-built by observer
 *    - code is unique per parent (same code allowed under different parents)
 *    - path cascades to children when parent changes
 *
 * 2. Road hierarchy (main → district → block → lane)
 *    - parent_road_id self-reference
 *    - road survives parent road deletion (nullOnDelete)
 *
 * 3. Block creation
 *    - full_path_code mirrors parent jurisdiction's full_path_code
 *    - code unique within jurisdiction
 *
 * 4. Property registration
 *    - full_code generated correctly: ET-OR-SH-GL-W01-B01-000001
 *    - QR token generated (UUID), immutable
 *    - property_number unique within block
 *    - status state machine enforced
 *
 * 5. Cascade integrity
 *    - jurisdiction path change cascades to blocks and properties
 *
 * 6. API endpoints (auth + role enforced)
 *    - unauthenticated requests rejected
 *    - full CRUD for jurisdictions, roads, blocks, properties
 *    - property status transition via state machine
 */

use App\Enums\PropertyStatus;
use App\Models\Block;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyType;
use App\Models\Road;
use App\Models\User;
use App\Services\PropertyCodeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeAdmin(): User
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole('superadmin');
    return $admin;
}

function buildEthiopiaHierarchy(): array
{
    $ethiopia = Jurisdiction::create([
        'name' => 'Ethiopia', 'type' => 'country', 'code' => 'ET', 'level' => 0,
    ]);
    $oromia = Jurisdiction::create([
        'name' => 'Oromia', 'type' => 'region', 'code' => 'OR', 'level' => 1,
        'parent_id' => $ethiopia->id,
    ]);
    $sheger = Jurisdiction::create([
        'name' => 'Sheger City', 'type' => 'city', 'code' => 'SH', 'level' => 2,
        'parent_id' => $oromia->id,
    ]);
    $gelan = Jurisdiction::create([
        'name' => 'Gelan Sub-city', 'type' => 'sub_city', 'code' => 'GL', 'level' => 3,
        'parent_id' => $sheger->id,
    ]);
    $woreda = Jurisdiction::create([
        'name' => 'Gelan Woreda 01', 'type' => 'woreda', 'code' => 'W01', 'level' => 4,
        'parent_id' => $gelan->id,
    ]);

    return compact('ethiopia', 'oromia', 'sheger', 'gelan', 'woreda');
}

function seedResidentialType(): PropertyType
{
    $category = PropertyCategory::firstOrCreate(
        ['code' => 'residential'],
        ['name' => 'Residential', 'sort_order' => 1, 'is_active' => true]
    );
    return PropertyType::firstOrCreate(
        ['code' => 'residential'],
        [
            'property_category_id' => $category->id,
            'name'                 => 'Residential House',
            'is_active'            => true,
            'sort_order'           => 1,
            'schema_version'       => 1,
        ]
    );
}

// ─── 1. Jurisdiction hierarchy ────────────────────────────────────────────────

it('builds full_path and full_path_code automatically on creation', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $woreda->refresh();

    expect($woreda->full_path)->toBe('Ethiopia → Oromia → Sheger City → Gelan Sub-city → Gelan Woreda 01');
    expect($woreda->full_path_code)->toBe('ET/OR/SH/GL/W01');
});

it('supports 8-tier Oromia hierarchy with Sector Zone, Ganda, and Garee', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $sectorZone = Jurisdiction::create([
        'name' => 'Sector Zone 01', 'type' => 'sector_zone', 'code' => 'SZ01', 'level' => 5,
        'parent_id' => $woreda->id,
    ]);

    $ganda = Jurisdiction::create([
        'name' => 'Ganda 01', 'type' => 'ganda', 'code' => 'G01', 'level' => 6,
        'parent_id' => $sectorZone->id,
    ]);

    $garee = Jurisdiction::create([
        'name' => 'Garee 01', 'type' => 'garee', 'code' => 'GR01', 'level' => 7,
        'parent_id' => $ganda->id,
    ]);

    $garee->refresh();

    expect($garee->full_path)->toBe('Ethiopia → Oromia → Sheger City → Gelan Sub-city → Gelan Woreda 01 → Sector Zone 01 → Ganda 01 → Garee 01');
    expect($garee->full_path_code)->toBe('ET/OR/SH/GL/W01/SZ01/G01/GR01');
});

it('allows same code under different parents (composite unique)', function () {
    ['sheger' => $sheger] = buildEthiopiaHierarchy();

    $sebeta = Jurisdiction::create([
        'name' => 'Sebeta Sub-city', 'type' => 'sub_city', 'code' => 'SB', 'level' => 3,
        'parent_id' => $sheger->id,
    ]);

    $gelanWoreda = Jurisdiction::where('code', 'W01')->first();

    $sebetaWoreda = Jurisdiction::create([
        'name' => 'Sebeta Woreda 01', 'type' => 'woreda', 'code' => 'W01', 'level' => 4,
        'parent_id' => $sebeta->id,
    ]);

    expect($sebetaWoreda->full_path_code)->toBe('ET/OR/SH/SB/W01');
    expect($gelanWoreda->full_path_code)->toBe('ET/OR/SH/GL/W01');
    expect($sebetaWoreda->id)->not->toBe($gelanWoreda->id);
});

it('rejects duplicate code under the same parent', function () {
    ['sheger' => $sheger] = buildEthiopiaHierarchy();

    expect(fn () => Jurisdiction::create([
        'name' => 'Duplicate', 'type' => 'sub_city', 'code' => 'GL', 'level' => 3,
        'parent_id' => $sheger->id,
    ]))->toThrow(\Illuminate\Database\QueryException::class);
});

it('cascades full_path_code to children when parent code changes', function () {
    ['gelan' => $gelan, 'woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create([
        'jurisdiction_id' => $woreda->id,
        'name' => 'Block B01',
        'code' => 'B01',
    ]);

    $gelan->update(['code' => 'GN']);

    $woreda->refresh();
    $block->refresh();

    expect($woreda->full_path_code)->toBe('ET/OR/SH/GN/W01');
    expect($block->full_path_code)->toBe('ET/OR/SH/GN/W01');
});

// ─── 2. Road hierarchy ────────────────────────────────────────────────────────

it('creates a road hierarchy and parent_road_id self-reference works', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $mainRoad = Road::create([
        'jurisdiction_id' => $woreda->id,
        'name'            => 'Gelan Main Road',
        'road_type'       => 'main',
        'code'            => 'GL-MAIN-01',
    ]);

    $laneRoad = Road::create([
        'jurisdiction_id' => $woreda->id,
        'parent_road_id'  => $mainRoad->id,
        'name'            => 'Gelan Lane 01',
        'road_type'       => 'lane',
        'code'            => 'GL-LANE-01',
    ]);

    expect($laneRoad->parentRoad->id)->toBe($mainRoad->id);
    expect($mainRoad->childRoads()->count())->toBe(1);
});

it('lane road survives parent road deletion (nullOnDelete)', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $mainRoad = Road::create([
        'jurisdiction_id' => $woreda->id,
        'name' => 'Main Road', 'road_type' => 'main',
    ]);
    $laneRoad = Road::create([
        'jurisdiction_id' => $woreda->id,
        'parent_road_id'  => $mainRoad->id,
        'name' => 'Lane Road', 'road_type' => 'lane',
    ]);

    $mainRoad->delete(); // soft-delete — FK not triggered

    $laneRoad->refresh();
    expect($laneRoad->parent_road_id)->toBe($mainRoad->id);
    expect($laneRoad->deleted_at)->toBeNull();

    $mainRoad->forceDelete(); // hard-delete — ON DELETE SET NULL fires
    $laneRoad->refresh();
    expect($laneRoad->parent_road_id)->toBeNull();
    expect($laneRoad->deleted_at)->toBeNull();
});

// ─── 3. Block creation ────────────────────────────────────────────────────────

it('block full_path_code mirrors parent jurisdiction full_path_code', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create([
        'jurisdiction_id' => $woreda->id,
        'name' => 'Block B01',
        'code' => 'B01',
    ]);

    $block->refresh();

    expect($block->full_path_code)->toBe('ET/OR/SH/GL/W01');
});

it('rejects duplicate block code within the same jurisdiction', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'Block B01', 'code' => 'B01']);

    expect(fn () => Block::create([
        'jurisdiction_id' => $woreda->id, 'name' => 'Block B01 Dup', 'code' => 'B01',
    ]))->toThrow(\Illuminate\Database\QueryException::class);
});

it('allows same block code in different jurisdictions', function () {
    ['sheger' => $sheger, 'woreda' => $woreda] = buildEthiopiaHierarchy();

    $sebeta = Jurisdiction::create([
        'name' => 'Sebeta Sub-city', 'type' => 'sub_city', 'code' => 'SB',
        'level' => 3, 'parent_id' => $sheger->id,
    ]);
    $sebetaWoreda = Jurisdiction::create([
        'name' => 'Sebeta Woreda 01', 'type' => 'woreda', 'code' => 'W01',
        'level' => 4, 'parent_id' => $sebeta->id,
    ]);

    $blockInGelan  = Block::create(['jurisdiction_id' => $woreda->id,      'name' => 'B01', 'code' => 'B01']);
    $blockInSebeta = Block::create(['jurisdiction_id' => $sebetaWoreda->id, 'name' => 'B01', 'code' => 'B01']);

    expect($blockInGelan->full_path_code)->toBe('ET/OR/SH/GL/W01');
    expect($blockInSebeta->full_path_code)->toBe('ET/OR/SH/SB/W01');
    expect($blockInGelan->id)->not->toBe($blockInSebeta->id);
});

// ─── 4. Property registration ─────────────────────────────────────────────────

it('generates correct full_code for a property', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create([
        'jurisdiction_id' => $woreda->id, 'name' => 'Block B01', 'code' => 'B01',
    ]);
    $block->refresh();

    $service  = app(PropertyCodeService::class);
    $fullCode = $service->generateFullCode($block, 1);

    expect($fullCode)->toBe('ET-OR-SH-GL-W01-B01-000001');
});

it('generates QR token on property creation and it is immutable', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create([
        'jurisdiction_id' => $woreda->id, 'name' => 'Block B01', 'code' => 'B01',
    ]);
    $block->refresh();

    $type     = seedResidentialType();
    $service  = app(PropertyCodeService::class);

    $property = Property::create([
        'block_id'         => $block->id,
        'property_number'  => 1,
        'full_code'        => $service->generateFullCode($block, 1),
        'property_type_id' => $type->id,
        'status'           => PropertyStatus::Pending,
        'qr_token'         => (string) Str::uuid(),
    ]);

    $originalToken = $property->qr_token;
    expect($originalToken)->not->toBeEmpty();

    // Attempt to change QR token — observer should revert it
    $property->update(['qr_token' => 'fake-token-attempt']);
    $property->refresh();

    expect($property->qr_token)->toBe($originalToken);
});

it('rejects duplicate property_number within the same block', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create([
        'jurisdiction_id' => $woreda->id, 'name' => 'Block B01', 'code' => 'B01',
    ]);
    $block->refresh();

    $type    = seedResidentialType();
    $service = app(PropertyCodeService::class);

    Property::create([
        'block_id'         => $block->id,
        'property_number'  => 1,
        'full_code'        => $service->generateFullCode($block, 1),
        'property_type_id' => $type->id,
        'status'           => PropertyStatus::Pending,
        'qr_token'         => (string) Str::uuid(),
    ]);

    expect(fn () => Property::create([
        'block_id'         => $block->id,
        'property_number'  => 1,
        'full_code'        => $service->generateFullCode($block, 1) . '-dup',
        'property_type_id' => $type->id,
        'status'           => PropertyStatus::Pending,
        'qr_token'         => (string) Str::uuid(),
    ]))->toThrow(\Illuminate\Database\QueryException::class);
});

it('allows same property_number in different blocks', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block1 = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block2 = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B02', 'code' => 'B02']);
    $block1->refresh();
    $block2->refresh();

    $type    = seedResidentialType();
    $service = app(PropertyCodeService::class);

    $p1 = Property::create([
        'block_id' => $block1->id, 'property_number' => 1,
        'full_code' => $service->generateFullCode($block1, 1),
        'property_type_id' => $type->id, 'status' => PropertyStatus::Pending,
        'qr_token' => (string) Str::uuid(),
    ]);
    $p2 = Property::create([
        'block_id' => $block2->id, 'property_number' => 1,
        'full_code' => $service->generateFullCode($block2, 1),
        'property_type_id' => $type->id, 'status' => PropertyStatus::Pending,
        'qr_token' => (string) Str::uuid(),
    ]);

    expect($p1->full_code)->toBe('ET-OR-SH-GL-W01-B01-000001');
    expect($p2->full_code)->toBe('ET-OR-SH-GL-W01-B02-000001');
    expect($p1->id)->not->toBe($p2->id);
});

it('formatted_property_number accessor zero-pads correctly', function () {
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block->refresh();

    $type    = seedResidentialType();
    $service = app(PropertyCodeService::class);

    $property = Property::create([
        'block_id'         => $block->id,
        'property_number'  => 42,
        'full_code'        => $service->generateFullCode($block, 42),
        'property_type_id' => $type->id,
        'status'           => PropertyStatus::Pending,
        'qr_token'         => (string) Str::uuid(),
    ]);

    expect($property->formatted_property_number)->toBe('000042');
});

// ─── 5. PropertyStatus state machine ─────────────────────────────────────────

it('PropertyStatus state machine allows valid transitions', function () {
    expect(PropertyStatus::Pending->canTransitionTo(PropertyStatus::Active))->toBeTrue();
    expect(PropertyStatus::Active->canTransitionTo(PropertyStatus::Vacant))->toBeTrue();
    expect(PropertyStatus::Active->canTransitionTo(PropertyStatus::Demolished))->toBeTrue();
    expect(PropertyStatus::Demolished->canTransitionTo(PropertyStatus::Active))->toBeFalse();
    expect(PropertyStatus::Demolished->isTerminal())->toBeTrue();
});

it('PropertyStatus state machine blocks invalid transitions', function () {
    expect(PropertyStatus::Pending->canTransitionTo(PropertyStatus::Demolished))->toBeFalse();
    expect(PropertyStatus::Demolished->canTransitionTo(PropertyStatus::Vacant))->toBeFalse();
    expect(PropertyStatus::Vacant->canTransitionTo(PropertyStatus::Pending))->toBeFalse();
});

// ─── 6. Cascade: jurisdiction path change → blocks → properties ───────────────

it('property full_code remains immutable when ancestor jurisdiction code changes', function () {
    ['gelan' => $gelan, 'woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block->refresh();

    $type    = seedResidentialType();
    $service = app(PropertyCodeService::class);

    $property = Property::create([
        'block_id'         => $block->id,
        'property_number'  => 1,
        'full_code'        => $service->generateFullCode($block, 1),
        'property_type_id' => $type->id,
        'status'           => PropertyStatus::Pending,
        'qr_token'         => (string) Str::uuid(),
    ]);

    expect($property->full_code)->toBe('ET-OR-SH-GL-W01-B01-000001');

    $gelan->update(['code' => 'GN']);

    // Under Phase 3B snapshot architecture, historical property codes remain immutable
    $property->refresh();
    expect($property->full_code)->toBe('ET-OR-SH-GL-W01-B01-000001');
});

// ─── 7. API: unauthenticated requests rejected ────────────────────────────────

it('rejects unauthenticated requests to all property registry endpoints', function () {
    test()->getJson('/api/admin/jurisdictions')->assertStatus(401);
    test()->getJson('/api/admin/roads')->assertStatus(401);
    test()->getJson('/api/admin/blocks')->assertStatus(401);
    test()->getJson('/api/admin/properties')->assertStatus(401);
});

// ─── 8. API: Jurisdiction CRUD ────────────────────────────────────────────────

it('admin can create a jurisdiction via API and full_path is returned', function () {
    $admin = makeAdmin();

    $response = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/jurisdictions', [
            'name'  => 'Ethiopia',
            'type'  => 'country',
            'code'  => 'ET',
            'level' => 0,
        ]);

    $response->assertStatus(201)
        ->assertJsonPath('data.name', 'Ethiopia')
        ->assertJsonPath('data.full_path_code', 'ET')
        ->assertJsonPath('data.full_path', 'Ethiopia');
});

it('admin can create full hierarchy via API and paths are correct', function () {
    $admin = makeAdmin();

    $ethiopia = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/jurisdictions', ['name' => 'Ethiopia', 'type' => 'country', 'code' => 'ET', 'level' => 0])
        ->assertStatus(201)->json('data');

    $oromia = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/jurisdictions', ['name' => 'Oromia', 'type' => 'region', 'code' => 'OR', 'level' => 1, 'parent_id' => $ethiopia['id']])
        ->assertStatus(201)->json('data');

    $sheger = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/jurisdictions', ['name' => 'Sheger', 'type' => 'city', 'code' => 'SH', 'level' => 2, 'parent_id' => $oromia['id']])
        ->assertStatus(201)->json('data');

    expect($sheger['full_path_code'])->toBe('ET/OR/SH');
    expect($sheger['full_path'])->toBe('Ethiopia → Oromia → Sheger');
});

it('API rejects duplicate code under same parent', function () {
    $admin = makeAdmin();

    test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/jurisdictions', ['name' => 'Ethiopia', 'type' => 'country', 'code' => 'ET', 'level' => 0])
        ->assertStatus(201);

    test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/jurisdictions', ['name' => 'Ethiopia Dup', 'type' => 'country', 'code' => 'ET', 'level' => 0])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['code']);
});

// ─── 9. API: Block CRUD ───────────────────────────────────────────────────────

it('admin can create a block via API only on a terminal jurisdiction', function () {
    $admin = makeAdmin();
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/blocks', [
            'jurisdiction_id' => $woreda->id,
            'name'            => 'Block B01',
            'code'            => 'B01',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['jurisdiction_id']);

    \App\Models\JurisdictionType::firstOrCreate(
        ['code' => 'blokii'],
        ['name' => 'Block (Oromia)', 'level' => 9, 'is_terminal' => true]
    );

    $blokii = Jurisdiction::create([
        'name' => 'Blokii 01', 'type' => 'blokii', 'code' => 'BLK01',
        'parent_id' => $woreda->id,
    ]);

    $response = test()->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/jurisdictions/{$blokii->id}/block");

    $response->assertStatus(200)
        ->assertJsonPath('data.code', 'BLK01')
        ->assertJsonPath('data.full_path_code', 'ET/OR/SH/GL/W01');
});

// ─── 10. API: Property registration ──────────────────────────────────────────

it('admin can register a property via API and full_code + QR token are generated', function () {
    $admin = makeAdmin();
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block->refresh();

    $type = seedResidentialType();

    $response = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/properties', [
            'block_id'         => $block->id,
            'property_type_id' => $type->id,
        ]);

    $response->assertStatus(201);

    $data = $response->json('data');
    expect($data['full_code'])->toStartWith('ET-OR-SH-GL-W01-B01-');
    expect($data['qr_token'])->not->toBeEmpty();
    expect($data['status'])->toBe('pending');
    expect($data['property_number'])->toBe(1);
});

it('admin can register multiple properties and property_numbers auto-increment', function () {
    $admin = makeAdmin();
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block->refresh();

    $type = seedResidentialType();

    $p1 = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/properties', ['block_id' => $block->id, 'property_type_id' => $type->id])
        ->assertStatus(201)->json('data');

    $p2 = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/properties', ['block_id' => $block->id, 'property_type_id' => $type->id])
        ->assertStatus(201)->json('data');

    expect($p1['property_number'])->toBe(1);
    expect($p2['property_number'])->toBe(2);
    expect($p1['full_code'])->toBe('ET-OR-SH-GL-W01-B01-000001');
    expect($p2['full_code'])->toBe('ET-OR-SH-GL-W01-B01-000002');
});

// ─── 11. API: Property status transition ─────────────────────────────────────

it('admin can transition property status via API with valid transition', function () {
    $admin = makeAdmin();
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block->refresh();

    $type = seedResidentialType();

    $property = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/properties', ['block_id' => $block->id, 'property_type_id' => $type->id])
        ->assertStatus(201)->json('data');

    // pending → active (valid)
    test()->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/properties/{$property['id']}/status", ['status' => 'active'])
        ->assertStatus(200)
        ->assertJsonPath('data.status', 'active');
});

it('API blocks invalid property status transition', function () {
    $admin = makeAdmin();
    ['woreda' => $woreda] = buildEthiopiaHierarchy();

    $block = Block::create(['jurisdiction_id' => $woreda->id, 'name' => 'B01', 'code' => 'B01']);
    $block->refresh();

    $type = seedResidentialType();

    $property = test()->actingAs($admin, 'sanctum')
        ->postJson('/api/admin/properties', ['block_id' => $block->id, 'property_type_id' => $type->id])
        ->assertStatus(201)->json('data');

    // pending → demolished (not allowed by state machine)
    test()->actingAs($admin, 'sanctum')
        ->postJson("/api/admin/properties/{$property['id']}/status", ['status' => 'demolished'])
        ->assertStatus(422);
});

// ─── 12. API: Tree endpoint ───────────────────────────────────────────────────

it('jurisdiction tree endpoint returns full nested subtree', function () {
    $admin = makeAdmin();
    ['ethiopia' => $ethiopia] = buildEthiopiaHierarchy();

    $response = test()->actingAs($admin, 'sanctum')
        ->getJson("/api/admin/jurisdictions/{$ethiopia->id}/tree");

    $response->assertStatus(200);

    $data = $response->json('data');
    expect($data['name'])->toBe('Ethiopia');
    expect($data['children'])->not->toBeEmpty();
    expect($data['children'][0]['name'])->toBe('Oromia');
});
