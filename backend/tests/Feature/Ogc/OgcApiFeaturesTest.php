<?php

namespace Tests\Feature\Ogc;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OgcApiFeaturesTest extends TestCase
{
    protected User $user;
    protected Jurisdiction $jurisdiction;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::first() ?? User::factory()->create();

        $type = JurisdictionType::firstOrCreate(
            ['code' => 'ogc_woreda'],
            ['name' => 'OGC Woreda', 'level' => 2, 'is_terminal' => true, 'is_active' => true]
        );

        $this->jurisdiction = Jurisdiction::create([
            'name'                 => 'Kirkos W01',
            'code'                 => 'KR-W01-' . uniqid(),
            'type'                 => 'ogc_woreda',
            'jurisdiction_type_id' => $type->id,
            'level'                => 2,
            'status'               => 'published',
            'lifecycle_status'     => 'published',
            'is_active'            => true,
            'revision'             => 1,
            'boundary_geojson'     => [
                'type'        => 'Polygon',
                'coordinates' => [[[38.74, 9.01], [38.76, 9.01], [38.76, 9.03], [38.74, 9.03], [38.74, 9.01]]],
            ],
        ]);
    }

    // ── Public discovery endpoints ─────────────────────────────────────────

    public function test_ogc_landing_page(): void
    {
        $response = $this->getJson('/ogc/api');

        $response->assertStatus(200);
        $response->assertJsonStructure(['title', 'description', 'links']);
    }

    public function test_ogc_conformance_declaration(): void
    {
        $response = $this->getJson('/ogc/conformance');

        $response->assertStatus(200);
        $response->assertJsonStructure(['conformsTo']);
        $this->assertContains('http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/core', $response->json('conformsTo'));
    }

    public function test_ogc_collections_metadata(): void
    {
        $response = $this->getJson('/ogc/collections');

        $response->assertStatus(200);
        $response->assertJsonPath('collections.0.id', 'jurisdictions');
    }

    /**
     * Discovery endpoints (landing, conformance, collections list) MUST remain
     * publicly accessible without any token — OGC API Features spec §7.2, §7.4,
     * §7.13 requires these to be reachable for service discovery.
     */
    public function test_ogc_discovery_endpoints_are_public_without_token(): void
    {
        $this->getJson('/ogc/api')->assertStatus(200);
        $this->getJson('/ogc/conformance')->assertStatus(200);
        $this->getJson('/ogc/collections')->assertStatus(200);
    }

    // ── Scope enforcement: items endpoint ─────────────────────────────────

    /**
     * Unauthenticated (no token) request to the items data endpoint must 401.
     */
    public function test_ogc_items_requires_authentication(): void
    {
        $response = $this->getJson('/ogc/collections/jurisdictions/items');

        $response->assertStatus(401);
        $response->assertJsonFragment(['error' => 'unauthorized']);
    }

    /**
     * Token that carries an unrelated scope but NOT ogc:read must 403.
     */
    public function test_ogc_items_requires_ogc_read_scope(): void
    {
        $token = $this->user->createToken('wrong-scope-token', ['jurisdictions:read'])->plainTextToken;

        $response = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items');

        $response->assertStatus(403);
        $response->assertJsonFragment(['error'          => 'insufficient_scope']);
        $response->assertJsonFragment(['required_scope' => 'ogc:read']);
    }

    /**
     * Token carrying ogc:read must receive a valid GeoJSON FeatureCollection.
     */
    public function test_ogc_items_accessible_with_ogc_read_scope(): void
    {
        $token = $this->user->createToken('ogc-reader', ['ogc:read'])->plainTextToken;

        $response = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items');

        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/geo+json');
        $response->assertJsonPath('type', 'FeatureCollection');
    }

    /**
     * Wildcard (*) token — typical superadmin token — must pass the ogc:read
     * gate because the middleware accepts * as possessing all scopes.
     */
    public function test_ogc_items_accessible_with_wildcard_token(): void
    {
        $token = $this->user->createToken('superadmin-token', ['*'])->plainTextToken;

        $response = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items');

        $response->assertStatus(200);
        $response->assertJsonPath('type', 'FeatureCollection');
    }

    // ── Scope enforcement: showCollection endpoint ─────────────────────────

    /**
     * Unauthenticated request to showCollection must also 401.
     */
    public function test_show_collection_requires_authentication(): void
    {
        $response = $this->getJson('/ogc/collections/jurisdictions');

        $response->assertStatus(401);
        $response->assertJsonFragment(['error' => 'unauthorized']);
    }

    /**
     * Token without ogc:read must 403 on showCollection.
     */
    public function test_show_collection_requires_ogc_read_scope(): void
    {
        $token = $this->user->createToken('no-ogc', ['jurisdictions:read'])->plainTextToken;

        $response = $this->withToken($token)->getJson('/ogc/collections/jurisdictions');

        $response->assertStatus(403);
        $response->assertJsonFragment(['error'          => 'insufficient_scope']);
        $response->assertJsonFragment(['required_scope' => 'ogc:read']);
    }

    // ── Feature / geometry tests ───────────────────────────────────────────

    public function test_ogc_query_features_geojson(): void
    {
        $token = $this->user->createToken('ogc-reader-geo', ['ogc:read'])->plainTextToken;

        $response = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items');

        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/geo+json');
        $response->assertJsonPath('type', 'FeatureCollection');

        $features = collect($response->json('features'));
        $matched  = $features->firstWhere('id', $this->jurisdiction->public_id);
        $this->assertNotNull($matched);
        $this->assertEquals('Kirkos W01', $matched['properties']['name']);
    }

    public function test_ogc_bbox_filter(): void
    {
        $token = $this->user->createToken('ogc-bbox', ['ogc:read'])->plainTextToken;

        // Inside bbox — should include the fixture jurisdiction
        $inside = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items?bbox=38.70,9.00,38.80,9.10');
        $inside->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, count($inside->json('features')));

        // Outside bbox (far east) — should return zero features
        $outside = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items?bbox=50.00,20.00,51.00,21.00');
        $outside->assertStatus(200);
        $this->assertCount(0, $outside->json('features'));
    }

    public function test_api_ogc_permanently_redirects_to_canonical_ogc(): void
    {
        $response = $this->get('/api/ogc/collections/jurisdictions/items?bbox=38.70,9.00,38.80,9.10');
        $response->assertStatus(301);
        $this->assertStringContainsString('/ogc/collections/jurisdictions/items', $response->headers->get('Location'));
        $this->assertStringContainsString('bbox=', $response->headers->get('Location'));
    }

    public function test_ogc_max_limit_capped_at_250(): void
    {
        $token = $this->user->createToken('ogc-limit', ['ogc:read'])->plainTextToken;

        $response = $this->withToken($token)->getJson('/ogc/collections/jurisdictions/items?limit=5000');
        $response->assertStatus(200);
        // Regardless of dataset size, response count must never exceed 250
        $this->assertLessThanOrEqual(250, count($response->json('features')));
    }
}
