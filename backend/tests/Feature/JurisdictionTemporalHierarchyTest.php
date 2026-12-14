<?php

namespace Tests\Feature;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\Models\Jurisdiction;
use App\Models\JurisdictionChangeOrder;
use App\Models\JurisdictionHierarchyVersion;
use App\Models\JurisdictionLineage;
use App\Models\JurisdictionType;
use App\Models\User;
use App\Services\Jurisdiction\JurisdictionChangeOrderService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JurisdictionTemporalHierarchyTest extends TestCase
{
    use RefreshDatabase;

    protected JurisdictionRegistryClient $client;
    protected JurisdictionChangeOrderService $changeOrderService;
    protected User $adminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->client = app(JurisdictionRegistryClient::class);
        $this->changeOrderService = app(JurisdictionChangeOrderService::class);

        $this->adminUser = User::factory()->create([
            'email' => 'admin.temporal@example.com',
        ]);
        $this->actingAs($this->adminUser);
    }

    public function test_change_order_lifecycle_state_machine(): void
    {
        $order = $this->changeOrderService->createChangeOrder([
            'change_type'             => 'rename',
            'title'                   => 'Official Renaming of Gelan Sub-City',
            'legal_reference_number'  => 'PROC-2025-089',
            'proposed_effective_date' => '2025-07-01',
            'reason'                  => 'Administrative restructuring mandate.',
        ]);

        $this->assertEquals('draft', $order->status);
        $this->assertStringStartsWith('CO-', $order->order_number);

        $this->assertTrue($order->submitForApproval());
        $this->assertEquals('pending_approval', $order->fresh()->status);

        $this->assertTrue($order->approve($this->adminUser->id));
        $this->assertEquals('approved', $order->fresh()->status);
        $this->assertEquals($this->adminUser->id, $order->fresh()->approved_by);

        $this->assertTrue($order->publish());
        $this->assertEquals('published', $order->fresh()->status);
        $this->assertNotNull($order->fresh()->published_at);
    }

    public function test_rename_jurisdiction_creates_hierarchy_version_and_preserves_temporal_history(): void
    {
        $countryType = JurisdictionType::create(['code' => 'country', 'name' => 'Country', 'level' => 1, 'is_terminal' => false]);
        $cityType = JurisdictionType::create(['code' => 'city', 'name' => 'City', 'level' => 2, 'is_terminal' => false]);

        $country = Jurisdiction::create([
            'name'                 => 'Ethiopia',
            'type'                 => 'country',
            'jurisdiction_type_id' => $countryType->id,
            'code'                 => 'ETH',
            'level'                => 1,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $city = Jurisdiction::create([
            'name'                 => 'Gelan Woreda',
            'type'                 => 'city',
            'jurisdiction_type_id' => $cityType->id,
            'parent_id'            => $country->id,
            'code'                 => 'GLN',
            'level'                => 2,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        // Baseline active hierarchy version
        $this->changeOrderService->ensureInitialHierarchyVersion($city, Carbon::parse('2024-01-01'));

        $order = $this->changeOrderService->createChangeOrder([
            'change_type'            => 'rename',
            'title'                  => 'Rename Gelan Woreda to Gelan City',
            'legal_reference_number' => 'GAZ-2025-01',
        ]);

        $executed = $this->changeOrderService->executeRename(
            order: $order,
            jurisdiction: $city,
            newName: 'Gelan City Administration',
            newCode: 'GLN-CITY',
            effectiveFrom: Carbon::parse('2025-01-01')
        );

        $this->assertTrue($executed);
        $city->refresh();

        // 1. Verify current state
        $this->assertEquals('Gelan City Administration', $city->name);
        $this->assertEquals('GLN-CITY', $city->code);
        $this->assertEquals(2, $city->revision);
        $this->assertEquals('published', $order->fresh()->status);

        // 2. Query historical snapshot as of 2024-06-01 (before rename)
        $historicalDto = $this->client->hierarchyVersionAsOf($city->public_id, '2024-06-01');
        $this->assertNotNull($historicalDto);
        $this->assertEquals('Gelan Woreda', $historicalDto->name);
        $this->assertEquals('GLN', $historicalDto->code);

        // 3. Query historical snapshot as of 2025-06-01 (after rename)
        $currentDto = $this->client->hierarchyVersionAsOf($city->public_id, '2025-06-01');
        $this->assertNotNull($currentDto);
        $this->assertEquals('Gelan City Administration', $currentDto->name);
        $this->assertEquals('GLN-CITY', $currentDto->code);

        // 4. Client resolveJurisdiction with temporal asOf
        $resOld = $this->client->resolveJurisdiction($city->public_id, '2024-06-01');
        $this->assertEquals('active', $resOld->status);
        $this->assertEquals('Gelan Woreda', $resOld->currentJurisdiction->name);

        $resNew = $this->client->resolveJurisdiction($city->public_id, '2025-06-01');
        $this->assertEquals('active', $resNew->status);
        $this->assertEquals('Gelan City Administration', $resNew->currentJurisdiction->name);
    }

    public function test_reclassify_jurisdiction_type_preserves_temporal_record(): void
    {
        $woredaType = JurisdictionType::create(['code' => 'woreda', 'name' => 'Woreda', 'level' => 4, 'is_terminal' => false]);
        $subCityType = JurisdictionType::create(['code' => 'sub_city', 'name' => 'Sub City', 'level' => 3, 'is_terminal' => false]);

        $jurisdiction = Jurisdiction::create([
            'name'                 => 'Dukem District',
            'type'                 => 'woreda',
            'jurisdiction_type_id' => $woredaType->id,
            'code'                 => 'DKM',
            'level'                => 4,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $this->changeOrderService->ensureInitialHierarchyVersion($jurisdiction, Carbon::parse('2024-01-01'));

        $order = $this->changeOrderService->createChangeOrder([
            'change_type' => 'reclassify',
            'title'       => 'Promote Dukem to Sub City Level',
        ]);

        $this->changeOrderService->executeReclassify(
            order: $order,
            jurisdiction: $jurisdiction,
            newType: $subCityType,
            effectiveFrom: Carbon::parse('2025-01-01')
        );

        $jurisdiction->refresh();
        $this->assertEquals('sub_city', $jurisdiction->type);
        $this->assertEquals(3, $jurisdiction->level);
        $this->assertEquals($subCityType->id, $jurisdiction->jurisdiction_type_id);

        // Historical query as of 2024-06-01 should show woreda level 4
        $pastVersion = $this->client->hierarchyVersionAsOf($jurisdiction->public_id, '2024-06-01');
        $this->assertEquals('woreda', $pastVersion->type);
        $this->assertEquals(4, $pastVersion->level);

        // Query as of 2025-06-01 should show sub_city level 3
        $futureVersion = $this->client->hierarchyVersionAsOf($jurisdiction->public_id, '2025-06-01');
        $this->assertEquals('sub_city', $futureVersion->type);
        $this->assertEquals(3, $futureVersion->level);
    }

    public function test_reparenting_jurisdiction_cascades_paths_and_tracks_historical_parentage(): void
    {
        $regionType = JurisdictionType::create(['code' => 'region', 'name' => 'Region', 'level' => 2, 'is_terminal' => false]);
        $zoneType = JurisdictionType::create(['code' => 'zone', 'name' => 'Zone', 'level' => 3, 'is_terminal' => false]);
        $woredaType = JurisdictionType::create(['code' => 'woreda', 'name' => 'Woreda', 'level' => 4, 'is_terminal' => false]);
        $kebeleType = JurisdictionType::create(['code' => 'kebele', 'name' => 'Kebele', 'level' => 5, 'is_terminal' => true]);

        // Tree structure 1: Oromia -> Sheger Zone -> Gelan Woreda -> Kebele 01
        $oromia = Jurisdiction::create([
            'name'                 => 'Oromia',
            'type'                 => 'region',
            'jurisdiction_type_id' => $regionType->id,
            'code'                 => 'OR',
            'level'                => 2,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $sheger = Jurisdiction::create([
            'name'                 => 'Sheger Zone',
            'type'                 => 'zone',
            'jurisdiction_type_id' => $zoneType->id,
            'parent_id'            => $oromia->id,
            'code'                 => 'SHG',
            'level'                => 3,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $addisAbaba = Jurisdiction::create([
            'name'                 => 'Addis Ababa City',
            'type'                 => 'region',
            'jurisdiction_type_id' => $regionType->id,
            'code'                 => 'AA',
            'level'                => 2,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $gelan = Jurisdiction::create([
            'name'                 => 'Gelan',
            'type'                 => 'woreda',
            'jurisdiction_type_id' => $woredaType->id,
            'parent_id'            => $sheger->id,
            'code'                 => 'GLN',
            'level'                => 4,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $kebele01 = Jurisdiction::create([
            'name'                 => 'Kebele 01',
            'type'                 => 'kebele',
            'jurisdiction_type_id' => $kebeleType->id,
            'parent_id'            => $gelan->id,
            'code'                 => 'K01',
            'level'                => 5,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        // Seed initial hierarchy versions
        $this->changeOrderService->ensureInitialHierarchyVersion($oromia, Carbon::parse('2024-01-01'));
        $this->changeOrderService->ensureInitialHierarchyVersion($sheger, Carbon::parse('2024-01-01'));
        $this->changeOrderService->ensureInitialHierarchyVersion($addisAbaba, Carbon::parse('2024-01-01'));
        $this->changeOrderService->ensureInitialHierarchyVersion($gelan, Carbon::parse('2024-01-01'));
        $this->changeOrderService->ensureInitialHierarchyVersion($kebele01, Carbon::parse('2024-01-01'));

        // Reparent Gelan from Sheger Zone to Addis Ababa City on 2025-01-01
        $order = $this->changeOrderService->createChangeOrder([
            'change_type' => 'reparent',
            'title'       => 'Transfer Gelan Woreda to Addis Ababa Administration',
        ]);

        $this->changeOrderService->executeReparent(
            order: $order,
            jurisdiction: $gelan,
            newParent: $addisAbaba,
            effectiveFrom: Carbon::parse('2025-01-01')
        );

        $gelan->refresh();
        $kebele01->refresh();

        // 1. Current hierarchy verification
        $this->assertEquals($addisAbaba->id, $gelan->parent_id);
        $this->assertEquals('Addis Ababa City → Gelan', $gelan->full_path);
        $this->assertEquals('Addis Ababa City → Gelan → Kebele 01', $kebele01->full_path);
        $this->assertEquals(2, $gelan->revision);
        $this->assertEquals(2, $kebele01->revision);

        // 2. Query historical ancestors as of 2024-06-01 (before transfer)
        $pastAncestors = $this->client->ancestorsAsOf($gelan->public_id, '2024-06-01');
        $this->assertNotEmpty($pastAncestors);
        $pastNames = array_map(fn ($a) => $a->name, $pastAncestors);
        $this->assertContains('Sheger Zone', $pastNames);
        $this->assertNotContains('Addis Ababa City', $pastNames);

        // 3. Query current ancestors as of 2025-06-01 (after transfer)
        $futureAncestors = $this->client->ancestorsAsOf($gelan->public_id, '2025-06-01');
        $futureNames = array_map(fn ($a) => $a->name, $futureAncestors);
        $this->assertContains('Addis Ababa City', $futureNames);
        $this->assertNotContains('Sheger Zone', $futureNames);
    }

    public function test_merge_predecessor_jurisdictions_into_successor_with_lineage(): void
    {
        $woredaType = JurisdictionType::create(['code' => 'woreda', 'name' => 'Woreda', 'level' => 4, 'is_terminal' => false]);

        $woredaA = Jurisdiction::create([
            'name'                 => 'East Gelan',
            'type'                 => 'woreda',
            'jurisdiction_type_id' => $woredaType->id,
            'code'                 => 'E-GLN',
            'level'                => 4,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $woredaB = Jurisdiction::create([
            'name'                 => 'West Gelan',
            'type'                 => 'woreda',
            'jurisdiction_type_id' => $woredaType->id,
            'code'                 => 'W-GLN',
            'level'                => 4,
            'created_at'           => Carbon::parse('2024-01-01'),
        ]);

        $mergedSuccessor = Jurisdiction::create([
            'name'                 => 'Greater Gelan Municipality',
            'type'                 => 'woreda',
            'jurisdiction_type_id' => $woredaType->id,
            'code'                 => 'G-GLN',
            'level'                => 4,
            'created_at'           => Carbon::parse('2025-01-01'),
        ]);

        $this->changeOrderService->ensureInitialHierarchyVersion($woredaA, Carbon::parse('2024-01-01'));
        $this->changeOrderService->ensureInitialHierarchyVersion($woredaB, Carbon::parse('2024-01-01'));

        $order = $this->changeOrderService->createChangeOrder([
            'change_type'            => 'merge',
            'title'                  => 'Amalgamate East and West Gelan into Greater Gelan',
            'legal_reference_number' => 'MRG-2025-101',
        ]);

        $executed = $this->changeOrderService->executeMerge(
            order: $order,
            predecessors: [$woredaA, $woredaB],
            successor: $mergedSuccessor,
            areaPercentage: 100.0,
            notes: 'Complete amalgamation under municipal act',
            effectiveFrom: Carbon::parse('2025-01-01')
        );

        $this->assertTrue($executed);
        $woredaA->refresh();
        $woredaB->refresh();

        // 1. Verify predecessor statuses are superseded
        $this->assertEquals('superseded', $woredaA->lifecycle_status);
        $this->assertFalse($woredaA->is_active);
        $this->assertEquals('superseded', $woredaB->lifecycle_status);
        $this->assertFalse($woredaB->is_active);

        // 2. Lineage records exist
        $this->assertDatabaseHas('jurisdiction_lineage', [
            'predecessor_jurisdiction_id' => $woredaA->id,
            'successor_jurisdiction_id'   => $mergedSuccessor->id,
            'relation_type'               => 'merge',
        ]);

        // 3. Client resolveJurisdiction against retired predecessor automatically resolves to successor
        $resolution = $this->client->resolveJurisdiction($woredaA->public_id);
        $this->assertEquals('superseded', $resolution->status);
        $this->assertEquals('Greater Gelan Municipality', $resolution->currentJurisdiction->name);
        $this->assertEquals($mergedSuccessor->public_id, $resolution->currentJurisdiction->publicId);
        $this->assertEquals('merge', $resolution->lineage['relation_type']);
    }
}
