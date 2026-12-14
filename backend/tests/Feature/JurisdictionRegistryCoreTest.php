<?php

namespace Tests\Feature;

use App\Contracts\Jurisdiction\JurisdictionRegistryClient;
use App\DTOs\Spatial\Point;
use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionType;
use App\Models\User;
use App\Services\SpatialService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class JurisdictionRegistryCoreTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
    }

    public function test_jurisdiction_auto_generates_uuid_public_id_and_revision(): void
    {
        // Ensure a type exists
        $type = JurisdictionType::firstOrCreate(
            ['code' => 'test_region'],
            ['name' => 'Test Region', 'level' => 1, 'is_terminal' => false]
        );

        $jurisdiction = Jurisdiction::create([
            'name'             => 'Automated Test Region',
            'type'             => 'test_region',
            'code'             => 'ATR-01',
            'level'            => 1,
            'lifecycle_status' => 'published',
            'is_active'        => true,
        ]);

        $this->assertNotEmpty($jurisdiction->public_id);
        $this->assertEquals(36, strlen($jurisdiction->public_id));
        $this->assertEquals(1, $jurisdiction->revision);
        $this->assertEquals('published', $jurisdiction->lifecycle_status);
        $this->assertNotNull($jurisdiction->published_at);
    }

    public function test_dynamic_terminal_evaluation_without_static_constants(): void
    {
        $terminalType = JurisdictionType::firstOrCreate(
            ['code' => 'test_terminal_unit'],
            ['name' => 'Test Terminal Unit', 'level' => 4, 'is_terminal' => true]
        );

        $nonTerminalType = JurisdictionType::firstOrCreate(
            ['code' => 'test_woreda_unit'],
            ['name' => 'Test Woreda Unit', 'level' => 3, 'is_terminal' => false]
        );

        $terminalNode = Jurisdiction::create([
            'name'      => 'Terminal Node 101',
            'type'      => 'test_terminal_unit',
            'code'      => 'TN-101',
            'level'     => 4,
            'is_active' => true,
        ]);

        $nonTerminalNode = Jurisdiction::create([
            'name'      => 'Woreda Node 101',
            'type'      => 'test_woreda_unit',
            'code'      => 'WN-101',
            'level'     => 3,
            'is_active' => true,
        ]);

        $this->assertTrue($terminalNode->isTerminal());
        $this->assertFalse($nonTerminalNode->isTerminal());
        $this->assertTrue(Jurisdiction::isTerminalType('test_terminal_unit'));
        $this->assertFalse(Jurisdiction::isTerminalType('test_woreda_unit'));
    }

    public function test_persist_versioned_boundary_atomically_supersedes_and_increments_revision(): void
    {
        $spatialService = app(SpatialService::class);

        $type = JurisdictionType::firstOrCreate(
            ['code' => 'test_zone'],
            ['name' => 'Test Zone', 'level' => 2, 'is_terminal' => false]
        );

        $jurisdiction = Jurisdiction::create([
            'name'      => 'Versioned Zone 01',
            'type'      => 'test_zone',
            'code'      => 'VZ-01-' . uniqid(),
            'level'     => 2,
            'is_active' => true,
        ]);

        $initialRevision = $jurisdiction->revision;

        $wkt1 = 'POLYGON((38.70 8.90, 38.75 8.90, 38.75 8.95, 38.70 8.95, 38.70 8.90))';
        $saved1 = $spatialService->persistVersionedBoundary(
            $jurisdiction,
            $wkt1,
            null,
            'Survey 2026 Batch A',
            'Initial legal boundary version'
        );

        $this->assertTrue($saved1);

        $fresh = $jurisdiction->fresh();
        $this->assertEquals($initialRevision + 1, $fresh->revision);

        $version1 = JurisdictionBoundaryVersion::where('jurisdiction_id', $jurisdiction->id)->first();
        $this->assertNotNull($version1);
        $this->assertEquals(1, $version1->version_number);
        $this->assertTrue($version1->is_active);
        $this->assertEquals('Survey 2026 Batch A', $version1->source_dataset_name);

        // Update boundary with second version
        $wkt2 = 'POLYGON((38.70 8.90, 38.80 8.90, 38.80 8.95, 38.70 8.95, 38.70 8.90))';
        $saved2 = $spatialService->persistVersionedBoundary(
            $jurisdiction,
            $wkt2,
            null,
            'Survey 2026 Batch B',
            'Boundary extension proclamation'
        );

        $this->assertTrue($saved2);

        $fresh2 = $jurisdiction->fresh();
        $this->assertEquals($initialRevision + 2, $fresh2->revision);

        $version1Fresh = $version1->fresh();
        $this->assertFalse($version1Fresh->is_active);
        $this->assertNotNull($version1Fresh->superseded_date);

        $version2 = JurisdictionBoundaryVersion::where('jurisdiction_id', $jurisdiction->id)
            ->where('version_number', 2)
            ->first();
        $this->assertNotNull($version2);
        $this->assertTrue($version2->is_active);
        $this->assertEquals('Survey 2026 Batch B', $version2->source_dataset_name);
    }

    public function test_jurisdiction_registry_client_reads_published_data_through_dtos(): void
    {
        $client = app(JurisdictionRegistryClient::class);

        $type = JurisdictionType::firstOrCreate(
            ['code' => 'test_city'],
            ['name' => 'Test City', 'level' => 2, 'is_terminal' => false]
        );

        $jurisdiction = Jurisdiction::create([
            'name'             => 'Client Test City',
            'type'             => 'test_city',
            'code'             => 'CTC-01',
            'level'            => 2,
            'lifecycle_status' => 'published',
            'is_active'        => true,
        ]);

        $dto = $client->getJurisdiction($jurisdiction->public_id);

        $this->assertNotNull($dto);
        $this->assertEquals($jurisdiction->public_id, $dto->publicId);
        $this->assertEquals('Client Test City', $dto->name);
        $this->assertEquals('test_city', $dto->type);
        $this->assertEquals('published', $dto->lifecycleStatus);
    }

    public function test_delegated_subtree_ancestor_verification(): void
    {
        $root = Jurisdiction::create([
            'name'      => 'National Root Node',
            'type'      => 'country',
            'code'      => 'NRN-01',
            'level'     => 0,
            'is_active' => true,
        ]);

        $child = Jurisdiction::create([
            'name'      => 'Regional Subtree Node',
            'type'      => 'region',
            'code'      => 'RSN-01',
            'level'     => 1,
            'parent_id' => $root->id,
            'is_active' => true,
        ]);

        $grandchild = Jurisdiction::create([
            'name'      => 'City Subtree Node',
            'type'      => 'city',
            'code'      => 'CSN-01',
            'level'     => 2,
            'parent_id' => $child->id,
            'is_active' => true,
        ]);

        $outsideNode = Jurisdiction::create([
            'name'      => 'Independent Node',
            'type'      => 'region',
            'code'      => 'IN-01',
            'level'     => 1,
            'is_active' => true,
        ]);

        $this->assertTrue($grandchild->isDescendantOf($root));
        $this->assertTrue($grandchild->isDescendantOf($child));
        $this->assertTrue($grandchild->isDescendantOf($grandchild));
        $this->assertFalse($outsideNode->isDescendantOf($child));
    }
}
