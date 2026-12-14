<?php

namespace Tests\Feature\Api\V1;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionChangeOrder;
use App\Models\JurisdictionHierarchyVersion;
use App\Models\JurisdictionType;
use App\Models\OutboxEvent;
use App\Models\User;
use App\Services\Jurisdiction\ChangeFeedCursorService;
use App\Services\Jurisdiction\JurisdictionChangeOrderService;
use Tests\TestCase;

class JurisdictionPublishedApiComprehensiveTest extends TestCase
{
    protected User $user;
    protected JurisdictionType $countryType;
    protected JurisdictionType $regionType;
    protected JurisdictionType $subCityType;
    protected JurisdictionType $woredaType;
    protected Jurisdiction $country;
    protected Jurisdiction $region;
    protected Jurisdiction $subCity;
    protected Jurisdiction $woreda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::first() ?? User::factory()->create();

        $this->countryType = JurisdictionType::firstOrCreate(
            ['code' => 'comp_country'],
            ['name' => 'Country', 'level' => 0, 'is_terminal' => false, 'is_active' => true]
        );

        $this->regionType = JurisdictionType::firstOrCreate(
            ['code' => 'comp_region'],
            ['name' => 'Region', 'level' => 1, 'is_terminal' => false, 'is_active' => true]
        );

        $this->subCityType = JurisdictionType::firstOrCreate(
            ['code' => 'comp_sub_city'],
            ['name' => 'Sub-City', 'level' => 2, 'is_terminal' => false, 'is_active' => true]
        );

        $this->woredaType = JurisdictionType::firstOrCreate(
            ['code' => 'comp_woreda'],
            ['name' => 'Woreda', 'level' => 3, 'is_terminal' => true, 'is_active' => true]
        );

        // Build 4-level deep hierarchy
        $this->country = Jurisdiction::create([
            'name'                 => 'Ethiopia',
            'code'                 => 'ET-' . uniqid(),
            'type'                 => 'comp_country',
            'jurisdiction_type_id' => $this->countryType->id,
            'level'                => 0,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);

        $this->region = Jurisdiction::create([
            'name'                 => 'Addis Ababa',
            'code'                 => 'AA-' . uniqid(),
            'type'                 => 'comp_region',
            'jurisdiction_type_id' => $this->regionType->id,
            'parent_id'            => $this->country->id,
            'level'                => 1,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);

        $this->subCity = Jurisdiction::create([
            'name'                 => 'Kirkos Sub-City',
            'code'                 => 'KR-' . uniqid(),
            'type'                 => 'comp_sub_city',
            'jurisdiction_type_id' => $this->subCityType->id,
            'parent_id'            => $this->region->id,
            'level'                => 2,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);

        $this->woreda = Jurisdiction::create([
            'name'                 => 'Woreda 03',
            'code'                 => 'W03-' . uniqid(),
            'type'                 => 'comp_woreda',
            'jurisdiction_type_id' => $this->woredaType->id,
            'parent_id'            => $this->subCity->id,
            'level'                => 3,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);
    }

    public function test_deep_ancestor_chain_returns_correct_root_to_leaf_order(): void
    {
        $response = $this->actingAs($this->user)->getJson("/api/v1/jurisdictions/{$this->woreda->public_id}/ancestors");

        $response->assertStatus(200);
        $data = $response->json('data');

        $this->assertCount(4, $data);
        $this->assertEquals($this->country->public_id, $data[0]['public_id']);
        $this->assertEquals($this->region->public_id, $data[1]['public_id']);
        $this->assertEquals($this->subCity->public_id, $data[2]['public_id']);
        $this->assertEquals($this->woreda->public_id, $data[3]['public_id']);
    }

    public function test_etag_caching_returns_304_when_matched(): void
    {
        $response1 = $this->actingAs($this->user)->getJson("/api/v1/jurisdictions/{$this->woreda->public_id}");
        $response1->assertStatus(200);

        $etag = $response1->headers->get('ETag');
        $this->assertNotEmpty($etag);

        $response2 = $this->actingAs($this->user)->getJson(
            "/api/v1/jurisdictions/{$this->woreda->public_id}",
            ['If-None-Match' => $etag]
        );

        $response2->assertStatus(304);
    }

    public function test_resolve_point_rejects_out_of_bounds_coordinates(): void
    {
        $response = $this->actingAs($this->user)->postJson('/api/v1/jurisdictions/resolve-point', [
            'longitude' => 250.0, // Invalid > 180
            'latitude'  => 9.0,
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['longitude']);
    }

    public function test_resolve_historical_state_as_of_specific_timestamp(): void
    {
        $changeOrderService = app(JurisdictionChangeOrderService::class);

        // Record initial version 1 hour ago
        $pastTime = now()->subHours(2);
        JurisdictionHierarchyVersion::create([
            'child_jurisdiction_id'   => $this->woreda->id,
            'parent_jurisdiction_id'  => $this->subCity->id,
            'jurisdiction_type_id'    => $this->woredaType->id,
            'name_snapshot'           => 'Old Woreda 03 Name',
            'code_snapshot'           => 'OLD-W03',
            'full_path_snapshot'      => 'Ethiopia → Addis Ababa → Kirkos Sub-City → Old Woreda 03 Name',
            'full_path_code_snapshot' => 'ET-AA-KR-OLD03',
            'effective_from'          => now()->subDays(10),
            'effective_to'            => now()->subHour(),
            'is_active'               => false,
            'revision'                => 1,
            'created_by'              => $this->user->id,
        ]);

        // Current version effective 1 hour ago
        JurisdictionHierarchyVersion::create([
            'child_jurisdiction_id'   => $this->woreda->id,
            'parent_jurisdiction_id'  => $this->subCity->id,
            'jurisdiction_type_id'    => $this->woredaType->id,
            'name_snapshot'           => 'Woreda 03',
            'code_snapshot'           => $this->woreda->code,
            'full_path_snapshot'      => $this->woreda->full_path,
            'full_path_code_snapshot' => $this->woreda->full_path_code,
            'effective_from'          => now()->subHour(),
            'effective_to'            => null,
            'is_active'               => true,
            'revision'                => 2,
            'created_by'              => $this->user->id,
        ]);

        // Query historical state as of 2 hours ago
        $response = $this->actingAs($this->user)->getJson(
            "/api/v1/jurisdictions/{$this->woreda->public_id}/resolve?as_of=" . urlencode($pastTime->toIso8601String())
        );

        $response->assertStatus(200);
        $response->assertJsonPath('data.name', 'Old Woreda 03 Name');
        $response->assertJsonPath('data.code', 'OLD-W03');
    }

    public function test_cursor_change_feed_with_full_lifecycle_sequence(): void
    {
        $cursorService = app(ChangeFeedCursorService::class);
        $changeOrderService = app(JurisdictionChangeOrderService::class);

        // Sequence of 3 distinct change orders
        $order1 = JurisdictionChangeOrder::create([
            'change_type'             => 'rename',
            'title'                   => 'Step 1: Renaming',
            'legal_reference_number'  => 'DEC-01',
            'proposed_effective_date' => now()->toDateString(),
            'status'                  => 'approved',
            'created_by'              => $this->user->id,
            'approved_by'             => $this->user->id,
        ]);
        $changeOrderService->executeRename($order1, $this->woreda, 'Woreda 03 Central');

        $order2 = JurisdictionChangeOrder::create([
            'change_type'             => 'boundary_revision',
            'title'                   => 'Step 2: Boundary Update',
            'legal_reference_number'  => 'DEC-02',
            'proposed_effective_date' => now()->toDateString(),
            'status'                  => 'approved',
            'created_by'              => $this->user->id,
            'approved_by'             => $this->user->id,
        ]);
        $changeOrderService->executeBoundaryRevision(
            $order2,
            $this->woreda,
            ['type' => 'Polygon', 'coordinates' => [[[38.7, 9.0], [38.8, 9.0], [38.8, 9.1], [38.7, 9.1], [38.7, 9.0]]]]
        );

        $order3 = JurisdictionChangeOrder::create([
            'change_type'             => 'dissolution',
            'title'                   => 'Step 3: Dissolution',
            'legal_reference_number'  => 'DEC-03',
            'proposed_effective_date' => now()->toDateString(),
            'status'                  => 'approved',
            'created_by'              => $this->user->id,
            'approved_by'             => $this->user->id,
        ]);
        $changeOrderService->executeDissolution($order3, $this->woreda);

        // Poll changes feed
        $response = $this->actingAs($this->user)->getJson('/api/v1/changes?limit=100');

        $response->assertStatus(200);
        $events = collect($response->json('data'));

        $this->assertTrue($events->contains('event_type', 'jurisdiction.renamed'));
        $this->assertTrue($events->contains('event_type', 'jurisdiction.boundary.published'));
        $this->assertTrue($events->contains('event_type', 'jurisdiction.retired'));
    }
}
