<?php

namespace Tests\Feature;

use App\Models\Jurisdiction;
use App\Models\JurisdictionChangeOrder;
use App\Models\JurisdictionType;
use App\Models\User;
use App\Services\Jurisdiction\JurisdictionChangeOrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class JurisdictionChangeOrderOperationsTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected JurisdictionType $countryType;
    protected JurisdictionType $regionType;
    protected JurisdictionType $cityType;
    protected JurisdictionType $woredaType;
    protected JurisdictionChangeOrderService $service;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'superadmin', 'guard_name' => 'web']);
        $this->admin = User::factory()->create();
        $this->admin->assignRole('superadmin');

        $this->countryType = JurisdictionType::create(['name' => 'Country', 'code' => 'country', 'level' => 1, 'is_terminal' => false]);
        $this->regionType  = JurisdictionType::create(['name' => 'Region', 'code' => 'region', 'level' => 2, 'is_terminal' => false]);
        $this->cityType    = JurisdictionType::create(['name' => 'City', 'code' => 'city', 'level' => 3, 'is_terminal' => false]);
        $this->woredaType  = JurisdictionType::create(['name' => 'Woreda', 'code' => 'woreda', 'level' => 4, 'is_terminal' => true]);

        $this->service = app(JurisdictionChangeOrderService::class);
    }

    public function test_preview_impact_endpoint_calculates_affected_counts_and_path_preview(): void
    {
        $root = Jurisdiction::create([
            'name' => 'Ethiopia',
            'code' => 'ET',
            'type' => 'country',
            'jurisdiction_type_id' => $this->countryType->id,
            'level' => 1,
        ]);

        $region = Jurisdiction::create([
            'name' => 'Oromia',
            'code' => 'OR',
            'type' => 'region',
            'jurisdiction_type_id' => $this->regionType->id,
            'parent_id' => $root->id,
            'level' => 2,
        ]);

        $city = Jurisdiction::create([
            'name' => 'Sheger',
            'code' => 'SH',
            'type' => 'city',
            'jurisdiction_type_id' => $this->cityType->id,
            'parent_id' => $region->id,
            'level' => 3,
        ]);

        $woreda = Jurisdiction::create([
            'name' => 'Gelan',
            'code' => 'GL',
            'type' => 'woreda',
            'jurisdiction_type_id' => $this->woredaType->id,
            'parent_id' => $city->id,
            'level' => 4,
        ]);

        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/jurisdiction-change-orders/preview-impact', [
                'change_type'     => 'reparent',
                'jurisdiction_id' => $woreda->id,
                'new_parent_id'   => $root->id,
            ]);

        $response->assertOk();
        $response->assertJsonPath('data.jurisdiction_name', 'Gelan');
        $response->assertJsonPath('data.descendant_count', 0);
        $response->assertJsonPath('data.proposed_new_path', 'Ethiopia → Gelan');
    }

    public function test_execute_boundary_revision_records_boundary_version(): void
    {
        $unit = Jurisdiction::create([
            'name' => 'Gelan Woreda',
            'code' => 'GL',
            'type' => 'woreda',
            'jurisdiction_type_id' => $this->woredaType->id,
            'level' => 4,
        ]);

        $order = $this->service->createChangeOrder([
            'change_type'             => 'boundary_revision',
            'title'                   => 'Demarcate Official Gelan Perimeter',
            'proposed_effective_date' => now()->toDateString(),
            'created_by'              => $this->admin->id,
        ]);

        $geojson = [
            'type' => 'Polygon',
            'coordinates' => [[[38.7, 8.9], [38.8, 8.9], [38.8, 9.0], [38.7, 9.0], [38.7, 8.9]]],
        ];

        $success = $this->service->executeBoundaryRevision($order, $unit, $geojson, 'Demarcation Proclamation 2026');

        $this->assertTrue($success);
        $this->assertEquals('published', $order->fresh()->status);
        $this->assertCount(1, $unit->boundaryVersions);
        $this->assertEquals('Demarcation Proclamation 2026', $unit->boundaryVersions->first()->change_reason);
    }

    public function test_execute_partial_transfer_creates_lineage(): void
    {
        $source = Jurisdiction::create([
            'name' => 'Source Sub-City',
            'code' => 'SRC',
            'type' => 'city',
            'jurisdiction_type_id' => $this->cityType->id,
            'level' => 3,
        ]);

        $dest = Jurisdiction::create([
            'name' => 'Destination Sub-City',
            'code' => 'DST',
            'type' => 'city',
            'jurisdiction_type_id' => $this->cityType->id,
            'level' => 3,
        ]);

        $order = $this->service->createChangeOrder([
            'change_type'             => 'partial_transfer',
            'title'                   => 'Transfer Eastern Sector',
            'proposed_effective_date' => now()->toDateString(),
            'created_by'              => $this->admin->id,
        ]);

        $success = $this->service->executePartialTransfer($order, $source, $dest, null, 15.5, 'Urban boundary realignment');

        $this->assertTrue($success);
        $this->assertEquals('published', $order->fresh()->status);
        $this->assertDatabaseHas('jurisdiction_lineage', [
            'predecessor_jurisdiction_id' => $source->id,
            'successor_jurisdiction_id'   => $dest->id,
            'relation_type'               => 'transfer',
            'transferred_area_percentage' => 15.5,
        ]);
    }

    public function test_execute_dissolution_retires_jurisdiction(): void
    {
        $unit = Jurisdiction::create([
            'name' => 'Temporary Transit District',
            'code' => 'TTD',
            'type' => 'woreda',
            'jurisdiction_type_id' => $this->woredaType->id,
            'level' => 4,
        ]);

        $order = $this->service->createChangeOrder([
            'change_type'             => 'dissolution',
            'title'                   => 'Dissolve Temporary Transit District',
            'proposed_effective_date' => now()->toDateString(),
            'created_by'              => $this->admin->id,
        ]);

        $success = $this->service->executeDissolution($order, $unit, 'Decommissioned by Ministry Decree');

        $this->assertTrue($success);
        $this->assertEquals('published', $order->fresh()->status);
        $unit->refresh();
        $this->assertEquals('retired', $unit->lifecycle_status);
        $this->assertFalse((bool) $unit->is_active);
        $this->assertNotNull($unit->retired_at);
    }
}
