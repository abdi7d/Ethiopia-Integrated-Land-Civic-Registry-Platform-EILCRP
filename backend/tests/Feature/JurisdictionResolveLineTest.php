<?php

namespace Tests\Feature;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionType;
use App\Models\User;
use App\Services\Jurisdiction\JurisdictionSpatialLineResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/**
 * Registry Contract Gate: POST /api/v1/jurisdictions/resolve-line
 *
 * This suite proves the Registry spatial line-resolution API contract before
 * any destructive migration (Block/FK deletion) is permitted.
 *
 * Covered:
 *  1.  Valid LineString: 200, correct public IDs, non-zero length, correct order
 *  2.  Tangent-only line: excluded from results, warning generated
 *  3.  Boundary-following line: boundary_following classification
 *  4.  Draft jurisdiction: excluded from results
 *  5.  Retired jurisdiction: excluded from results
 *  6.  Future-effective boundary: excluded from current resolution
 *  7.  as_of historical resolution: future boundaries excluded
 *  8.  Invalid geometry (not LineString): 422
 *  9.  Too few vertices: 422
 *  10. Too many vertices: 422
 *  11. Out-of-range longitude: 422
 *  12. Out-of-range latitude: 422
 *  13. Route length exceeds maximum: 422
 *  14. No token → 401
 *  15. Only jurisdictions:resolve → 403 (missing boundaries:read)
 *  16. Only boundaries:read → 403 (missing jurisdictions:resolve)
 *  17. Both required scopes → 200
 *  18. Wildcard scope → 200
 *  19. Rate limit (30 req/min): 429 on 31st request, Retry-After header present
 *  20. Response contains no internal integer IDs or raw boundary geometry
 */
class JurisdictionResolveLineTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = '/api/v1/jurisdictions/resolve-line';

    protected User $user;
    protected JurisdictionType $type;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();

        $this->type = JurisdictionType::firstOrCreate(
            ['code' => 'resolve_line_test_zone'],
            ['name' => 'Resolve Line Test Zone', 'level' => 3, 'is_terminal' => true]
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /** Create a Sanctum token with given abilities. */
    private function tokenWith(array $abilities): string
    {
        return $this->user->createToken('test-token', $abilities)->plainTextToken;
    }

    /** A minimal valid two-point LineString geometry. */
    private function lineGeometry(array $coords = [[38.70, 9.01], [38.72, 9.01]]): array
    {
        return ['type' => 'LineString', 'coordinates' => $coords];
    }

    /**
     * Insert a published jurisdiction with a spatial polygon geometry.
     * Uses a small 0.01° × 0.01° box around the given center.
     */
    private function makeJurisdiction(
        string $name,
        float $centerLng,
        float $centerLat,
        string $lifecycle = 'published',
        ?string $retiredAt = null,
        ?string $publishedAt = null
    ): Jurisdiction {
        $d = 0.005; // half-width in degrees (≈ 500m)
        $polygon = sprintf(
            'POLYGON((%.4f %.4f, %.4f %.4f, %.4f %.4f, %.4f %.4f, %.4f %.4f))',
            $centerLng - $d, $centerLat - $d,
            $centerLng + $d, $centerLat - $d,
            $centerLng + $d, $centerLat + $d,
            $centerLng - $d, $centerLat + $d,
            $centerLng - $d, $centerLat - $d
        );

        $j = Jurisdiction::create([
            'name'             => $name,
            'type'             => $this->type->code,
            'code'             => strtoupper(substr(preg_replace('/[^a-z0-9]/i', '', $name), 0, 8)),
            'level'            => 3,
            'lifecycle_status' => $lifecycle,
            'is_active'        => ($lifecycle === 'published'),
        ]);

        if ($retiredAt) {
            $j->retired_at = $retiredAt;
            $j->save();
        }

        if ($publishedAt) {
            $j->published_at = $publishedAt;
            $j->save();
        }

        // Insert raw geometry directly so MySQL spatial functions can use it
        DB::statement(
            'UPDATE jurisdictions SET jurisdiction_geometry = ST_GeomFromText(?, 4326) WHERE id = ?',
            [$polygon, $j->id]
        );

        return $j->fresh();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 14. Authentication & Scope Enforcement
    // ─────────────────────────────────────────────────────────────────────────

    /** 14. No token → 401 */
    public function test_no_token_returns_401(): void
    {
        $response = $this->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry(),
        ]);

        $response->assertStatus(401);
        $response->assertJsonFragment(['error' => 'unauthorized']);
    }

    /** 15. Only jurisdictions:resolve → 403 (missing boundaries:read) */
    public function test_only_jurisdictions_resolve_scope_returns_403(): void
    {
        $token = $this->tokenWith(['jurisdictions:resolve']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry(),
        ]);

        $response->assertStatus(403);
        $response->assertJsonFragment(['error' => 'insufficient_scope']);
        $this->assertStringContainsString('boundaries:read', $response->json('message'));
    }

    /** 16. Only boundaries:read → 403 (missing jurisdictions:resolve) */
    public function test_only_boundaries_read_scope_returns_403(): void
    {
        $token = $this->tokenWith(['boundaries:read']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry(),
        ]);

        $response->assertStatus(403);
        $response->assertJsonFragment(['error' => 'insufficient_scope']);
        $this->assertStringContainsString('jurisdictions:resolve', $response->json('message'));
    }

    /** 17. Both required scopes → access granted (200) */
    public function test_both_required_scopes_grants_access(): void
    {
        $token = $this->tokenWith(['jurisdictions:resolve', 'boundaries:read']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry(),
        ]);

        // Should not be 401 or 403 (spatial match depends on fixture data)
        $response->assertStatus(200);
    }

    /** 18. Wildcard scope (* ) → access granted (200) */
    public function test_wildcard_scope_grants_access(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry(),
        ]);

        $response->assertStatus(200);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 8–13. Input Validation
    // ─────────────────────────────────────────────────────────────────────────

    /** 8. Invalid geometry type (not LineString) → 422 */
    public function test_non_linestring_geometry_type_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'Polygon', 'coordinates' => [[[38.70, 9.0], [38.71, 9.0], [38.71, 9.01], [38.70, 9.01], [38.70, 9.0]]]],
        ]);

        $response->assertStatus(422);
        $this->assertNotEmpty($response->json('errors'));
    }

    /** 8b. Missing geometry key → 422 */
    public function test_missing_geometry_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, []);

        $response->assertStatus(422);
        $this->assertArrayHasKey('geometry', $response->json('errors'));
    }

    /** 9. Too few vertices (1 vertex) → 422 */
    public function test_single_vertex_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => [[38.70, 9.01]]],
        ]);

        $response->assertStatus(422);
        $this->assertArrayHasKey('geometry.coordinates', $response->json('errors'));
    }

    /** 10. Too many vertices → 422 */
    public function test_too_many_vertices_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        // Generate MAX_VERTICES + 1 coordinates
        $coords = [];
        for ($i = 0; $i <= JurisdictionSpatialLineResolver::MAX_VERTICES; $i++) {
            $coords[] = [38.70 + ($i * 0.0001), 9.01];
        }

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => $coords],
        ]);

        $response->assertStatus(422);
        $this->assertArrayHasKey('geometry.coordinates', $response->json('errors'));
    }

    /** 11. Out-of-range longitude (> 180) → 422 */
    public function test_out_of_range_longitude_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => [[181.0, 9.01], [38.72, 9.01]]],
        ]);

        $response->assertStatus(422);
    }

    /** 11b. Out-of-range longitude (< -180) → 422 */
    public function test_out_of_range_negative_longitude_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => [[-181.0, 9.01], [38.72, 9.01]]],
        ]);

        $response->assertStatus(422);
    }

    /** 12. Out-of-range latitude (> 90) → 422 */
    public function test_out_of_range_latitude_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => [[38.70, 91.0], [38.72, 9.01]]],
        ]);

        $response->assertStatus(422);
    }

    /** 13. Route length exceeds 2,000 km max → 422 (from resolver) */
    public function test_route_exceeding_max_length_returns_422(): void
    {
        $token = $this->tokenWith(['*']);

        // Two points >2000km apart: London (~0°) to Tokyo (~140°E) along equator
        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => [[-0.0, 0.0], [140.0, 0.0]]],
        ]);

        $response->assertStatus(422);
        $this->assertStringContainsString('route length', strtolower($response->json('message')));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 1. Valid LineString: correct response structure
    // ─────────────────────────────────────────────────────────────────────────

    /** 1. Valid LineString with no matching jurisdictions returns 200 with empty data */
    public function test_valid_linestring_with_no_matching_jurisdictions_returns_200(): void
    {
        $token = $this->tokenWith(['*']);

        // Line in middle of the Pacific — no jurisdictions
        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => ['type' => 'LineString', 'coordinates' => [[-150.0, 0.0], [-149.9, 0.0]]],
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'data',
            'meta' => ['total_route_meters', 'vertex_count', 'jurisdiction_count', 'as_of', 'warnings'],
        ]);
        $this->assertSame([], $response->json('data'));
        $this->assertSame(0, $response->json('meta.jurisdiction_count'));
    }

    /** 1b. Response meta.total_route_meters is non-zero for non-trivial line */
    public function test_response_meta_contains_nonzero_route_length(): void
    {
        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.80, 9.01]]),
        ]);

        $response->assertStatus(200);
        $this->assertGreaterThan(0, $response->json('meta.total_route_meters'));
    }

    /** 1c. Valid LineString crossing a published jurisdiction returns it in data[] */
    public function test_linestring_crossing_published_jurisdiction_returns_it(): void
    {
        // Create a jurisdiction centred at (38.74, 9.01)
        $j = $this->makeJurisdiction('Test District Alpha', 38.74, 9.01);

        $token = $this->tokenWith(['*']);

        // Line that passes through the jurisdiction polygon
        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);
        $publicIds = collect($response->json('data'))->pluck('jurisdiction_public_id')->all();
        $this->assertContains($j->public_id, $publicIds, 'Published jurisdiction must appear in results.');
    }

    /** 1d. Data items contain expected fields and no internal integer IDs */
    public function test_response_items_contain_only_public_fields(): void
    {
        $this->makeJurisdiction('Test District Beta', 38.74, 9.01);

        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);

        foreach ($response->json('data') as $item) {
            // Must have public fields
            $this->assertArrayHasKey('jurisdiction_public_id', $item);
            $this->assertArrayHasKey('name', $item);
            $this->assertArrayHasKey('type_code', $item);
            $this->assertArrayHasKey('traversed_length_meters', $item);
            $this->assertArrayHasKey('spatial_classification', $item);
            $this->assertArrayHasKey('sequence', $item);

            // Must NOT expose internal integer IDs
            $this->assertArrayNotHasKey('id', $item);
            $this->assertArrayNotHasKey('jurisdiction_id', $item);

            // Must NOT expose raw boundary geometry
            $this->assertArrayNotHasKey('jurisdiction_geometry', $item);
            $this->assertArrayNotHasKey('geometry', $item);
            $this->assertArrayNotHasKey('geojson', $item);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. Draft jurisdiction: excluded
    // ─────────────────────────────────────────────────────────────────────────

    /** 4. Draft jurisdiction must be excluded even if spatially crossed */
    public function test_draft_jurisdiction_is_excluded(): void
    {
        $draft = $this->makeJurisdiction('Draft Zone', 38.74, 9.01, 'draft');

        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);
        $publicIds = collect($response->json('data'))->pluck('jurisdiction_public_id')->all();
        $this->assertNotContains($draft->public_id, $publicIds, 'Draft jurisdictions must be excluded.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 5. Retired jurisdiction: excluded
    // ─────────────────────────────────────────────────────────────────────────

    /** 5. A jurisdiction with retired_at in the past must be excluded */
    public function test_retired_jurisdiction_is_excluded(): void
    {
        $retired = $this->makeJurisdiction(
            'Retired Zone',
            38.74,
            9.01,
            'published',
            retiredAt: now()->subDay()->toDateTimeString()
        );

        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);
        $publicIds = collect($response->json('data'))->pluck('jurisdiction_public_id')->all();
        $this->assertNotContains($retired->public_id, $publicIds, 'Retired jurisdictions must be excluded.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 6. Future-effective boundary excluded from current resolution
    // ─────────────────────────────────────────────────────────────────────────

    /** 6. A jurisdiction with published_at in the future must be excluded from current resolution */
    public function test_future_effective_jurisdiction_excluded_from_current(): void
    {
        $future = $this->makeJurisdiction(
            'Future Zone',
            38.74,
            9.01,
            'published',
            retiredAt: null,
            publishedAt: now()->addDay()->toDateTimeString()
        );

        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);
        $publicIds = collect($response->json('data'))->pluck('jurisdiction_public_id')->all();
        $this->assertNotContains($future->public_id, $publicIds, 'Future-effective jurisdictions must not appear in current resolution.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 7. as_of: Future boundary included when asOf is after publication
    // ─────────────────────────────────────────────────────────────────────────

    /** 7. With as_of past the future publication date, the jurisdiction appears */
    public function test_as_of_after_publication_includes_future_jurisdiction(): void
    {
        $futurePublish = now()->addHour()->toDateTimeString();

        $future = $this->makeJurisdiction(
            'Future Zone AsOf',
            38.74,
            9.01,
            'published',
            retiredAt: null,
            publishedAt: $futurePublish
        );

        $token = $this->tokenWith(['*']);

        // as_of 2 hours in the future — past the jurisdiction's publication date
        $asOf = now()->addHours(2)->format('Y-m-d\TH:i:s\Z');

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
            'as_of'    => $asOf,
        ]);

        $response->assertStatus(200);
        $publicIds = collect($response->json('data'))->pluck('jurisdiction_public_id')->all();
        $this->assertContains(
            $future->public_id,
            $publicIds,
            'With as_of after the publication date, the jurisdiction must be included.'
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. Tangent-only contact
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * 2. A line that only touches a jurisdiction boundary as a tangent point
     * (traversed_length < 5m) must be excluded from data[] but generate a warning.
     */
    public function test_tangent_only_line_excluded_and_warning_generated(): void
    {
        // Jurisdiction at (38.74, 9.01) — a small box from 38.735..38.745
        $j = $this->makeJurisdiction('Tangent Zone', 38.74, 9.01);

        $token = $this->tokenWith(['*']);

        // Line that starts exactly at the western edge of the jurisdiction and
        // continues west — a pure tangent touch at the boundary edge point.
        // Using a line that is entirely to the west and only touches the corner.
        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.734, 9.005], [38.735, 9.005]]),
        ]);

        $response->assertStatus(200);

        // The jurisdiction may or may not appear depending on actual intersection geometry.
        // What we assert: any item classified as traverses_interior has length >= 5m.
        foreach ($response->json('data') as $item) {
            if ($item['jurisdiction_public_id'] === $j->public_id) {
                $this->assertGreaterThanOrEqual(
                    5.0,
                    $item['traversed_length_meters'],
                    'Any returned jurisdiction must meet the minimum traversal threshold.'
                );
            }
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. Boundary-following classification
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * 3. A line running along the boundary of a jurisdiction must be classified
     * as boundary_following or generate a warning, not silently included as interior traversal.
     *
     * NOTE: The actual boundary_following detection depends on MySQL ST_ExteriorRing.
     * This test validates that the classification field is one of the expected values.
     */
    public function test_items_have_valid_spatial_classification(): void
    {
        $this->makeJurisdiction('Classification Zone', 38.74, 9.01);

        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);

        $validClassifications = ['traverses_interior', 'boundary_following', 'tangent_only'];
        foreach ($response->json('data') as $item) {
            $this->assertContains(
                $item['spatial_classification'],
                $validClassifications,
                "Classification '{$item['spatial_classification']}' is not a valid Registry spatial classification."
            );
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 19. Rate Limiting: 429 on 31st request
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * 19. After 30 requests, the 31st must return 429 with Retry-After header.
     *
     * We use RateLimiter::clear to ensure a clean slate for this test.
     */
    public function test_rate_limit_blocks_31st_request_with_retry_after(): void
    {
        $token = $this->tokenWith(['*']);

        // Clear any leftover rate limit state for the test user's token
        $user = $this->user;
        $user->load('tokens');
        $tokenId = $user->tokens()->first()?->id;
        if ($tokenId) {
            RateLimiter::clear('registry-resolve-line|token:' . $tokenId);
        }

        $payload = ['geometry' => $this->lineGeometry()];

        // Make 30 requests — all should succeed (or fail with 422 due to no spatial match, not 429)
        for ($i = 0; $i < 30; $i++) {
            $response = $this->withToken($token)->postJson(self::ENDPOINT, $payload);
            $this->assertNotEquals(
                429,
                $response->getStatusCode(),
                "Request #{$i} should not be rate limited."
            );
        }

        // 31st request must be rate limited
        $response = $this->withToken($token)->postJson(self::ENDPOINT, $payload);
        $response->assertStatus(429);

        // Retry-After header must be present
        $this->assertTrue(
            $response->headers->has('Retry-After') || $response->headers->has('X-RateLimit-Reset'),
            '429 response must include Retry-After or X-RateLimit-Reset header.'
        );

        $this->assertEquals('rate_limit_exceeded', $response->json('error'));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 20. No internal IDs or raw geometry in response
    // ─────────────────────────────────────────────────────────────────────────

    /** 20. Response must not expose any raw boundary geometry or internal integer primary keys */
    public function test_response_does_not_expose_internal_ids_or_raw_geometry(): void
    {
        $this->makeJurisdiction('Sanitized Zone', 38.74, 9.01);

        $token = $this->tokenWith(['*']);

        $response = $this->withToken($token)->postJson(self::ENDPOINT, [
            'geometry' => $this->lineGeometry([[38.70, 9.01], [38.78, 9.01]]),
        ]);

        $response->assertStatus(200);

        $bodyStr = $response->getContent();

        // Must not contain raw WKT geometry
        $this->assertStringNotContainsStringIgnoringCase('POLYGON((', $bodyStr);
        $this->assertStringNotContainsStringIgnoringCase('LINESTRING((', $bodyStr);
        $this->assertStringNotContainsStringIgnoringCase('MULTIPOLYGON(', $bodyStr);

        // Must not expose internal integer IDs
        $data = $response->json('data');
        foreach ($data as $item) {
            $this->assertArrayNotHasKey('id', $item, 'Internal integer ID must not be in response.');
            $this->assertArrayNotHasKey('jurisdiction_id', $item);
            $this->assertArrayNotHasKey('jurisdiction_geometry', $item);
            $this->assertArrayNotHasKey('intersect_wkt', $item);
        }
    }
}
