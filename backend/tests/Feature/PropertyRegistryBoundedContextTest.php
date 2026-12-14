<?php

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Enums\PropertyStatus;
use App\Models\Property;
use App\Models\PropertyCategory;
use App\Models\PropertyType;
use App\Models\User;
use App\Services\PropertyRegistry\PropertyRegistrationService;
use App\Services\PropertyRegistry\PropertySequenceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Tests\Fakes\FakeJurisdictionRegistryClient;

uses(RefreshDatabase::class);

beforeEach(function () {
    // Bind the in-memory fake client in the service container
    $this->fakeRegistry = new FakeJurisdictionRegistryClient();
    $this->app->instance(JurisdictionRegistryClient::class, $this->fakeRegistry);

    Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
    $this->admin = User::factory()->create(['is_active' => true]);
    $this->admin->assignRole('superadmin');

    $this->category = PropertyCategory::firstOrCreate(
        ['code' => 'residential'],
        ['name' => 'Residential', 'sort_order' => 1, 'is_active' => true]
    );

    $this->propertyType = PropertyType::firstOrCreate(
        ['code' => 'single_family'],
        [
            'property_category_id' => $this->category->id,
            'name'                 => 'Single Family Home',
            'is_active'            => true,
            'sort_order'           => 1,
            'schema_version'       => 1,
        ]
    );
});

it('registers and retrieves a property with ZERO queries to Jurisdiction Registry tables', function () {
    $executedQueries = [];
    DB::listen(function ($query) use (&$executedQueries) {
        $executedQueries[] = strtolower($query->sql);
    });

    $registrationService = app(PropertyRegistrationService::class);
    $terminalPublicId = '018f8b3c-7000-7000-8000-000000000001';

    // 1. Register a property through the bounded context service
    $property = $registrationService->registerProperty([
        'jurisdiction_public_id' => $terminalPublicId,
        'property_type_id'       => $this->propertyType->id,
        'status'                 => PropertyStatus::Active->value,
        'land_area_sqm'          => 250.0,
        'registered_by_user_id'  => $this->admin->id,
    ]);

    expect($property)->not->toBeNull();
    expect($property->jurisdiction_public_id)->toBe($terminalPublicId);
    expect($property->jurisdiction_snapshot)->toBeArray();
    expect($property->jurisdiction_snapshot['jurisdiction_name_at_registration'])->toBe('Gelan Terminal Unit 01');
    expect($property->full_code)->toContain('ET-OR-SH-GL-TU01-');

    // 2. Fetch property dashboard stats via API
    $response = $this->actingAs($this->admin)->getJson('/api/admin/property-registry/stats');
    $response->assertStatus(200);

    // 3. Inspect executed queries: Must NOT contain ANY table in the Jurisdiction Registry domain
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
            expect($hasForbidden)->toBe(0, "Property workflow executed forbidden SQL against Registry table '{$table}': {$sql}");
        }
    }
});

it('verifies that Property model has no jurisdiction relationship method', function () {
    $property = new Property();
    expect(method_exists($property, 'jurisdiction'))->toBeFalse();
    expect(method_exists($property, 'block'))->toBeFalse();
});
