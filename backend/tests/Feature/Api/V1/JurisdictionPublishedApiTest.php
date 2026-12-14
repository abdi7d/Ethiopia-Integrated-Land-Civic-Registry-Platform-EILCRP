<?php

namespace Tests\Feature\Api\V1;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JurisdictionPublishedApiTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected JurisdictionType $regionType;
    protected JurisdictionType $woredaType;
    protected Jurisdiction $region;
    protected Jurisdiction $woreda;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();

        $this->regionType = JurisdictionType::create([
            'name'        => 'Region',
            'code'        => 'region',
            'level'       => 1,
            'is_terminal' => false,
            'is_active'   => true,
        ]);

        $this->woredaType = JurisdictionType::create([
            'name'        => 'Woreda',
            'code'        => 'woreda',
            'level'       => 2,
            'is_terminal' => true,
            'is_active'   => true,
        ]);

        $this->region = Jurisdiction::create([
            'name'                 => 'Addis Ababa',
            'code'                 => 'AA',
            'type'                 => 'region',
            'jurisdiction_type_id' => $this->regionType->id,
            'level'                => 1,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);

        $this->woreda = Jurisdiction::create([
            'name'                 => 'Woreda 01',
            'code'                 => 'W01',
            'type'                 => 'woreda',
            'jurisdiction_type_id' => $this->woredaType->id,
            'parent_id'            => $this->region->id,
            'level'                => 2,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
        ]);
    }

    public function test_can_list_published_jurisdictions_and_receive_path_nodes(): void
    {
        $response = $this->actingAs($this->user)->getJson('/api/v1/jurisdictions');

        $response->assertStatus(200);
        $response->assertHeader('ETag');
        $response->assertJsonStructure([
            'data' => [
                '*' => [
                    'public_id',
                    'name',
                    'code',
                    'type' => ['public_id', 'code', 'name', 'level', 'is_terminal'],
                    'level',
                    'full_path',
                    'full_path_code',
                    'path_nodes',
                    'revision',
                    'lifecycle_status',
                ],
            ],
            'meta' => ['api_version', 'generated_at'],
        ]);

        // Verify absence of internal integer IDs
        $firstItem = $response->json('data.0');
        $this->assertArrayNotHasKey('id', $firstItem);
        $this->assertArrayNotHasKey('parent_id', $firstItem);
        $this->assertArrayNotHasKey('jurisdiction_type_id', $firstItem);
    }

    public function test_can_get_single_jurisdiction_canonical_snapshot(): void
    {
        $response = $this->actingAs($this->user)->getJson("/api/v1/jurisdictions/{$this->woreda->public_id}");

        $response->assertStatus(200);
        $response->assertJsonPath('data.public_id', $this->woreda->public_id);
        $response->assertJsonPath('data.name', 'Woreda 01');
        $response->assertJsonPath('data.code', 'W01');
        $response->assertJsonPath('data.parent_public_id', $this->region->public_id);
    }

    public function test_can_get_ancestor_chain(): void
    {
        $response = $this->actingAs($this->user)->getJson("/api/v1/jurisdictions/{$this->woreda->public_id}/ancestors");

        $response->assertStatus(200);
        $data = $response->json('data');
        $this->assertCount(2, $data);
        $this->assertEquals($this->region->public_id, $data[0]['public_id']);
        $this->assertEquals($this->woreda->public_id, $data[1]['public_id']);
    }

    public function test_can_get_children(): void
    {
        $response = $this->actingAs($this->user)->getJson("/api/v1/jurisdictions/{$this->region->public_id}/children");

        $response->assertStatus(200);
        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertEquals($this->woreda->public_id, $data[0]['public_id']);
    }

    public function test_can_get_geojson_boundary_feature(): void
    {
        $boundaryGeojson = [
            'type'        => 'Polygon',
            'coordinates' => [[[38.7, 9.0], [38.8, 9.0], [38.8, 9.1], [38.7, 9.1], [38.7, 9.0]]],
        ];

        JurisdictionBoundaryVersion::create([
            'jurisdiction_id'   => $this->region->id,
            'version_number'    => 1,
            'boundary_geojson'  => $boundaryGeojson,
            'validation_status' => 'valid',
            'is_active'         => true,
            'effective_date'    => '2026-01-01',
            'uploaded_by'       => $this->user->id,
        ]);

        $response = $this->actingAs($this->user)->getJson("/api/v1/jurisdictions/{$this->region->public_id}/boundary");

        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/geo+json');
        $response->assertJsonPath('type', 'Feature');
        $response->assertJsonPath('id', $this->region->public_id);
        $response->assertJsonPath('properties.name', 'Addis Ababa');
    }

    public function test_can_resolve_spatial_point(): void
    {
        $boundaryGeojson = [
            'type'        => 'Polygon',
            'coordinates' => [[[38.7, 9.0], [38.8, 9.0], [38.8, 9.1], [38.7, 9.1], [38.7, 9.0]]],
        ];

        $this->region->update(['boundary_geojson' => $boundaryGeojson]);

        JurisdictionBoundaryVersion::create([
            'jurisdiction_id'   => $this->region->id,
            'version_number'    => 1,
            'boundary_geojson'  => $boundaryGeojson,
            'validation_status' => 'valid',
            'is_active'         => true,
            'effective_date'    => '2026-01-01',
            'uploaded_by'       => $this->user->id,
        ]);

        $response = $this->actingAs($this->user)->postJson('/api/v1/jurisdictions/resolve-point', [
            'longitude' => 38.75,
            'latitude'  => 9.05,
        ]);

        $response->assertStatus(200);
        $response->assertJsonPath('matched', true);
        $response->assertJsonPath('jurisdiction.public_id', $this->region->public_id);
    }
}
