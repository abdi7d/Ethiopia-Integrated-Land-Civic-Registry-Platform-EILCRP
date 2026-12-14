<?php

namespace App\Support;

/**
 * Converts GeoJSON polygon geometries to WKT for MySQL spatial columns.
 */
class GeoJsonWktConverter
{
    public static function fromArray(array|string $geojson): ?string
    {
        if (is_string($geojson)) {
            $decoded = json_decode($geojson, true);
            if (!is_array($decoded)) {
                return null;
            }
            $geojson = $decoded;
        }

        $geometry = null;

        switch ($geojson['type'] ?? '') {
            case 'Feature':
                $geometry = $geojson['geometry'] ?? null;
                break;
            case 'FeatureCollection':
                foreach ($geojson['features'] ?? [] as $feature) {
                    $t = $feature['geometry']['type'] ?? '';
                    if (in_array($t, ['Polygon', 'MultiPolygon'], true)) {
                        $geometry = $feature['geometry'];
                        break;
                    }
                }
                break;
            case 'Polygon':
            case 'MultiPolygon':
                $geometry = $geojson;
                break;
            case 'GeometryCollection':
                foreach ($geojson['geometries'] ?? [] as $g) {
                    $t = $g['type'] ?? '';
                    if (in_array($t, ['Polygon', 'MultiPolygon'], true)) {
                        $geometry = $g;
                        break;
                    }
                }
                break;
        }

        if (! $geometry || !isset($geometry['coordinates'])) {
            return null;
        }

        $type = $geometry['type'] ?? '';
        if (strcasecmp($type, 'Polygon') === 0) {
            return self::polygonToWkt($geometry['coordinates']);
        }
        if (strcasecmp($type, 'MultiPolygon') === 0) {
            return self::multiPolygonToWkt($geometry['coordinates']);
        }

        return null;
    }

    private static function normalizeCoordPair(array $c): string
    {
        $x = (float) ($c[0] ?? 0);
        $y = (float) ($c[1] ?? 0);
        // Auto-fix inverted Lat/Lng for Ethiopia / East Africa region
        if ($x >= 2 && $x <= 16 && $y >= 32 && $y <= 49) {
            return "{$y} {$x}";
        }
        return "{$x} {$y}";
    }

    private static function polygonToWkt(array $rings): ?string
    {
        if (empty($rings)) return null;

        $ringStrings = [];
        foreach ($rings as $ring) {
            if (!is_array($ring) || count($ring) < 3) continue;

            // Ensure ring is closed
            $first = $ring[0];
            $last = $ring[count($ring) - 1];
            if ($first[0] !== $last[0] || $first[1] !== $last[1]) {
                $ring[] = $first;
            }

            $pairs = array_map(fn ($c) => self::normalizeCoordPair($c), $ring);
            $ringStrings[] = '(' . implode(', ', $pairs) . ')';
        }

        if (empty($ringStrings)) return null;
        return 'POLYGON(' . implode(', ', $ringStrings) . ')';
    }

    private static function multiPolygonToWkt(array $polygons): ?string
    {
        if (empty($polygons)) return null;

        $polyStrings = [];
        foreach ($polygons as $rings) {
            if (!is_array($rings) || empty($rings)) continue;

            $ringStrings = [];
            foreach ($rings as $ring) {
                if (!is_array($ring) || count($ring) < 3) continue;

                $first = $ring[0];
                $last = $ring[count($ring) - 1];
                if ($first[0] !== $last[0] || $first[1] !== $last[1]) {
                    $ring[] = $first;
                }

                $pairs = array_map(fn ($c) => self::normalizeCoordPair($c), $ring);
                $ringStrings[] = '(' . implode(', ', $pairs) . ')';
            }

            if (!empty($ringStrings)) {
                $polyStrings[] = '(' . implode(', ', $ringStrings) . ')';
            }
        }

        if (empty($polyStrings)) return null;
        return 'MULTIPOLYGON(' . implode(', ', $polyStrings) . ')';
    }

    /**
     * Convert POLYGON / MULTIPOLYGON WKT into a GeoJSON FeatureCollection.
     * Coordinates stay [lng, lat] to match the rest of the registry.
     */
    public static function toArray(string $wkt): ?array
    {
        $normalized = strtoupper(trim($wkt));
        $geometry = null;

        if (str_starts_with($normalized, 'POLYGON')) {
            $rings = self::parsePolygonRings($wkt);
            if ($rings === null) {
                return null;
            }
            $geometry = ['type' => 'Polygon', 'coordinates' => $rings];
        } elseif (str_starts_with($normalized, 'MULTIPOLYGON')) {
            $polygons = self::parseMultiPolygon($wkt);
            if ($polygons === null) {
                return null;
            }
            $geometry = ['type' => 'MultiPolygon', 'coordinates' => $polygons];
        }

        if (! $geometry) {
            return null;
        }

        return [
            'type'     => 'FeatureCollection',
            'features' => [[
                'type'       => 'Feature',
                'properties' => (object) [],
                'geometry'   => $geometry,
            ]],
        ];
    }

    /** @return array<int, array<int, array{0: float, 1: float}>>|null */
    private static function parsePolygonRings(string $wkt): ?array
    {
        if (! preg_match('/POLYGON\s*\((.*)\)\s*$/is', trim($wkt), $match)) {
            return null;
        }

        return self::parseRingList($match[1]);
    }

    /** @return array<int, array<int, array<int, array{0: float, 1: float}>>>|null */
    private static function parseMultiPolygon(string $wkt): ?array
    {
        if (! preg_match('/MULTIPOLYGON\s*\((.*)\)\s*$/is', trim($wkt), $match)) {
            return null;
        }

        $body = $match[1];
        $polygons = [];
        if (! preg_match_all('/\(((?:[^()]+|\([^()]*\))*)\)/', $body, $groups)) {
            return null;
        }

        foreach ($groups[1] as $polygonBody) {
            $rings = self::parseRingList($polygonBody);
            if ($rings === null) {
                return null;
            }
            $polygons[] = $rings;
        }

        return $polygons === [] ? null : $polygons;
    }

    /** @return array<int, array<int, array{0: float, 1: float}>>|null */
    private static function parseRingList(string $body): ?array
    {
        $rings = [];
        if (! preg_match_all('/\(([^()]+)\)/', $body, $matches)) {
            return null;
        }

        foreach ($matches[1] as $ringText) {
            $pairs = [];
            foreach (preg_split('/\s*,\s*/', trim($ringText)) ?: [] as $pair) {
                $parts = preg_split('/\s+/', trim($pair)) ?: [];
                if (count($parts) < 2 || ! is_numeric($parts[0]) || ! is_numeric($parts[1])) {
                    continue;
                }
                $pairs[] = [(float) $parts[0], (float) $parts[1]];
            }
            if (count($pairs) < 4) {
                return null;
            }
            $rings[] = $pairs;
        }

        return $rings === [] ? null : $rings;
    }
}
