<?php

use App\Models\Jurisdiction;
use App\Models\Road;
use App\Models\RoadAsset;
use App\Models\User;
use Spatie\Permission\Models\Role;

function roadAssetAdmin(): User
{
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole('superadmin');

    return $admin;
}

function seedRoadForAssets(string $code = 'ASSET-RD'): Road
{
    $ethiopia = Jurisdiction::create(['name' => 'Ethiopia', 'type' => 'country', 'code' => 'ET-AS']);
    $woreda = Jurisdiction::create([
        'name'      => 'Asset Woreda',
        'type'      => 'woreda',
        'code'      => 'W-AS',
        'parent_id' => $ethiopia->id,
    ]);

    return Road::create([
        'jurisdiction_id' => $woreda->id,
        'name'            => 'Managed Road',
        'road_type'       => 'main',
        'code'            => $code,
        'geometry_wkt'    => 'LINESTRING(38.75 8.98, 38.76 8.99)',
    ]);
}

it('lists only assets that belong to the requested road', function () {
    $admin = roadAssetAdmin();
    $roadA = seedRoadForAssets('RD-A');
    $roadB = Road::create([
        'jurisdiction_id' => $roadA->jurisdiction_id,
        'name'            => 'Other Road',
        'road_type'       => 'lane',
        'code'            => 'RD-B',
    ]);

    $roadA->assets()->create([
        'type'      => RoadAsset::TYPE_TRAFFIC_LIGHT,
        'name'      => 'Light A',
        'status'    => 'active',
        'latitude'  => 8.981,
        'longitude' => 38.751,
    ]);
    $roadB->assets()->create([
        'type'   => RoadAsset::TYPE_STREET_CAMERA,
        'name'   => 'Cam B',
        'status' => 'active',
    ]);

    $response = $this->actingAs($admin)->getJson("/api/admin/roads/{$roadA->id}/assets");

    $response->assertOk();
    $ids = collect($response->json('data'))->pluck('name')->all();
    expect($ids)->toContain('Light A')->not->toContain('Cam B');
});

it('creates a traffic light and a street camera on the same road', function () {
    $admin = roadAssetAdmin();
    $road = seedRoadForAssets();

    $light = $this->actingAs($admin)->postJson("/api/admin/roads/{$road->id}/assets", [
        'type'      => 'traffic_light',
        'name'      => 'Bole intersection',
        'code'      => 'TL-01',
        'status'    => 'active',
        'latitude'  => 8.982,
        'longitude' => 38.752,
    ]);
    $light->assertCreated();
    expect($light->json('data.type'))->toBe('traffic_light');
    expect($light->json('data.road_id'))->toBe($road->id);

    $camera = $this->actingAs($admin)->postJson("/api/admin/roads/{$road->id}/assets", [
        'type'      => 'street_camera',
        'name'      => 'East pole cam',
        'code'      => 'CAM-01',
        'latitude'  => 8.983,
        'longitude' => 38.753,
    ]);
    $camera->assertCreated();
    expect($camera->json('data.status'))->toBe('active');

    $filtered = $this->actingAs($admin)->getJson("/api/admin/roads/{$road->id}/assets?type=street_camera");
    $filtered->assertOk();
    expect($filtered->json('data'))->toHaveCount(1);
    expect($filtered->json('data.0.code'))->toBe('CAM-01');
});

it('rejects an asset that belongs to a different road', function () {
    $admin = roadAssetAdmin();
    $roadA = seedRoadForAssets('RD-X');
    $roadB = Road::create([
        'jurisdiction_id' => $roadA->jurisdiction_id,
        'name'            => 'Second Road',
        'road_type'       => 'block',
        'code'            => 'RD-Y',
    ]);
    $asset = $roadA->assets()->create([
        'type'   => RoadAsset::TYPE_TRAFFIC_LIGHT,
        'name'   => 'Owned by A',
        'status' => 'active',
    ]);

    $this->actingAs($admin)
        ->putJson("/api/admin/roads/{$roadB->id}/assets/{$asset->id}", ['name' => 'Hijack'])
        ->assertNotFound();

    $this->actingAs($admin)
        ->deleteJson("/api/admin/roads/{$roadB->id}/assets/{$asset->id}")
        ->assertNotFound();
});

it('updates and soft-deletes a road asset', function () {
    $admin = roadAssetAdmin();
    $road = seedRoadForAssets('RD-UPD');
    $asset = $road->assets()->create([
        'type'   => RoadAsset::TYPE_STREET_CAMERA,
        'name'   => 'Old name',
        'status' => 'active',
        'code'   => 'CAM-09',
    ]);

    $this->actingAs($admin)
        ->putJson("/api/admin/roads/{$road->id}/assets/{$asset->id}", [
            'name'   => 'North camera',
            'status' => 'maintenance',
        ])
        ->assertOk()
        ->assertJsonPath('data.name', 'North camera')
        ->assertJsonPath('data.status', 'maintenance');

    $this->actingAs($admin)
        ->deleteJson("/api/admin/roads/{$road->id}/assets/{$asset->id}")
        ->assertOk();

    expect(RoadAsset::find($asset->id))->toBeNull();
    expect(RoadAsset::withTrashed()->find($asset->id))->not->toBeNull();
});

it('enforces unique asset codes per road and type', function () {
    $admin = roadAssetAdmin();
    $road = seedRoadForAssets('RD-UNIQ');

    $this->actingAs($admin)->postJson("/api/admin/roads/{$road->id}/assets", [
        'type' => 'traffic_light',
        'name' => 'First',
        'code' => 'TL-01',
    ])->assertCreated();

    $this->actingAs($admin)->postJson("/api/admin/roads/{$road->id}/assets", [
        'type' => 'traffic_light',
        'name' => 'Duplicate',
        'code' => 'TL-01',
    ])->assertUnprocessable();

    $this->actingAs($admin)->postJson("/api/admin/roads/{$road->id}/assets", [
        'type' => 'street_camera',
        'name' => 'Same code different type',
        'code' => 'TL-01',
    ])->assertCreated();
});
