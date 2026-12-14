<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\Jurisdiction;
use App\Models\Road;
use App\Services\SpatialService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * SpatialController
 *
 * Handles spatial query and geometry endpoints:
 * - Auto-detect which jurisdictions a road crosses
 * - Update road geometry
 * - Update jurisdiction geometry and boundary versions
 * - Retrieve geometry WKT
 */
class SpatialController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly SpatialService $spatial) {}

    /**
     * Auto-detect which jurisdictions a road crosses based on geometry.
     * Returns detected jurisdictions but does NOT automatically assign them.
     * The admin confirms and then calls attachJurisdictions to save.
     *
     * POST /admin/spatial/roads/{road}/detect-jurisdictions
     */
    public function detectRoadJurisdictions(Road $road): JsonResponse
    {
        if (! $this->spatial->ensureRoadGeometry($road)) {
            return $this->sendError(
                'This road has no saved path yet. Open Edit Road, draw the path on the map, save, then run Auto-detect again.',
                ['road_id' => $road->id],
                422
            );
        }

        $detected = $this->spatial->findJurisdictionsForRoad($road);

        return $this->sendResponse([
            'road'      => ['id' => $road->id, 'name' => $road->name],
            'detected'  => $detected->values(),
            'count'     => $detected->count(),
            'note'      => 'These jurisdictions were detected spatially. Review and confirm to save.',
        ], "Detected {$detected->count()} jurisdictions for this road.");
    }

    /**
     * Update a road's geometry from a WKT LineString.
     * Called when admin draws the road on the map.
     *
     * PUT /admin/spatial/roads/{road}/geometry
     * Body: { geometry_wkt: "LINESTRING(38.75 8.98, 38.76 8.99)" }
     */
    public function updateRoadGeometry(Request $request, Road $road): JsonResponse
    {
        $request->validate([
            'geometry_wkt' => 'required|string',
        ]);

        $wkt = $request->geometry_wkt;
        if (!str_starts_with(strtoupper(trim($wkt)), 'LINESTRING')) {
            return $this->sendError('Invalid geometry WKT. Must be a valid LINESTRING.', [], 422);
        }

        $saved = $this->spatial->setRoadGeometry($road, $wkt);
        if ($saved) {
            $road->update(['geometry_wkt' => $wkt]);
            $length = $this->spatial->roadLengthMeters($road);
            if ($length) {
                $road->update(['distance_meters' => (int) $length]);
            }
        }

        return $this->sendResponse([
            'road_id'        => $road->id,
            'geometry_saved' => $saved,
            'length_meters'  => $this->spatial->roadLengthMeters($road),
        ], $saved ? 'Road geometry saved successfully.' : 'Failed to save road geometry.');
    }

    /**
     * Update a jurisdiction's geometry from WKT polygon.
     *
     * PUT /admin/spatial/jurisdictions/{jurisdiction}/geometry
     */
    public function updateJurisdictionGeometry(Request $request, Jurisdiction $jurisdiction): JsonResponse
    {
        $request->validate([
            'geometry_wkt'   => ['required', 'string', function ($attr, $val, $fail) {
                if (!str_starts_with($val, 'POLYGON') && !str_starts_with($val, 'MULTIPOLYGON')) {
                    $fail('Must be a POLYGON or MULTIPOLYGON WKT.');
                }
            }],
            'source_dataset' => 'nullable|string|max:255',
            'change_reason'  => 'nullable|string|max:500',
            'geojson'        => 'nullable|array',
        ]);

        $wkt = $request->geometry_wkt;
        if (Jurisdiction::isTerminalType($jurisdiction->type)) {
            $validation = $this->spatial->validateChildPolygonInsideParent(
                $jurisdiction->parent_id,
                $wkt
            );
            if (! $validation['valid']) {
                return $this->sendError($validation['message'], [
                    'code'      => $validation['code'],
                    'container' => $validation['container'] ?? null,
                ], 422);
            }
        }

        $saved = $this->spatial->persistVersionedBoundary(
            $jurisdiction,
            $wkt,
            $request->geojson,
            $request->source_dataset ?? 'Spatial Controller Update',
            $request->change_reason ?? 'Administrative boundary update via map tool',
            auth()->id(),
            true
        );

        $fresh = $jurisdiction->fresh(['activeBoundaryVersion']);

        return $this->sendResponse([
            'jurisdiction_id'   => $jurisdiction->id,
            'public_id'         => $fresh->public_id,
            'revision'          => $fresh->revision,
            'active_version_id' => $fresh->activeBoundaryVersion?->public_id,
            'geometry_saved'    => $saved,
        ], $saved ? 'Jurisdiction geometry and boundary version saved.' : 'Failed to save geometry.');
    }

    public function jurisdictionWkt(Jurisdiction $jurisdiction): JsonResponse
    {
        $wkt = $this->spatial->resolveJurisdictionPolygonWkt($jurisdiction);

        return $this->sendResponse(['wkt' => $wkt], 'Jurisdiction geometry WKT retrieved');
    }
}
