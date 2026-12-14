<?php

namespace App\Http\Controllers\Ogc;

use App\Http\Controllers\Controller;
use App\Models\Jurisdiction;
use App\Services\SpatialService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OgcApiFeaturesController extends Controller
{
    public function __construct(
        protected SpatialService $spatialService
    ) {}

    /**
     * Landing page for OGC API Features.
     *
     * GET /ogc/api
     */
    public function landing(Request $request): JsonResponse
    {
        $baseUrl = $request->root() . '/ogc';

        return response()->json([
            'title'       => 'Jurisdiction Spatial Registry — OGC API Features',
            'description' => 'OGC API Features Core v1.0 service providing access to published administrative jurisdiction boundaries.',
            'links'       => [
                [
                    'href'  => "{$baseUrl}/api",
                    'rel'   => 'self',
                    'type'  => 'application/json',
                    'title' => 'This landing page',
                ],
                [
                    'href'  => "{$baseUrl}/conformance",
                    'rel'   => 'conformance',
                    'type'  => 'application/json',
                    'title' => 'OGC API conformance classes',
                ],
                [
                    'href'  => "{$baseUrl}/collections",
                    'rel'   => 'data',
                    'type'  => 'application/json',
                    'title' => 'Feature Collections',
                ],
            ],
        ]);
    }

    /**
     * OGC API Conformance declaration.
     *
     * GET /ogc/conformance
     */
    public function conformance(): JsonResponse
    {
        return response()->json([
            'conformsTo' => [
                'http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/core',
                'http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/oas30',
                'http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/geojson',
            ],
        ]);
    }

    /**
     * List collections.
     *
     * GET /ogc/collections
     */
    public function collections(Request $request): JsonResponse
    {
        $baseUrl = $request->root() . '/ogc';

        return response()->json([
            'links'       => [
                [
                    'href'  => "{$baseUrl}/collections",
                    'rel'   => 'self',
                    'type'  => 'application/json',
                    'title' => 'Collections',
                ],
            ],
            'collections' => [
                $this->jurisdictionCollectionMetadata($baseUrl),
            ],
        ]);
    }

    /**
     * Show collection metadata.
     *
     * GET /ogc/collections/jurisdictions
     */
    public function showCollection(Request $request, string $collectionId): JsonResponse
    {
        if ($collectionId !== 'jurisdictions') {
            return response()->json(['error' => 'CollectionNotFound', 'message' => "Collection [{$collectionId}] does not exist."], 404);
        }

        $baseUrl = $request->root() . '/ogc';
        return response()->json($this->jurisdictionCollectionMetadata($baseUrl));
    }

    /**
     * Query features within the collection.
     *
     * GET /ogc/collections/jurisdictions/items
     */
    public function items(Request $request, string $collectionId): JsonResponse
    {
        if ($collectionId !== 'jurisdictions') {
            return response()->json(['error' => 'CollectionNotFound', 'message' => "Collection [{$collectionId}] does not exist."], 404);
        }

        $limit = min(max((int) $request->query('limit', 100), 1), 250);
        $offset = max((int) $request->query('offset', 0), 0);
        $bboxParam = $request->query('bbox');
        $datetimeParam = $request->query('datetime');

        $query = Jurisdiction::withoutGlobalScopes()
            ->published()
            ->with(['typeModel', 'activeBoundaryVersion'])
            ->whereNotNull('boundary_geojson');

        // Temporal filter (ISO 8601 datetime)
        if (!empty($datetimeParam)) {
            try {
                $dt = Carbon::parse($datetimeParam);
                $query->where('created_at', '<=', $dt);
            } catch (\Throwable) {
                // Ignore malformed datetime param
            }
        }

        // Bounding box filter (minLng,minLat,maxLng,maxLat)
        $bboxArray = null;
        if (!empty($bboxParam)) {
            $coords = explode(',', $bboxParam);
            if (count($coords) === 4) {
                $bboxArray = [
                    (float) $coords[0],
                    (float) $coords[1],
                    (float) $coords[2],
                    (float) $coords[3],
                ];
            }
        }

        $allJurisdictions = $query->get();

        if ($bboxArray) {
            $allJurisdictions = $allJurisdictions->filter(function ($jur) use ($bboxArray) {
                $boundary = $jur->activeBoundaryVersion;
                $rawGeo = $boundary?->boundary_geojson ?? $jur->boundary_geojson;
                if (!$rawGeo) {
                    return false;
                }
                $geometry = isset($rawGeo['type']) && $rawGeo['type'] === 'Feature' ? $rawGeo['geometry'] : $rawGeo;
                return $this->spatialService->intersectsBbox($geometry, $bboxArray);
            });
        }

        $totalMatched = $allJurisdictions->count();
        $jurisdictions = $allJurisdictions->slice($offset, $limit);

        $features = [];
        foreach ($jurisdictions as $jur) {
            $boundary = $jur->activeBoundaryVersion;
            $rawGeo = $boundary?->boundary_geojson ?? $jur->boundary_geojson;
            if (!$rawGeo) {
                continue;
            }

            // Extract geometry if wrapped in Feature
            $geometry = isset($rawGeo['type']) && $rawGeo['type'] === 'Feature' ? $rawGeo['geometry'] : $rawGeo;

            $features[] = [
                'type'       => 'Feature',
                'id'         => $jur->public_id,
                'geometry'   => $geometry,
                'properties' => [
                    'public_id'        => $jur->public_id,
                    'name'             => $jur->name,
                    'code'             => $jur->code,
                    'type_code'        => $jur->typeModel?->code ?? $jur->type,
                    'level'            => (int) $jur->level,
                    'full_path'        => $jur->full_path,
                    'full_path_code'   => $jur->full_path_code,
                    'lifecycle_status' => $jur->lifecycle_status ?? 'published',
                    'revision'         => (int) ($jur->revision ?? 1),
                    'effective_from'   => $boundary?->effective_date ?? $jur->created_at?->toDateString(),
                ],
            ];
        }

        $baseUrl = $request->root() . '/ogc';
        $selfUrl = $request->fullUrl();

        return response()->json([
            'type'           => 'FeatureCollection',
            'features'       => $features,
            'numberMatched'  => $totalMatched,
            'numberReturned' => count($features),
            'links'          => [
                [
                    'href'  => $selfUrl,
                    'rel'   => 'self',
                    'type'  => 'application/geo+json',
                    'title' => 'This document',
                ],
                [
                    'href'  => "{$baseUrl}/collections/{$collectionId}",
                    'rel'   => 'collection',
                    'type'  => 'application/json',
                    'title' => 'Collection metadata',
                ],
            ],
            'timeStamp'      => now()->toIso8601String(),
        ], 200, [
            'Content-Type' => 'application/geo+json',
        ]);
    }

    protected function jurisdictionCollectionMetadata(string $baseUrl): array
    {
        return [
            'id'          => 'jurisdictions',
            'title'       => 'Administrative Jurisdictions',
            'description' => 'Published administrative hierarchy units and spatial boundary polygons.',
            'extent'      => [
                'spatial'  => [
                    'bbox' => [[32.99, 3.40, 47.98, 14.89]], // Ethiopia bounding box extent
                    'crs'  => 'http://www.opengis.net/def/crs/OGC/1.3/CRS84',
                ],
                'temporal' => [
                    'interval' => [['2020-01-01T00:00:00Z', null]],
                    'trs'      => 'http://www.opengis.net/def/uom/ISO-8601/0/Gregorian',
                ],
            ],
            'itemType'    => 'feature',
            'crs'         => ['http://www.opengis.net/def/crs/OGC/1.3/CRS84'],
            'links'       => [
                [
                    'href'  => "{$baseUrl}/collections/jurisdictions",
                    'rel'   => 'self',
                    'type'  => 'application/json',
                    'title' => 'Jurisdictions collection metadata',
                ],
                [
                    'href'  => "{$baseUrl}/collections/jurisdictions/items",
                    'rel'   => 'items',
                    'type'  => 'application/geo+json',
                    'title' => 'Jurisdictions features',
                ],
            ],
        ];
    }
}
