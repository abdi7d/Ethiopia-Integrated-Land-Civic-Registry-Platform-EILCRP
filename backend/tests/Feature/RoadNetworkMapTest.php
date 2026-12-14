<?php

use App\Models\Jurisdiction;
use App\Models\Road;
use App\Models\User;
use Spatie\Permission\Models\Role;

it('returns an expanded road network map with geometry in one request', function () {
    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole('superadmin');

    $ethiopia = Jurisdiction::create(['name' => 'Ethiopia', 'type' => 'country', 'code' => 'ET']);
    $oromia = Jurisdiction::create(['name' => 'Oromia', 'type' => 'region', 'code' => 'OR', 'parent_id' => $ethiopia->id]);
    $sheger = Jurisdiction::create(['name' => 'Sheger City', 'type' => 'city', 'code' => 'SH', 'parent_id' => $oromia->id]);
    $gelan = Jurisdiction::create(['name' => 'Gelan Sub-city', 'type' => 'sub_city', 'code' => 'GL', 'parent_id' => $sheger->id]);
    $woreda = Jurisdiction::create(['name' => 'Gelan Woreda 01', 'type' => 'woreda', 'code' => 'W01', 'parent_id' => $gelan->id]);

    $main = Road::create([
        'jurisdiction_public_id' => $woreda->public_id,
        'name'                   => 'Network Main',
        'road_type'              => 'main',
        'code'                   => 'NET-MAIN',
        'geometry_wkt'           => 'LINESTRING(38.75 8.98, 38.76 8.99)',
    ]);

    $child = Road::create([
        'jurisdiction_public_id' => $woreda->public_id,
        'parent_road_id'         => $main->id,
        'name'                   => 'Network Lane',
        'road_type'              => 'lane',
        'code'                   => 'NET-LANE',
        'start_latitude'         => 8.98,
        'start_longitude'        => 38.75,
        'end_latitude'           => 8.985,
        'end_longitude'          => 38.755,
    ]);

    $response = $this->actingAs($admin)->getJson(
        '/api/admin/roads/network-map?jurisdiction_public_id=' . $woreda->public_id
    );

    $response->assertOk();

    $ids = collect($response->json('data'))->pluck('id')->all();
    expect($ids)->toContain($main->id, $child->id);
});
