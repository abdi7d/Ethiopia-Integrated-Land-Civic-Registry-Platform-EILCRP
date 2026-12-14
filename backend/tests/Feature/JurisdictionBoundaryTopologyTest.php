<?php

namespace Tests\Feature;

use App\Services\SpatialService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Spatial containment edge-case tests.
 *
 * These tests exercise the actual SpatialService::validateChildPolygonInsideParent
 * and its underlying isPolygonWithinPolygon / isPolygonAlgorithmicallyWithin
 * methods (which fall back to MySQL ST_CoveredBy / ST_Within).
 *
 * They are required before Road geometry work begins because:
 *  - Road centrelines are tested against jurisdiction boundaries
 *  - Boundary topology must be unambiguously correct for shared-edge/vertex cases
 *  - A false rejection of a legitimate shared-edge child would break Road detection
 */
class JurisdictionBoundaryTopologyTest extends TestCase
{
    use RefreshDatabase;

    protected SpatialService $spatial;

    protected function setUp(): void
    {
        parent::setUp();
        $this->spatial = app(SpatialService::class);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Parent polygon used in all three tests
    //   POLYGON((0 0, 10 0, 10 10, 0 10, 0 0))   — a 10×10 unit square
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * A child polygon that shares one full edge with the parent must be accepted.
     *
     * Parent: (0 0)→(10 0)→(10 10)→(0 10)→(0 0)
     * Child:  (0 0)→(5  0)→(5  5)→(0  5)→(0  0)
     *          ← left edge of child exactly overlaps the left edge of parent
     *
     * ST_CoveredBy returns TRUE when the child boundary touches but is not
     * strictly outside the parent — this is the standard topology for valid
     * administrative sub-division (Woreda sharing a city boundary line).
     */
    public function test_child_polygon_sharing_parent_edge_is_accepted(): void
    {
        $parentWkt = 'POLYGON((0 0, 10 0, 10 10, 0 10, 0 0))';
        $childWkt  = 'POLYGON((0 0, 5 0, 5 5, 0 5, 0 0))';

        $result = $this->spatial->isPolygonWithinPolygon($childWkt, $parentWkt);

        $this->assertTrue(
            $result,
            'A child polygon that shares a full edge with the parent boundary must be accepted as topologically contained.'
        );
    }

    /**
     * A child polygon that shares only a single vertex with the parent must be accepted.
     *
     * Parent: (0 0)→(10 0)→(10 10)→(0 10)→(0 0)
     * Child:  (0 0)→(3  0)→(3  3)→(0  3)→(0  0)
     *          ← child's bottom-left vertex touches parent's bottom-left corner only
     *
     * A vertex-touching child is still fully inside or on the parent boundary.
     * This is common in grid-aligned administrative geometry (Kebele corners).
     */
    public function test_child_polygon_sharing_parent_vertex_is_accepted(): void
    {
        $parentWkt = 'POLYGON((0 0, 10 0, 10 10, 0 10, 0 0))';
        // Intentionally positioned so the child's (0,0) vertex is the parent's (0,0) corner
        $childWkt  = 'POLYGON((0 0, 3 0, 3 3, 0 3, 0 0))';

        $result = $this->spatial->isPolygonWithinPolygon($childWkt, $parentWkt);

        $this->assertTrue(
            $result,
            'A child polygon that shares only a vertex with the parent boundary must be accepted as topologically contained.'
        );
    }

    /**
     * A child polygon that has non-zero area strictly outside the parent must be rejected.
     *
     * Parent: (0 0)→(10 0)→(10 10)→(0 10)→(0 0)
     * Child:  (8 8)→(12 8)→(12 12)→(8 12)→(8 8)
     *          ← child's top-right quadrant (x>10 or y>10) lies outside the parent
     *
     * This is the core boundary violation: a child extends beyond its parent's territory.
     * Road intersection detection must not accept such a geometry.
     */
    public function test_child_polygon_with_nonzero_area_outside_parent_is_rejected(): void
    {
        $parentWkt = 'POLYGON((0 0, 10 0, 10 10, 0 10, 0 0))';
        $childWkt  = 'POLYGON((8 8, 12 8, 12 12, 8 12, 8 8))';   // overflows parent at x>10, y>10

        $result = $this->spatial->isPolygonWithinPolygon($childWkt, $parentWkt);

        $this->assertFalse(
            $result,
            'A child polygon with non-zero area outside the parent must be rejected as topologically invalid.'
        );
    }

    // ──────────────────────────────────────────────────────────────────────────
    // validateChildPolygonInsideParent integration tests
    // Exercises the full service path including Jurisdiction DB look-up
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * No parent ID → should fail with no_container_boundary, not a PHP error.
     */
    public function test_validate_child_polygon_without_parent_returns_no_container(): void
    {
        $childWkt = 'POLYGON((1 1, 3 1, 3 3, 1 3, 1 1))';

        $result = $this->spatial->validateChildPolygonInsideParent(null, $childWkt);

        $this->assertFalse($result['valid']);
        $this->assertEquals('no_container_boundary', $result['code']);
    }

    /**
     * Non-existent parent ID → should fail gracefully with no_container_boundary.
     */
    public function test_validate_child_polygon_with_nonexistent_parent_returns_no_container(): void
    {
        $childWkt = 'POLYGON((1 1, 3 1, 3 3, 1 3, 1 1))';

        $result = $this->spatial->validateChildPolygonInsideParent(999999, $childWkt);

        $this->assertFalse($result['valid']);
        $this->assertContains($result['code'], ['no_container_boundary']);
    }

    /**
     * Invalid WKT string → should fail with invalid_geometry, not crash.
     */
    public function test_validate_child_polygon_with_invalid_wkt_returns_invalid_geometry(): void
    {
        $result = $this->spatial->validateChildPolygonInsideParent(null, 'NOT VALID WKT');

        $this->assertFalse($result['valid']);
        $this->assertEquals('invalid_geometry', $result['code']);
    }
}
