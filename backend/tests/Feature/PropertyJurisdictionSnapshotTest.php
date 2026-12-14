<?php

namespace Tests\Feature;

use App\Models\Jurisdiction;
use App\Models\JurisdictionType;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Road;
use App\Models\User;
use App\Services\Jurisdiction\JurisdictionChangeOrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PropertyJurisdictionSnapshotTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;
    protected JurisdictionType $countryType;
    protected JurisdictionType $cityType;
    protected JurisdictionType $subCityType;
    protected JurisdictionType $woredaType;
    protected JurisdictionType $blockType;

    protected Jurisdiction $country;
    protected Jurisdiction $city;
    protected Jurisdiction $subCity;
    protected Jurisdiction $woreda;
    protected Jurisdiction $terminalBlock;

    protected PropertyType $propertyType;
    protected Road $road;

    protected function setUp(): void
    {
        parent::setUp();

        \Spatie\Permission\Models\Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $this->adminUser = User::factory()->create([
            'is_active' => true,
        ]);
        $this->adminUser->assignRole('superadmin');

        // Types
        $this->countryType = JurisdictionType::create(['code' => 'country', 'name' => 'Country', 'level' => 1, 'is_terminal' => false]);
        $this->cityType    = JurisdictionType::create(['code' => 'city', 'name' => 'City', 'level' => 2, 'is_terminal' => false]);
        $this->subCityType = JurisdictionType::create(['code' => 'sub_city', 'name' => 'Sub City', 'level' => 3, 'is_terminal' => false]);
        $this->woredaType  = JurisdictionType::create(['code' => 'woreda', 'name' => 'Woreda', 'level' => 4, 'is_terminal' => false]);
        $this->blockType   = JurisdictionType::create(['code' => 'block', 'name' => 'Block', 'level' => 5, 'is_terminal' => true]);

        // Hierarchy nodes
        $this->country = Jurisdiction::create([
            'name' => 'Ethiopia', 'code' => 'ET', 'type' => 'country', 'level' => 1, 'is_active' => true,
        ]);
        $this->city = Jurisdiction::create([
            'name' => 'Sheger City', 'code' => 'SH', 'type' => 'city', 'level' => 2, 'parent_id' => $this->country->id, 'is_active' => true,
        ]);
        $this->subCity = Jurisdiction::create([
            'name' => 'Gelan Sub-City', 'code' => 'GL', 'type' => 'sub_city', 'level' => 3, 'parent_id' => $this->city->id, 'is_active' => true,
        ]);
        $this->woreda = Jurisdiction::create([
            'name' => 'Gelan Woreda 01', 'code' => '01', 'type' => 'woreda', 'level' => 4, 'parent_id' => $this->subCity->id, 'is_active' => true,
        ]);
        $this->terminalBlock = Jurisdiction::create([
            'name' => 'Block 05', 'code' => 'B05', 'type' => 'block', 'level' => 5, 'parent_id' => $this->woreda->id, 'is_active' => true,
        ]);

        $this->road = Road::create([
            'name'            => 'Bole Main Avenue',
            'code'            => 'RD-001',
            'road_type'       => 'arterial',
            'jurisdiction_id' => $this->woreda->id,
            'is_active'       => true,
        ]);

        $category = \App\Models\PropertyCategory::create([
            'name'      => 'Residential',
            'code'      => 'residential',
            'is_active' => true,
        ]);

        $this->propertyType = PropertyType::create([
            'name'                 => 'Residential Villa',
            'code'                 => 'residential_villa',
            'property_category_id' => $category->id,
            'supports_units'       => false,
            'is_active'            => true,
        ]);
    }

    public function test_property_registration_creates_immutable_jurisdiction_snapshot(): void
    {
        $response = $this->actingAs($this->adminUser)
            ->postJson('/api/admin/properties', [
                'jurisdiction_public_id' => $this->terminalBlock->public_id,
                'property_type_id'       => $this->propertyType->id,
                'property_number'        => 101,
            ]);

        $response->assertStatus(201);

        $property = Property::where('property_number', 101)->firstOrFail();

        $this->assertEquals($this->terminalBlock->public_id, $property->jurisdiction_public_id);
        $this->assertNotNull($property->jurisdiction_snapshot);

        $snapshot = $property->jurisdiction_snapshot;
        $this->assertEquals($this->terminalBlock->public_id, $snapshot['jurisdiction_public_id']);
        $this->assertEquals('Block 05', $snapshot['jurisdiction_name_at_registration']);
        $this->assertEquals('block', $snapshot['jurisdiction_type_code']);
        $this->assertNotEmpty($snapshot['path_nodes']);
    }

    public function test_renaming_ancestor_jurisdiction_does_not_mutate_historical_property_snapshot(): void
    {
        // 1. Create property
        $response = $this->actingAs($this->adminUser)
            ->postJson('/api/admin/properties', [
                'jurisdiction_public_id' => $this->terminalBlock->public_id,
                'property_type_id'       => $this->propertyType->id,
                'property_number'        => 202,
            ]);
        $response->assertStatus(201);

        $property = Property::where('property_number', 202)->firstOrFail();
        $initialSnapshot = $property->jurisdiction_snapshot;
        $initialCode = $property->full_code;

        // 2. Perform Change Order Rename on ancestor Sub-City
        $changeOrderService = app(JurisdictionChangeOrderService::class);
        $changeOrder = \App\Models\JurisdictionChangeOrder::create([
            'title'                   => 'Rename Gelan Sub-City',
            'change_type'             => 'rename',
            'status'                  => 'draft',
            'created_by'              => $this->adminUser->id,
            'reason'                  => 'Official Municipal Renaming',
            'proposed_effective_date' => now()->toDateString(),
        ]);

        $changeOrderService->executeRename($changeOrder, $this->subCity, 'Greater Gelan Metropolis', 'GGM');

        // 3. Assert property snapshot remains 100% frozen as of registration
        $property->refresh();
        $this->assertEquals($initialSnapshot, $property->jurisdiction_snapshot);
        $this->assertEquals($initialCode, $property->full_code);
        $this->assertEquals('Block 05', $property->jurisdiction_snapshot['jurisdiction_name_at_registration']);
    }

    public function test_updating_ancestor_jurisdiction_code_does_not_cascade_changes_to_properties(): void
    {
        // 1. Create property
        $this->actingAs($this->adminUser)
            ->postJson('/api/admin/properties', [
                'jurisdiction_public_id' => $this->terminalBlock->public_id,
                'property_type_id'       => $this->propertyType->id,
                'property_number'        => 303,
            ]);

        $property = Property::where('property_number', 303)->firstOrFail();
        $initialCode = $property->full_code;

        // 2. Update terminal jurisdiction path and code
        $this->terminalBlock->update([
            'code'           => 'B99',
            'full_path_code' => 'ET-OR-NEW-B99',
        ]);

        // 3. Assert property code was NOT rewritten
        $property->refresh();
        $this->assertEquals($initialCode, $property->full_code);
    }
}
