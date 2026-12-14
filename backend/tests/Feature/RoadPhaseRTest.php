<?php

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Models\Jurisdiction;
use App\Models\Road;
use App\Models\RoadAsset;
use App\Models\RoadTypeDefinition;
use App\Models\User;
use App\Services\Road\RoadJurisdictionService;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

function phaseRAdmin(): User
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole('superadmin');

    RoadTypeDefinition::firstOrCreate(
        ['code' => 'arterial'],
        ['label' => 'Arterial Road', 'color' => '#C1121F', 'level' => 1, 'is_active' => true]
    );
    RoadTypeDefinition::firstOrCreate(
        ['code' => 'avenue'],
        ['label' => 'Avenue', 'color' => '#003049', 'level' => 2, 'is_active' => true]
    );
    RoadTypeDefinition::firstOrCreate(
        ['code' => 'local'],
        ['label' => 'Local Street', 'color' => '#669BBC', 'level' => 3, 'is_active' => true]
    );

    return $admin;
}

it('auto-detects intersecting jurisdictions from road centerline geometry', function () {
    $admin = phaseRAdmin();

    $region = Jurisdiction::create([
        'name' => 'Addis Ababa Region',
        'type' => 'region',
        'code' => 'AA-REG',
        'status' => 'published',
        'is_active' => true,
    ]);

    $woredaA = Jurisdiction::create([
        'name' => 'Kirkos Woreda',
        'type' => 'woreda',
        'code' => 'KRK-01',
        'parent_id' => $region->id,
        'status' => 'published',
        'is_active' => true,
    ]);

    $woredaB = Jurisdiction::create([
        'name' => 'Bole Woreda',
        'type' => 'woreda',
        'code' => 'BOL-01',
        'parent_id' => $region->id,
        'status' => 'published',
        'is_active' => true,
    ]);

    DB::statement("UPDATE jurisdictions SET jurisdiction_geometry = ST_GeomFromText('POLYGON((38.74 8.98, 38.76 8.98, 38.76 9.00, 38.74 9.00, 38.74 8.98))', 4326) WHERE id = {$woredaA->id}");
    DB::statement("UPDATE jurisdictions SET jurisdiction_geometry = ST_GeomFromText('POLYGON((38.76 8.98, 38.78 8.98, 38.78 9.00, 38.76 9.00, 38.76 8.98))', 4326) WHERE id = {$woredaB->id}");

    $service = app(RoadJurisdictionService::class);
    
    $lineWkt = 'LINESTRING(38.75 8.99, 38.77 8.99)';
    $results = $service->detectIntersectingJurisdictions($lineWkt);

    expect($results)->toBeArray();
    $matchedPublicIds = collect($results)->pluck('public_id')->toArray();
    
    expect($matchedPublicIds)->toContain($woredaA->public_id);
    expect($matchedPublicIds)->toContain($woredaB->public_id);
});

it('previews intersecting jurisdictions via API endpoint', function () {
    $admin = phaseRAdmin();

    $woreda = Jurisdiction::create([
        'name' => 'Kazanchis Woreda',
        'type' => 'woreda',
        'code' => 'KAZ-01',
        'status' => 'published',
        'is_active' => true,
    ]);

    DB::statement("UPDATE jurisdictions SET jurisdiction_geometry = ST_GeomFromText('POLYGON((38.75 8.98, 38.77 8.98, 38.77 9.02, 38.75 9.02, 38.75 8.98))', 4326) WHERE id = {$woreda->id}");

    $response = $this->actingAs($admin)->postJson('/api/admin/roads/preview-jurisdictions', [
        'geometry_wkt' => 'LINESTRING(38.755 8.99, 38.765 9.01)',
    ]);

    $response->assertOk();
    $response->assertJsonStructure([
        'data' => [
            '*' => [
                'public_id',
                'name',
                'type',
                'level',
                'sequence',
                'is_primary',
                'intersect_length_meters',
            ],
        ],
    ]);

    $data = $response->json('data');
    expect(collect($data)->pluck('public_id'))->toContain($woreda->public_id);
});

it('creates road storing jurisdiction_public_id and served jurisdictions with public_id', function () {
    $admin = phaseRAdmin();

    $woreda = Jurisdiction::create([
        'name' => 'Primary Woreda',
        'type' => 'woreda',
        'code' => 'PRI-01',
        'status' => 'published',
        'is_active' => true,
    ]);

    $secondary = Jurisdiction::create([
        'name' => 'Secondary Woreda',
        'type' => 'woreda',
        'code' => 'SEC-01',
        'status' => 'published',
        'is_active' => true,
    ]);

    $response = $this->actingAs($admin)->postJson('/api/admin/roads', [
        'name' => 'Phase-R Highway',
        'code' => 'PR-HWY-01',
        'road_type' => 'arterial',
        'jurisdiction_public_id' => $woreda->public_id,
        'intersecting_jurisdiction_public_ids' => [
            $woreda->public_id,
            $secondary->public_id,
        ],
        'geometry_wkt' => 'LINESTRING(38.75 8.99, 38.77 8.99)',
    ]);

    $response->assertCreated();
    $roadId = $response->json('data.id');

    $road = Road::find($roadId);
    expect($road->jurisdiction_public_id)->toBe($woreda->public_id);

    $served = $road->servedJurisdictions()->get();
    expect($served->pluck('public_id'))->toContain($woreda->public_id);
    expect($served->pluck('public_id'))->toContain($secondary->public_id);
});

it('filters roads using jurisdiction_public_id through the registry client', function () {
    $admin = phaseRAdmin();

    $parent = Jurisdiction::create([
        'name' => 'Grand Region',
        'type' => 'region',
        'code' => 'GR-01',
        'status' => 'published',
        'is_active' => true,
    ]);

    $child = Jurisdiction::create([
        'name' => 'Child Woreda',
        'type' => 'woreda',
        'code' => 'CW-01',
        'parent_id' => $parent->id,
        'status' => 'published',
        'is_active' => true,
    ]);

    $other = Jurisdiction::create([
        'name' => 'Unrelated Region',
        'type' => 'region',
        'code' => 'UR-01',
        'status' => 'published',
        'is_active' => true,
    ]);

    $roadInChild = Road::create([
        'name' => 'Child Local Road',
        'code' => 'CLR-01',
        'road_type' => 'local',
        'jurisdiction_id' => $child->id,
        'jurisdiction_public_id' => $child->public_id,
    ]);

    $roadInOther = Road::create([
        'name' => 'Other Local Road',
        'code' => 'OLR-01',
        'road_type' => 'local',
        'jurisdiction_id' => $other->id,
        'jurisdiction_public_id' => $other->public_id,
    ]);

    $response = $this->actingAs($admin)->getJson("/api/admin/roads?jurisdiction_public_id={$parent->public_id}");

    $response->assertOk();
    $returnedCodes = collect($response->json('data'))->pluck('code')->toArray();

    expect($returnedCodes)->toContain('CLR-01');
    expect($returnedCodes)->not->toContain('OLR-01');
});

it('supports creating and managing all Phase-R road infrastructure asset types', function () {
    $admin = phaseRAdmin();

    $woreda = Jurisdiction::create([
        'name' => 'Infrastructure Woreda',
        'type' => 'woreda',
        'code' => 'INFRA-W01',
        'status' => 'published',
        'is_active' => true,
    ]);

    $road = Road::create([
        'name' => 'Infrastructure Corridor',
        'code' => 'INFRA-01',
        'road_type' => 'avenue',
        'jurisdiction_id' => $woreda->id,
        'jurisdiction_public_id' => $woreda->public_id,
    ]);

    $types = [
        RoadAsset::TYPE_TRAFFIC_LIGHT,
        RoadAsset::TYPE_STREET_CAMERA,
        RoadAsset::TYPE_SPEED_RADAR,
        RoadAsset::TYPE_STREET_LIGHT,
        RoadAsset::TYPE_SIGNAGE_BOARD,
    ];

    foreach ($types as $idx => $type) {
        $response = $this->actingAs($admin)->postJson("/api/admin/roads/{$road->id}/assets", [
            'type' => $type,
            'name' => "Corridor Asset {$idx}",
            'asset_code' => "EQ-{$type}-{$idx}",
            'status' => 'active',
            'latitude' => 8.980 + ($idx * 0.001),
            'longitude' => 38.750 + ($idx * 0.001),
        ]);

        $response->assertCreated();
    }

    $listResponse = $this->actingAs($admin)->getJson("/api/admin/roads/{$road->id}/assets");
    $listResponse->assertOk();
    expect($listResponse->json('data'))->toHaveCount(5);
});
