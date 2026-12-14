<?php

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Models\Road;
use App\Models\RoadTypeDefinition;
use App\Models\User;
use App\Services\Road\RoadRegistryContextService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Tests\Fakes\FakeJurisdictionRegistryClient;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->fakeRegistry = new FakeJurisdictionRegistryClient();
    $this->app->instance(JurisdictionRegistryClient::class, $this->fakeRegistry);

    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $this->admin = User::factory()->create(['is_active' => true]);
    $this->admin->assignRole('superadmin');

    $this->roadType = RoadTypeDefinition::firstOrCreate(
        ['code' => 'avenue'],
        ['label' => 'Avenue', 'level' => 2, 'is_active' => true]
    );
});

it('creates and manages a road with ZERO queries to Jurisdiction Registry tables', function () {
    $executedQueries = [];
    DB::listen(function ($query) use (&$executedQueries) {
        $executedQueries[] = strtolower($query->sql);
    });

    $terminalPublicId = '018f8b3c-7000-7000-8000-000000000001';

    // 1. Create a road directly in the Road Network bounded context
    $road = Road::create([
        'road_code'              => 'RD-GL-001',
        'name'                   => 'Gelan Central Avenue',
        'road_type'              => 'avenue',
        'road_type_id'           => $this->roadType->id,
        'surface_type'           => 'asphalt',
        'status'                 => 'operational',
        'jurisdiction_public_id' => $terminalPublicId,
        'is_active'              => true,
    ]);

    expect($road)->not->toBeNull();
    expect($road->jurisdiction_public_id)->toBe($terminalPublicId);

    // 2. Synchronize served jurisdictions cleanly in the Road-owned road_jurisdiction table
    $contextService = app(RoadRegistryContextService::class);
    $road = $contextService->syncRoadJurisdictions($road, [$terminalPublicId], $terminalPublicId);

    expect($road->roadJurisdictions()->count())->toBe(1);
    expect($road->roadJurisdictions()->first()->jurisdiction_public_id)->toBe($terminalPublicId);

    // 3. Query the road API
    $response = $this->actingAs($this->admin)->getJson('/api/admin/roads/' . $road->id);
    $response->assertStatus(200);

    // 4. Inspect executed queries: Must NOT contain ANY table in the Jurisdiction Registry domain
    $forbiddenTables = [
        'jurisdictions',
        'jurisdiction_types',
        'jurisdiction_type_rules',
        'jurisdiction_boundary_versions',
        'jurisdiction_hierarchy_versions',
        'jurisdiction_lineage',
        'jurisdiction_change_orders',
        'blocks',
    ];

    foreach ($executedQueries as $sql) {
        foreach ($forbiddenTables as $table) {
            $hasForbidden = preg_match('/\b(from|join|into|update)\s+[`"]?' . preg_quote($table, '/') . '[`"]?\b/i', $sql);
            expect($hasForbidden)->toBe(0, "Road workflow executed forbidden SQL against Registry table '{$table}': {$sql}");
        }
    }
});

it('verifies that Road model has no direct jurisdiction Eloquent relationship methods', function () {
    $road = new Road();
    expect(method_exists($road, 'jurisdiction'))->toBeFalse();
    expect(method_exists($road, 'jurisdictions'))->toBeFalse();
});
